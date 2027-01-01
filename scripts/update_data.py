import html
import json
import logging
import os
import re
import time
import xml.etree.ElementTree as ET
import urllib.request
from datetime import date, datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

try:
    import requests
except ImportError:
    requests = None

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("barrilar-updater")

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "src" / "data"
MARKETS_PATH = DATA_DIR / "markets.json"
COMPANIES_PATH = DATA_DIR / "companies.json"
GLOBAL_PATH = DATA_DIR / "global.json"
TODAY_ISO = date.today().isoformat()

HEADERS = {"User-Agent": "BarrilAR-DataBot/1.0 (+https://barrilar.com.ar)"}


def load_json(path: Path) -> dict:
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def save_json(path: Path, data: dict) -> None:
    with path.open("w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")


def pct_change(current: float, previous: float) -> float:
    if not previous:
        return 0.0
    return round(((current - previous) / previous) * 100, 2)


def strip_html(text: str, max_len: int = 260) -> str:
    if not text:
        return ""
    clean = re.sub(r"<[^>]+>", " ", html.unescape(text))
    clean = re.sub(r"\s+", " ", clean).strip()
    if len(clean) > max_len:
        clean = clean[: max_len - 1].rstrip() + "…"
    return clean


def parse_rss_date_utc(raw_date: str) -> str | None:
    """Convierte cualquier fecha RSS/ISO a ISO 8601 en UTC. Devuelve None si es inválida o futura."""
    if not raw_date:
        return None
    dt = None
    raw = str(raw_date).strip()
    try:
        dt = parsedate_to_datetime(raw)
    except Exception:
        try:
            dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
        except Exception:
            return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    else:
        dt = dt.astimezone(timezone.utc)

    now_utc = datetime.now(timezone.utc)
    # Descartar fechas futuras con margen mínimo de 5 minutos por skew de reloj
    if dt > now_utc + timedelta(minutes=5):
        return None
    return dt.strftime("%Y-%m-%dT%H:%M:%SZ")


def update_dolar_ars(markets: dict) -> bool:
    """Actualiza usdArsRate y usdArsSource desde dolarapi.com."""
    try:
        resp = requests.get("https://dolarapi.com/v1/dolares", headers=HEADERS, timeout=15)
        resp.raise_for_status()
        items = resp.json()
        preferred = next((x for x in items if x.get("casa") == "bolsa"), None)
        if not preferred:
            preferred = next((x for x in items if x.get("casa") == "oficial"), None)
        if preferred and preferred.get("venta"):
            markets["usdArsRate"] = round(float(preferred["venta"]), 2)
            label = "Dólar MEP" if preferred.get("casa") == "bolsa" else "Dólar Oficial"
            markets["usdArsSource"] = f"{label} (dolarapi.com)"
            logger.info("Dólar ARS actualizado: %s (%s)", markets["usdArsRate"], markets["usdArsSource"])
            return True
    except Exception as exc:
        logger.warning("No se pudo actualizar Dólar ARS: %s", exc)
    return False


def update_euro_ars(markets: dict) -> bool:
    """Actualiza eurArsRate y calcula usdEurRate desde dolarapi.com."""
    try:
        resp = requests.get("https://dolarapi.com/v1/cotizaciones/eur", headers=HEADERS, timeout=15)
        resp.raise_for_status()
        data = resp.json()
        venta_eur = data.get("venta")
        if venta_eur:
            eur_ars = round(float(venta_eur), 2)
            markets["eurArsRate"] = eur_ars
            usd_ars = float(markets.get("usdArsRate") or 0)
            if usd_ars > 0 and eur_ars > 0:
                markets["usdEurRate"] = round(usd_ars / eur_ars, 4)
            logger.info(
                "Euro ARS actualizado: %s (USD/EUR: %s)",
                markets["eurArsRate"],
                markets.get("usdEurRate"),
            )
            return True
    except Exception as exc:
        logger.warning("No se pudo actualizar Euro ARS: %s", exc)
    return False


