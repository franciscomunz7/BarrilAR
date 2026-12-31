#!/usr/bin/env python3
"""
BarrilAR - Actualizador automático de vacantes del sector Energía, Oil & Gas y Minería.
Fuentes:
  1. Adzuna API (opcional, requiere ADZUNA_APP_ID y ADZUNA_APP_KEY en variables de entorno)
  2. Jooble REST API (opcional, requiere JOOBLE_API_KEY)
  3. YPF Oficial (búsquedas activas server-rendered, sin API key)
  4. Remotive API (gratuita, sin API key)
  5. Arbeitnow API (gratuita, sin API key)
  6. Jobicy API (gratuita, sin API key)

Nunca inventa ni simula vacantes. Guarda el resultado en public/data/jobs.json.
"""

from __future__ import annotations

import hashlib
import json
import os
import re
import sys
from html import unescape
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

import requests

ROOT = Path(__file__).resolve().parent.parent
OUT_PATH = ROOT / "public" / "data" / "jobs.json"
TIMEOUT = 15
MAX_AGE_DAYS = 30

USER_AGENT = "BarrilAR-JobsBot/1.0 (+https://barrilar.com.ar)"
HEADERS = {"User-Agent": USER_AGENT, "Accept": "application/json"}
YPF_HEADERS = {
    "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml",
}

ADZUNA_COUNTRIES = [
    ("br", "Brasil", "Brasil"),
    ("us", "Estados Unidos", "EE. UU."),
    ("gb", "Reino Unido", "Europa"),
    ("ca", "Canadá", "Global / Otros"),
    ("au", "Australia", "Global / Otros"),
    ("de", "Alemania", "Europa"),
    ("fr", "Francia", "Europa"),
    ("es", "España", "Europa"),
]

ADZUNA_QUERIES = [
    "oil gas",
    "petroleum",
    "lithium",
    "copper mining",
    "gold mining",
    "energy engineer",
    "Vaca Muerta",
]

ADZUNA_QUERIES_BR = ["petroleo gas", "oleo e gas", "mineracao", "energia", "litio"]

JOOBLE_QUERIES = [
    ("petróleo", "Argentina"),
    ("gas", "Argentina"),
    ("Vaca Muerta", "Argentina"),
    ("YPF", "Argentina"),
    ("litio", "Argentina"),
    ("minería", "Argentina"),
    ("cobre", "Argentina"),
    ("oro", "Argentina"),
    ("energía", "Argentina"),
    ("geología", "Argentina"),
    ("Vaca Muerta", "Neuquén"),
    ("YPF", "Neuquén"),
]

SECTOR_INCLUDE_RE = re.compile(
    r"\b("
    r"oil\s*&?\s*gas|petroleum|petrolero|petroleo|petróleo|upstream|downstream|midstream|"
    r"drilling|reservoir|well\s+engineer|geolog|geophys|shale|vaca\s+muerta|lng|gnl|"
    r"natural\s+gas|gas\s+natural|refiner|pipeline|oleoducto|gasoducto|offshore|subsea|"
    r"lithium|litio|lítio|copper|cobre|gold\s+min|mining|mineria|minería|mineração|mineral|"
    r"metallurg|metalurg|smelt|renewable|renovable|solar\s+energy|wind\s+energy|energy\s+analyst|"
    r"energy\s+engineer|power\s+plant|hydrocarbon|hidrocarbur|battery\s+materials|critical\s+minerals|"
    r"petrobras|ypf|exxon|chevron|shell|slb|halliburton|baker\s+hughes|rio\s+tinto|bhp|vale|newmont|"
    r"barrick|freeport|glencore|albemarle|sqm"
    r")\b",
    re.IGNORECASE,
)


def normalize_text(value: str | None) -> str:
    return re.sub(r"\s+", " ", (value or "").strip())


def canonical_url(url: str) -> str:
    try:
        parsed = urlparse(url.strip())
        if parsed.scheme not in ("http", "https") or not parsed.netloc:
            return ""
        return f"{parsed.scheme}://{parsed.netloc}{parsed.path}".rstrip("/")
    except Exception:
        return ""


def make_id(url: str, title: str, company: str) -> str:
    seed = f"{canonical_url(url)}|{title.lower()}|{company.lower()}"
    return hashlib.sha1(seed.encode("utf-8")).hexdigest()[:12]


def parse_iso_date(raw: Any) -> str | None:
    if not raw:
        return None
    if isinstance(raw, (int, float)):
        try:
            dt = datetime.fromtimestamp(float(raw), tz=timezone.utc)
            return dt.isoformat().replace("+00:00", "Z")
        except Exception:
            return None
    text = str(raw).strip()
    if not text:
        return None
    try:
        normalized = text.replace("Z", "+00:00")
        dt = datetime.fromisoformat(normalized)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")
    except Exception:
        return None


def classify_sector(text: str) -> str:
    low = text.lower()
    if re.search(r"\b(lithium|litio|lítio|salar|spodumene|espodumeno)\b", low):
        return "Litio"
    if re.search(r"\b(copper|cobre)\b", low):
        return "Cobre"
    if re.search(r"\b(gold|oro|ouro|mining|mineria|minería|mineração|mineral|geolog|metallurg)\b", low):
        return "Oro / Minería"
    if re.search(
        r"\b(oil|gas|petroleum|petroleo|petróleo|oleo|drilling|reservoir|upstream|downstream|midstream|shale|vaca muerta|lng|gnl|refin|pipeline|offshore|subsea|hydrocarbon|hidrocarbur)\b",
        low,
    ):
        return "Petróleo y Gas"
    return "Energía / Otros"


def classify_region(country: str, location: str) -> str:
    hay = f"{country} {location}".lower()
    if any(k in hay for k in ("argentina", "neuquén", "neuquen", "buenos aires", "salta", "jujuy", "catamarca", "san juan", "mendoza", "comodoro", "río negro", "rio negro")):
        return "Argentina"
    if any(k in hay for k in ("brazil", "brasil", "são paulo", "sao paulo", "rio de janeiro", "minas gerais", "bahia")):
        return "Brasil"
    if any(k in hay for k in ("united states", "usa", "ee. uu.", "eeuu", "texas", "houston", "colorado", "nevada", "california", "new york", "u.s.")):
        return "EE. UU."
    if any(k in hay for k in ("europe", "europa", "germany", "alemania", "france", "francia", "spain", "españa", "united kingdom", "reino unido", "london", "norway", "noruega", "netherlands", "berlin", "munich", "madrid", "paris", "italy", "switzerland")):
        return "Europa"
    return "Global / Otros"


def classify_modality(text: str, is_remote: bool = False) -> str:
    low = text.lower()
    if is_remote or re.search(r"\b(remote|remoto|work from home|teletrabajo|anywhere)\b", low):
        return "Remoto"
    if re.search(r"\b(hybrid|hibrido|híbrido)\b", low):
        return "Híbrido"
    if re.search(r"\b(on[- ]?site|presencial|in[- ]?person|field|campamento|roster|rotación|rotacion)\b", low):
        return "Presencial"
    return "No especificada"


def is_sector_relevant(title: str, company: str, description: str) -> bool:
    hay = f"{title} {company} {description[:1200]}"
    return bool(SECTOR_INCLUDE_RE.search(hay))


def fetch_adzuna() -> tuple[list[dict[str, Any]], bool]:
    app_id = os.environ.get("ADZUNA_APP_ID", "").strip()
    app_key = os.environ.get("ADZUNA_APP_KEY", "").strip()
    if not app_id or not app_key:
        print("[Adzuna] Variables ADZUNA_APP_ID / ADZUNA_APP_KEY no configuradas; se omite.")
        return [], False

    results: list[dict[str, Any]] = []
    for code, country_name, region in ADZUNA_COUNTRIES:
        queries = ADZUNA_QUERIES_BR if code == "br" else ADZUNA_QUERIES
        for q in queries:
            url = f"https://api.adzuna.com/v1/api/jobs/{code}/search/1"
            params = {
                "app_id": app_id,
                "app_key": app_key,
                "what": q,
                "results_per_page": 10,
                "max_days_old": MAX_AGE_DAYS,
                "content-type": "application/json",
            }
            try:
                resp = requests.get(url, params=params, headers=HEADERS, timeout=TIMEOUT)
                if resp.status_code != 200:
                    print(f"[Adzuna:{code}:{q}] HTTP {resp.status_code}")
                    continue
                payload = resp.json()
                items = payload.get("results") or []
                for item in items:
                    title = normalize_text(item.get("title"))
                    company = normalize_text((item.get("company") or {}).get("display_name")) or "Empresa no especificada"
                    location = normalize_text((item.get("location") or {}).get("display_name")) or country_name
                    link = str(item.get("redirect_url") or "").strip()
                    desc = str(item.get("description") or "")
                    pub = parse_iso_date(item.get("created"))
                    if not title or not link or not is_sector_relevant(title, company, desc):
                        continue
                    results.append(
                        {
                            "id": make_id(link, title, company),
                            "title": title,
                            "company": company,
                            "location": location,
                            "country": country_name,
                            "region": classify_region(country_name, location) if region == "Global / Otros" else region,
                            "sector": classify_sector(f"{title} {desc[:500]}"),
                            "modality": classify_modality(f"{title} {location} {desc[:500]}"),
                            "publishedAt": pub or datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
                            "source": "Adzuna",
                            "url": link,
                        }
                    )
            except Exception as exc:
                print(f"[Adzuna:{code}:{q}] Error: {exc}")
    print(f"[Adzuna] {len(results)} vacantes relevantes obtenidas.")
    return results, True