def fetch_eia_series(api_key: str, series_id: str, limit: int = 365) -> list[dict]:
    url = "https://api.eia.gov/v2/seriesid/" + series_id
    params = {"api_key": api_key, "out": "json"}
    resp = requests.get(url, params=params, timeout=20)
    resp.raise_for_status()
    rows = resp.json().get("response", {}).get("data", [])
    cleaned = []
    for row in rows:
        period = row.get("period")
        val = row.get("value")
        if period and val is not None:
            try:
                cleaned.append({"date": str(period), "price": round(float(val), 2)})
            except (TypeError, ValueError):
                continue
    cleaned.sort(key=lambda x: x["date"])
    return cleaned[-limit:]


def update_eia_benchmarks(markets: dict) -> bool:
    """Actualiza Brent (PET.RBRTE.D) y WTI (PET.RWTC.D) usando EIA API v2."""
    api_key = os.getenv("EIA_API_KEY")
    if not api_key:
        logger.info("EIA_API_KEY no configurada; se conservan los valores existentes de Brent/WTI.")
        return False

    updated = False
    series_map = {
        "brent": "PET.RBRTE.D",
        "wti": "PET.RWTC.D",
    }
    histories = {}

    for bench_id, series_id in series_map.items():
        try:
            hist = fetch_eia_series(api_key, series_id, limit=260)
            if len(hist) < 2:
                continue
            histories[bench_id] = hist
            bench = next((b for b in markets.get("benchmarks", []) if b.get("id") == bench_id), None)
            if not bench:
                continue
            latest = hist[-1]["price"]
            bench["priceUsd"] = latest
            bench["change1d"] = pct_change(latest, hist[-2]["price"])
            bench["change1w"] = pct_change(latest, hist[-6]["price"]) if len(hist) >= 6 else bench["change1w"]
            bench["change1m"] = pct_change(latest, hist[-22]["price"]) if len(hist) >= 22 else bench["change1m"]
            bench["change3m"] = pct_change(latest, hist[-66]["price"]) if len(hist) >= 66 else bench.get("change3m", 0.0)
            bench["change1y"] = pct_change(latest, hist[0]["price"])
            bench["changeYtd"] = bench["change1y"]
            prices = [p["price"] for p in hist]
            bench["high52w"] = round(max(prices), 2)
            bench["low52w"] = round(min(prices), 2)
            bench["history"] = hist[-180:]
            updated = True
            logger.info("EIA actualizado para %s: USD %.2f", bench_id, latest)
        except Exception as exc:
            logger.warning("Error al actualizar EIA %s (%s): %s", bench_id, series_id, exc)

    if "brent" in histories and "wti" in histories:
        try:
            wti_by_date = {p["date"]: p["price"] for p in histories["wti"]}
            spread = []
            for pt in histories["brent"]:
                if pt["date"] in wti_by_date:
                    wti_p = wti_by_date[pt["date"]]
                    spread.append(
                        {
                            "date": pt["date"],
                            "brent": pt["price"],
                            "wti": wti_p,
                            "spread": round(pt["price"] - wti_p, 2),
                        }
                    )
            if spread:
                markets["spreadHistory"] = spread[-180:]
                updated = True
        except Exception as exc:
            logger.warning("No se pudo calcular spreadHistory: %s", exc)

    return updated