def fetch_jooble() -> tuple[list[dict[str, Any]], bool]:
    api_key = os.environ.get("JOOBLE_API_KEY", "").strip()
    if not api_key:
        print("[Jooble AR] JOOBLE_API_KEY no configurada; se omite.")
        return [], False

    results: list[dict[str, Any]] = []
    url = f"https://ar.jooble.org/api/{api_key}"
    for keyword, location in JOOBLE_QUERIES:
        try:
            resp = requests.post(
                url,
                json={"keywords": keyword, "location": location},
                headers=HEADERS,
                timeout=TIMEOUT,
            )
            if resp.status_code != 200:
                print(f"[Jooble AR:{keyword}:{location}] HTTP {resp.status_code}")
                continue
            payload = resp.json()
            items = payload.get("jobs") or []
            for item in items:
                title = normalize_text(item.get("title"))
                company = normalize_text(item.get("company")) or "Empresa no especificada"
                job_location = normalize_text(item.get("location")) or location
                link = str(item.get("link") or "").strip()
                desc = str(item.get("snippet") or "")
                pub = parse_iso_date(item.get("updated"))
                if not title or not link or not is_sector_relevant(title, company, desc):
                    continue
                results.append(
                    {
                        "id": make_id(link, title, company),
                        "title": title,
                        "company": company,
                        "location": job_location,
                        "country": "Argentina",
                        "region": "Argentina",
                        "sector": classify_sector(f"{title} {desc[:500]}"),
                        "modality": classify_modality(f"{title} {job_location} {desc[:500]}"),
                        "publishedAt": pub or datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
                        "source": "Jooble AR",
                        "url": link,
                    }
                )
        except Exception as exc:
            print(f"[Jooble AR:{keyword}:{location}] Error: {exc}")
    print(f"[Jooble AR] {len(results)} vacantes relevantes obtenidas.")
    return results, True


def parse_ypf_date(raw: str) -> str | None:
    months = {
        "ene": 1, "feb": 2, "mar": 3, "abr": 4, "may": 5, "jun": 6,
        "jul": 7, "ago": 8, "sep": 9, "oct": 10, "nov": 11, "dic": 12,
    }
    match = re.search(r"(\d{1,2})\s+([a-záéíóú]+)\s+(\d{4})", raw.lower())
    if not match:
        return None
    month = months.get(match.group(2)[:3])
    if month is None:
        return None
    try:
        dt = datetime(int(match.group(3)), month, int(match.group(1)), tzinfo=timezone.utc)
        return dt.isoformat().replace("+00:00", "Z")
    except Exception:
        return None


def fetch_ypf() -> list[dict[str, Any]]:
    results: list[dict[str, Any]] = []
    try:
        resp = requests.get(
            "https://oportunidades.ypf.com/search",
            headers=YPF_HEADERS,
            timeout=TIMEOUT,
        )
        if resp.status_code != 200:
            print(f"[YPF Oficial] HTTP {resp.status_code}")
            return []
        html = resp.text
        tile_re = re.compile(
            r'<li class="job-tile[^"]*"[^>]*data-url="([^"]+)".*?</li>',
            re.DOTALL | re.IGNORECASE,
        )
        title_re = re.compile(
            r'<a class="jobTitle-link[^"]*"[^>]+href="([^"]+)"[^>]*>\s*(.*?)\s*</a>',
            re.DOTALL | re.IGNORECASE,
        )
        location_re = re.compile(
            r'id="job-\d+-desktop-section-customfield3-value">([^<]+)',
            re.DOTALL | re.IGNORECASE,
        )
        date_re = re.compile(
            r'id="job-\d+-desktop-section-date-value">([^<]+)',
            re.DOTALL | re.IGNORECASE,
        )
        for tile in tile_re.findall(html):
            data_url = tile
            tile_html = re.search(
                rf'<li class="job-tile[^"]*"[^>]*data-url="{re.escape(data_url)}".*?</li>',
                html,
                re.DOTALL | re.IGNORECASE,
            )
            if not tile_html:
                continue
            block = tile_html.group(0)
            title_match = title_re.search(block)
            location_match = location_re.search(block)
            date_match = date_re.search(block)
            if not title_match:
                continue
            title = normalize_text(unescape(re.sub(r"<[^>]+>", " ", title_match.group(2))))
            location = normalize_text(unescape(location_match.group(1))) if location_match else "Argentina"
            link = f"https://oportunidades.ypf.com{title_match.group(1)}"
            pub = parse_ypf_date(unescape(date_match.group(1))) if date_match else None
            if not title or not link:
                continue
            results.append(
                {
                    "id": make_id(link, title, "YPF"),
                    "title": title,
                    "company": "YPF",
                    "location": location,
                    "country": "Argentina",
                    "region": "Argentina",
                    "sector": classify_sector(title),
                    "modality": classify_modality(title),
                    "publishedAt": pub or datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
                    "source": "YPF Oficial",
                    "url": link,
                }
            )
    except Exception as exc:
        print(f"[YPF Oficial] Error: {exc}")
    print(f"[YPF Oficial] {len(results)} vacantes reales obtenidas.")
    return results


def fetch_remotive() -> list[dict[str, Any]]:
    results: list[dict[str, Any]] = []
    for search in ("energy", "oil", "gas", "mining", "lithium", "solar", "geology"):
        try:
            resp = requests.get(
                "https://remotive.com/api/remote-jobs",
                params={"search": search},
                headers=HEADERS,
                timeout=TIMEOUT,
            )
            if resp.status_code != 200:
                print(f"[Remotive:{search}] HTTP {resp.status_code}")
                continue
            items = resp.json().get("jobs") or []
            for item in items:
                title = normalize_text(item.get("title"))
                company = normalize_text(item.get("company_name")) or "Empresa no especificada"
                location = normalize_text(item.get("candidate_required_location")) or "Remoto / Global"
                link = str(item.get("url") or "").strip()
                desc = re.sub(r"<[^>]+>", " ", str(item.get("description") or ""))
                pub = parse_iso_date(item.get("publication_date"))
                if not title or not link or not is_sector_relevant(title, company, desc):
                    continue
                results.append(
                    {
                        "id": make_id(link, title, company),
                        "title": title,
                        "company": company,
                        "location": location,
                        "country": location,
                        "region": classify_region("", location),
                        "sector": classify_sector(f"{title} {desc[:500]}"),
                        "modality": "Remoto",
                        "publishedAt": pub or datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
                        "source": "Remotive",
                        "url": link,
                    }
                )
        except Exception as exc:
            print(f"[Remotive:{search}] Error: {exc}")
    print(f"[Remotive] {len(results)} vacantes relevantes obtenidas.")
    return results


def fetch_arbeitnow() -> list[dict[str, Any]]:
    results: list[dict[str, Any]] = []
    for page in (1, 2, 3):
        try:
            resp = requests.get(
                "https://www.arbeitnow.com/api/job-board-api",
                params={"page": page},
                headers=HEADERS,
                timeout=TIMEOUT,
            )
            if resp.status_code != 200:
                print(f"[Arbeitnow:p{page}] HTTP {resp.status_code}")
                break
            items = resp.json().get("data") or []
            if not items:
                break
            for item in items:
                title = normalize_text(item.get("title"))
                company = normalize_text(item.get("company_name")) or "Empresa no especificada"
                location = normalize_text(item.get("location")) or "Europa"
                link = str(item.get("url") or "").strip()
                desc = re.sub(r"<[^>]+>", " ", str(item.get("description") or ""))
                pub = parse_iso_date(item.get("created_at"))
                is_remote = bool(item.get("remote"))
                if not title or not link or not is_sector_relevant(title, company, desc):
                    continue
                results.append(
                    {
                        "id": make_id(link, title, company),
                        "title": title,
                        "company": company,
                        "location": location,
                        "country": location,
                        "region": classify_region("Europe", location),
                        "sector": classify_sector(f"{title} {desc[:500]}"),
                        "modality": classify_modality(f"{title} {desc[:400]}", is_remote=is_remote),
                        "publishedAt": pub or datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
                        "source": "Arbeitnow",
                        "url": link,
                    }
                )
        except Exception as exc:
            print(f"[Arbeitnow:p{page}] Error: {exc}")
    print(f"[Arbeitnow] {len(results)} vacantes relevantes obtenidas.")
    return results