def update_metals_yfinance(markets: dict) -> bool:
    """Actualiza metales y ETF de litio con yfinance (solo benchmarks que definen yfTicker)."""
    try:
        import yfinance as yf
    except ImportError:
        logger.warning("yfinance no está instalado; se omite actualización de metales/litio.")
        return False

    updated = False
    for bench in markets.get("benchmarks", []):
        symbol = bench.get("yfTicker")
        if not symbol:
            continue
        try:
            tk = yf.Ticker(symbol)
            hist = tk.history(period="1y", interval="1mo")
            if hist is None or hist.empty:
                continue
            closes = hist["Close"].dropna()
            if len(closes) < 2:
                continue
            latest = round(float(closes.iloc[-1]), 2)
            prev = round(float(closes.iloc[-2]), 2)
            first = round(float(closes.iloc[0]), 2)
            bench["priceUsd"] = latest
            bench["change1m"] = pct_change(latest, prev)
            bench["change1y"] = pct_change(latest, first)
            bench["changeYtd"] = bench["change1y"]
            bench["high52w"] = round(float(closes.max()), 2)
            bench["low52w"] = round(float(closes.min()), 2)
            pts = [{"date": idx.strftime("%Y-%m"), "price": round(float(val), 2)} for idx, val in closes.tail(12).items()]
            if pts:
                bench["history"] = pts

            daily = tk.history(period="5d", interval="1d")
            if daily is not None and len(daily["Close"].dropna()) >= 2:
                dc = daily["Close"].dropna()
                bench["change1d"] = pct_change(float(dc.iloc[-1]), float(dc.iloc[-2]))

            bench["isReference"] = False if bench.get("id") != "lithium-etf" else True
            updated = True
            logger.info("Metal/ETF actualizado %s (%s): USD %.2f", bench.get("id"), symbol, latest)
        except Exception as exc:
            logger.warning("No se pudo actualizar %s (%s): %s", bench.get("id"), symbol, exc)

    return updated


def update_stocks(companies: dict) -> bool:
    """Actualiza cotizaciones y múltiplos disponibles con yfinance sin pisar datos operativos."""
    try:
        import yfinance as yf
    except ImportError:
        logger.warning("yfinance no está instalado; se omite actualización de acciones.")
        return False

    updated = False
    for comp in companies.get("companies", []):
        ticker_symbol = comp.get("ticker")
        if not ticker_symbol:
            continue
        try:
            tk = yf.Ticker(ticker_symbol)
            hist = tk.history(period="1y", interval="1mo")
            if hist is None or hist.empty:
                continue
            closes = hist["Close"].dropna()
            if len(closes) < 2:
                continue
            latest = round(float(closes.iloc[-1]), 2)
            prev = round(float(closes.iloc[-2]), 2)
            first = round(float(closes.iloc[0]), 2)
            comp["priceUsd"] = latest
            comp["change1m"] = pct_change(latest, prev)
            comp["change1y"] = pct_change(latest, first)

            pts = []
            for idx, val in closes.tail(12).items():
                pts.append({"date": idx.strftime("%Y-%m"), "price": round(float(val), 2)})
            if pts:
                comp["history"] = pts

            daily = tk.history(period="5d", interval="1d")
            if daily is not None and len(daily["Close"].dropna()) >= 2:
                d_closes = daily["Close"].dropna()
                comp["change1d"] = pct_change(float(d_closes.iloc[-1]), float(d_closes.iloc[-2]))

            info = {}
            try:
                info = tk.info or {}
            except Exception:
                info = {}

            mcap = info.get("marketCap")
            if mcap:
                comp["marketCapB"] = round(float(mcap) / 1e9, 2)
            rev = info.get("totalRevenue")
            if rev:
                comp["revenueB"] = round(float(rev) / 1e9, 2)
            ebitda = info.get("ebitda")
            if ebitda:
                comp["ebitdaB"] = round(float(ebitda) / 1e9, 2)
            fcf = info.get("freeCashflow")
            if fcf:
                comp["freeCashFlowB"] = round(float(fcf) / 1e9, 2)
            div = info.get("dividendYield")
            if div is not None:
                comp["dividendYield"] = round(float(div) * 100, 2)
            pe = info.get("trailingPE") or info.get("forwardPE")
            if pe is not None and float(pe) > 0:
                comp["peRatio"] = round(float(pe), 1)

            updated = True
            logger.info("Acción actualizada %s: USD %.2f", ticker_symbol, latest)
        except Exception as exc:
            logger.warning("No se pudo actualizar %s: %s", ticker_symbol, exc)

    return updated