def fetch_jobicy() -> list[dict[str, Any]]:
    results: list[dict[str, Any]] = []
    for tag in ("energy", "oil", "mining", "engineering"):
        try:
            resp = requests.get(
                "https://jobicy.com/api/v2/remote-jobs",
                params={"count": 50, "tag": tag},
                headers=HEADERS,
                timeout=TIMEOUT,
            )
            if resp.status_code != 200:
                print(f"[Jobicy:{tag}] HTTP {resp.status_code}")
                continue
            items = resp.json().get("jobs") or []
            for item in items:
                title = normalize_text(item.get("jobTitle"))
                company = normalize_text(item.get("companyName")) or "Empresa no especificada"
                location = normalize_text(item.get("jobGeo")) or "Remoto / Global"
                link = str(item.get("url") or "").strip()
                desc = re.sub(r"<[^>]+>", " ", str(item.get("jobExcerpt") or ""))
                pub = parse_iso_date(item.get("pubDate"))
                if not title or not link or not is_sector_relevant(title, company, desc):
                    continue
                results.append(
                    {
                        "id": make_id(link, title, company),
                        "title": title,
                        "company": company,
                        "location": location,
                        "country": location,
                        "region": classify_region("", location),
                        "sector": classify_sector(f"{title} {desc[:500]}"),
                        "modality": "Remoto",
                        "publishedAt": pub or datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
                        "source": "Jobicy",
                        "url": link,
                    }
                )
        except Exception as exc:
            print(f"[Jobicy:{tag}] Error: {exc}")
    print(f"[Jobicy] {len(results)} vacantes relevantes obtenidas.")
    return results


def deduplicate_and_filter(raw_jobs: list[dict[str, Any]]) -> list[dict[str, Any]]:
    cutoff = datetime.now(timezone.utc) - timedelta(days=MAX_AGE_DAYS)
    seen_urls: set[str] = set()
    seen_keys: set[tuple[str, str]] = set()
    cleaned: list[dict[str, Any]] = []

    for job in raw_jobs:
        canon = canonical_url(job.get("url", ""))
        if not canon:
            continue
        key = (normalize_text(job.get("title")).lower(), normalize_text(job.get("company")).lower())
        if canon in seen_urls or key in seen_keys:
            continue
        pub_iso = parse_iso_date(job.get("publishedAt"))
        if pub_iso:
            try:
                dt = datetime.fromisoformat(pub_iso.replace("Z", "+00:00"))
                if dt < cutoff:
                    continue
            except Exception:
                pass
        seen_urls.add(canon)
        seen_keys.add(key)
        job["publishedAt"] = pub_iso or datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
        cleaned.append(job)

    cleaned.sort(key=lambda x: x.get("publishedAt", ""), reverse=True)
    return cleaned


def main() -> int:
    all_jobs: list[dict[str, Any]] = []
    sources_used: list[str] = []

    adzuna_jobs, adzuna_enabled = fetch_adzuna()
    all_jobs.extend(adzuna_jobs)
    if adzuna_enabled:
        sources_used.append("Adzuna")

    jooble_jobs, jooble_enabled = fetch_jooble()
    all_jobs.extend(jooble_jobs)
    if jooble_enabled:
        sources_used.append("Jooble AR")

    try:
        ypf_jobs = fetch_ypf()
        all_jobs.extend(ypf_jobs)
        if ypf_jobs:
            sources_used.append("YPF Oficial")
    except Exception as exc:
        print(f"[YPF Oficial] Error inesperado: {exc}")

    for name, fn in (("Remotive", fetch_remotive), ("Arbeitnow", fetch_arbeitnow), ("Jobicy", fetch_jobicy)):
        try:
            fetched = fn()
            all_jobs.extend(fetched)
            sources_used.append(name)
        except Exception as exc:
            print(f"[{name}] Error inesperado: {exc}")

    final_jobs = deduplicate_and_filter(all_jobs)

    payload = {
        "lastUpdated": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        "hasAdzuna": adzuna_enabled,
        "sources": sources_used,
        "total": len(final_jobs),
        "jobs": final_jobs,
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Guardado {OUT_PATH} · Total vacantes reales (últimos {MAX_AGE_DAYS} días): {len(final_jobs)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