def http_get_bytes(url: str, timeout: int = 20, retries: int = 2) -> bytes:
    last_exc = None
    for attempt in range(retries + 1):
        try:
            if requests is not None:
                resp = requests.get(url, headers=HEADERS, timeout=timeout)
                resp.raise_for_status()
                return resp.content
            req = urllib.request.Request(url, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.read()
        except Exception as exc:
            last_exc = exc
            if "429" in str(exc) and attempt < retries:
                time.sleep(2.5 * (attempt + 1))
                continue
            raise last_exc
    raise last_exc


def classify_sector(title: str, summary: str, default_sector: str = "Energía") -> str:
    txt = f"{title} {summary}".lower()
    macro_kw = (
        # Internacional
        "opep", "opec", "sancion", "sanction", "arancel", "tariff", "guerra", "war",
        "ormuz", "hormuz", "mar rojo", "red sea", "fed ", "federal reserve", "tasas",
        "interest rate", "geopolit", "geopolít", "embargo", "iran", "irán", "israel",
        "ucrania", "ukraine", "flete", "ruta marítima", "shipping", "china demand",
        "demanda de china", "ee.uu.", "u.s. economy", "dollar",
        # Nacional (Argentina)
        "rigi", "retenciones", "derechos de exportación", "dólar", "dolar", "tipo de cambio",
        "inflación", "inflacion", "bcra", "banco central", "reservas", "balanza comercial",
        "superávit comercial", "superavit comercial", "tarifas", "acuerdo provincial",
        "gobernadores", "congreso", "decreto", "impuesto", "regalías", "regalias",
    )
    mining_kw = (
        "litio", "lithium", "cobre", "copper", "oro ", "gold", "plata ", "silver",
        "miner", "mining", "salmuera", "espodumeno", "segemar", "siacam",
        "catamarca", "jujuy", "salta", "san juan", "uranio", "níquel", "nickel", "aluminio",
    )
    if default_sector == "Macro / Geopolítica" or any(k in txt for k in macro_kw):
        return "Macro / Geopolítica"
    if default_sector == "Minería" or any(k in txt for k in mining_kw):
        return "Minería"
    return "Energía"


def fetch_rss_items(
    url: str,
    source_name: str,
    origin: str,
    topic: str,
    sector: str = "Energía",
    limit: int = 20,
) -> list[dict]:
    content = http_get_bytes(url, timeout=20)
    root = ET.fromstring(content)
    items = []
    for idx, node in enumerate(root.findall(".//item")[:limit]):
        title = strip_html(node.findtext("title") or "", max_len=170)
        link = (node.findtext("link") or "").strip()
        pub_iso = parse_rss_date_utc(node.findtext("pubDate") or "")
        if not pub_iso:
            continue
        desc = strip_html(node.findtext("description") or "", max_len=280)
        # Google News RSS exposes real media name in <source>
        node_source = strip_html(node.findtext("source") or "", max_len=60)
        final_source = node_source if node_source else source_name
        # Strip trailing " - Media" from Google News titles if duplicate
        if node_source and title.endswith(f" - {node_source}"):
            title = title[: -(len(node_source) + 3)].strip()
        if not title or not link:
            continue
        final_sector = classify_sector(title, desc, sector)
        items.append(
            {
                "id": f"{origin.lower()}-{idx}-{abs(hash(link)) % 100000}",
                "title": title,
                "source": final_source,
                "url": link,
                "date": pub_iso,
                "publishedAt": pub_iso,
                "origin": origin,
                "region": origin,
                "sector": final_sector,
                "topic": topic,
                "type": "Noticia",
                "summary": desc or title,
                "marketImpact": (
                    "Impacto macroeconómico, regulatorio o geopolítico sobre precios y proyectos."
                    if final_sector == "Macro / Geopolítica"
                    else "Seguimiento de oferta, demanda y proyectos de minería y litio."
                    if final_sector == "Minería"
                    else "Seguimiento informativo de mercado y oferta/demanda energética."
                ),
            }
        )
    return items


def update_news(global_data: dict) -> bool:
    """Descarga noticias reales de Energía, Minería y Macro/Geopolítica (AR y Global), filtra 30 días, deduplica, equilibra (~54) y ordena desc."""
    collected: list[dict] = []

    feeds = [
        # Energía — Argentina
        ("https://econojournal.com.ar/feed/", "EconoJournal", "Argentina", "Vaca Muerta", "Energía", 15),
        ("https://news.google.com/rss/search?q=Vaca+Muerta+OR+YPF+OR+Vista+Energy+OR+Pampa+Energia+OR+VMOS+OR+Oldelval&hl=es-419&gl=AR&ceid=AR:es-419", "Google News AR", "Argentina", "Vaca Muerta", "Energía", 16),
        ("https://news.google.com/rss/search?q=gasoducto+OR+oleoducto+OR+GNL+Argentina+OR+nafta+OR+gasoil+OR+refinacion&hl=es-419&gl=AR&ceid=AR:es-419", "Google News AR Combustibles", "Argentina", "Gas & Combustibles", "Energía", 14),
        ("https://news.google.com/rss/search?q=site:ambito.com+Vaca+Muerta+OR+petroleo+OR+YPF+OR+gasoducto+OR+litio&hl=es-419&gl=AR&ceid=AR:es-419", "Ámbito", "Argentina", "Argentina", "Energía", 12),
        ("https://news.google.com/rss/search?q=site:masenergia.lmneuquen.com+OR+site:energiaonline.com.ar&hl=es-419&gl=AR&ceid=AR:es-419", "Más Energía", "Argentina", "Vaca Muerta", "Energía", 12),
        # Energía — Internacional
        ("https://oilprice.com/rss/main", "OilPrice.com", "Global", "Mercados", "Energía", 14),
        ("https://www.rigzone.com/news/rss/rigzone_latest.aspx", "Rigzone", "Global", "Mercados", "Energía", 12),
        ("https://www.rigzone.com/news/rss/rigzone_production.aspx", "Rigzone", "Global", "Producción", "Energía", 8),
        ("https://news.google.com/rss/search?q=Brent+crude+OR+WTI+oil+OR+natural+gas+OR+LNG+export&hl=en-US&gl=US&ceid=US:en", "Google News Global", "Global", "Mercados", "Energía", 14),
        # Minería, Litio & Cobre — Argentina y Global
        ("https://news.google.com/rss/search?q=litio+Argentina+OR+cobre+San+Juan+OR+mineria+Salta+OR+Jujuy+OR+Catamarca&hl=es-419&gl=AR&ceid=AR:es-419", "Google News AR Minería", "Argentina", "Litio & Minería", "Minería", 16),
        ("https://news.google.com/rss/search?q=oro+plata+mineria+Argentina+OR+exportaciones+mineras+Argentina&hl=es-419&gl=AR&ceid=AR:es-419", "Google News AR Metales", "Argentina", "Oro & Plata", "Minería", 12),
        ("https://news.google.com/rss/search?q=lithium+OR+copper+mining+OR+gold+price+OR+silver+market&hl=en-US&gl=US&ceid=US:en", "Google News Global Mining", "Global", "Cobre & Metales", "Minería", 16),
        # Macro & Geopolítica — Nacional (Argentina)
        ("https://news.google.com/rss/search?q=RIGI+energia+OR+RIGI+mineria+OR+retenciones+petroleo+OR+tarifas+gas+Argentina&hl=es-419&gl=AR&ceid=AR:es-419", "Google News AR Macro", "Argentina", "Geopolítica & Macro", "Macro / Geopolítica", 16),
        ("https://news.google.com/rss/search?q=balanza+comercial+energetica+Argentina+OR+exportaciones+energia+dolar+BCRA+reservas&hl=es-419&gl=AR&ceid=AR:es-419", "Google News AR Economía", "Argentina", "Geopolítica & Macro", "Macro / Geopolítica", 14),
        # Macro & Geopolítica — Internacional
        ("https://news.google.com/rss/search?q=OPEC+OR+oil+sanctions+OR+Strait+of+Hormuz+OR+Red+Sea+shipping+OR+copper+tariffs+OR+Fed+rates+gold&hl=en-US&gl=US&ceid=US:en", "Google News Macro Global", "Global", "Geopolítica & Macro", "Macro / Geopolítica", 18),
        ("https://news.google.com/rss/search?q=China+oil+demand+OR+US+tariffs+commodities+OR+geopolitics+crude+oil&hl=en-US&gl=US&ceid=US:en", "Google News Geopolítica Global", "Global", "Geopolítica & Macro", "Macro / Geopolítica", 14),
    ]

    failed_feeds = []
    for url, source_name, origin, topic, sector, limit in feeds:
        if "news.google.com" in url:
            time.sleep(1.0)
        try:
            items = fetch_rss_items(url, source_name, origin, topic, sector=sector, limit=limit)
            collected.extend(items)
            logger.info("RSS %s (%s): %d noticias obtenidas", source_name, sector, len(items))
        except Exception as exc:
            failed_feeds.append(f"{source_name}: {exc}")
            logger.warning("No se pudo leer RSS %s: %s", source_name, exc)

    if failed_feeds:
        logger.warning("Feeds con fallo (ignorados de forma segura): %s", " | ".join(failed_feeds))

    if not collected:
        return False

    cutoff = datetime.now(timezone.utc) - timedelta(days=30)
    seen_urls = set()
    seen_titles = set()
    unique = []
    for item in collected:
        pub_iso = item.get("publishedAt") or item.get("date")
        try:
            dt = datetime.fromisoformat(str(pub_iso).replace("Z", "+00:00"))
        except Exception:
            continue
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        if dt < cutoff:
            continue

        norm_title = re.sub(r"[^a-z0-9]+", " ", item["title"].lower()).strip()
        if item["url"] in seen_urls or (norm_title and norm_title in seen_titles):
            continue
        seen_urls.add(item["url"])
        if norm_title:
            seen_titles.add(norm_title)
        item["_ts"] = dt.timestamp()
        unique.append(item)

    # Orden global descendente
    unique.sort(key=lambda x: x["_ts"], reverse=True)

    # Mantener ~55 noticias equilibradas entre Energía, Minería y Macro/Geopolítica (AR + Global)
    TARGET_TOTAL = 55
    quotas = {
        ("Energía", "Argentina"): 11,
        ("Energía", "Global"): 10,
        ("Minería", "Argentina"): 8,
        ("Minería", "Global"): 8,
        ("Macro / Geopolítica", "Argentina"): 9,
        ("Macro / Geopolítica", "Global"): 9,
    }
    selected = []
    selected_urls = set()
    counts = {k: 0 for k in quotas}

    for item in unique:
        key = (item.get("sector"), item.get("origin"))
        if key in quotas and counts[key] < quotas[key]:
            selected.append(item)
            selected_urls.add(item["url"])
            counts[key] += 1

    # Rellenar hasta TARGET_TOTAL con las más recientes restantes si alguna cuota no llegó al tope
    if len(selected) < TARGET_TOTAL:
        for item in unique:
            if len(selected) >= TARGET_TOTAL:
                break
            if item["url"] not in selected_urls:
                selected.append(item)
                selected_urls.add(item["url"])

    # Reordenar lista final de forma estrictamente descendente global
    selected.sort(key=lambda x: x["_ts"], reverse=True)
    for item in selected:
        item.pop("_ts", None)

    # Traducir al español (title_es / summary_es) solo noticias en inglés sin traducción previa
    prev_cache = {}
    for prev in global_data.get("news", []) or []:
        if isinstance(prev, dict) and prev.get("title_es") and prev.get("title_es") != prev.get("title"):
            if prev.get("url"):
                prev_cache[prev["url"]] = prev
            if prev.get("title"):
                prev_cache[prev["title"]] = prev

    def looks_spanish(text: str) -> bool:
        low = f" {text.lower()} "
        if any(ch in low for ch in "áéíóúüñ¿¡"):
            return True
        return any(w in low for w in (" de ", " la ", " el ", " en ", " para ", " con ", " por ", " del ", " los ", " las "))

    try:
        from deep_translator import GoogleTranslator, MyMemoryTranslator
    except Exception:
        GoogleTranslator = None
        MyMemoryTranslator = None

    def traducir_a_es(texto: str) -> str | None:
        if not texto or MyMemoryTranslator is None:
            return None
        try:
            res = MyMemoryTranslator(source="en-US", target="es-ES").translate(texto[:450])
            if res and res.strip() and res.strip() != texto.strip():
                return res.strip()
        except Exception as exc:
            logger.warning("Fallback MyMemoryTranslator falló: %s", exc)
        return None

    cached_count = 0
    new_count = 0
    skipped_count = 0
    to_translate_items = []

    for item in selected:
        cached = prev_cache.get(item.get("url")) or prev_cache.get(item.get("title"))
        if cached and cached.get("title_es") and cached.get("title_es") != item.get("title"):
            item["title_es"] = cached["title_es"]
            if cached.get("summary_es"):
                item["summary_es"] = cached["summary_es"]
            cached_count += 1
            continue

        title_txt = str(item.get("title") or "").strip()
        if not title_txt or item.get("origin") == "Argentina" or looks_spanish(title_txt):
            skipped_count += 1
            continue

        to_translate_items.append(item)

    if to_translate_items and GoogleTranslator is not None:
        titles_batch = [str(it.get("title") or "").strip() for it in to_translate_items]
        translated_titles: list[str | None] = [None] * len(titles_batch)
        try:
            gt = GoogleTranslator(source="en", target="es")
            batch_res = gt.translate_batch(titles_batch)
            if isinstance(batch_res, list) and len(batch_res) == len(titles_batch):
                translated_titles = batch_res
        except Exception as exc:
            logger.warning("GoogleTranslator.translate_batch falló (%s); usando MyMemoryTranslator.", exc)

        for idx, item in enumerate(to_translate_items):
            orig_title = titles_batch[idx]
            tr_title = translated_titles[idx]
            if not tr_title or tr_title.strip() == orig_title:
                tr_title = traducir_a_es(orig_title)
                time.sleep(0.25)

            if tr_title and tr_title.strip() != orig_title:
                item["title_es"] = tr_title.strip()
                new_count += 1
                summary_txt = str(item.get("summary") or "").strip()
                if summary_txt and not looks_spanish(summary_txt):
                    tr_sum = traducir_a_es(summary_txt[:450])
                    if tr_sum:
                        item["summary_es"] = tr_sum
            else:
                skipped_count += 1
    else:
        skipped_count += len(to_translate_items)

    logger.info(
        "Traducciones completadas: %d nuevas, %d desde caché, %d sin traducir.",
        new_count,
        cached_count,
        skipped_count,
    )

    global_data["news"] = selected
    logger.info("Noticias finales guardadas (ventana 30d, equilibradas, orden desc): %d", len(global_data["news"]))
    return True


def main() -> None:
    markets = load_json(MARKETS_PATH)
    markets_changed = False
    if update_dolar_ars(markets):
        markets_changed = True
    if update_euro_ars(markets):
        markets_changed = True
    if update_eia_benchmarks(markets):
        markets_changed = True
    if update_metals_yfinance(markets):
        markets_changed = True
    if markets_changed:
        markets["isSample"] = False
        markets["lastUpdated"] = TODAY_ISO
        save_json(MARKETS_PATH, markets)

    companies = load_json(COMPANIES_PATH)
    if update_stocks(companies):
        companies["isSample"] = False
        companies["lastUpdated"] = TODAY_ISO
        save_json(COMPANIES_PATH, companies)

    if GLOBAL_PATH.exists():
        global_data = load_json(GLOBAL_PATH)
        if update_news(global_data):
            global_data["isSample"] = False
            global_data["lastUpdated"] = TODAY_ISO
            save_json(GLOBAL_PATH, global_data)


if __name__ == "__main__":
    main()
