import html
import json
import logging
import os
import re
import xml.etree.ElementTree as ET
from datetime import date, datetime
from email.utils import parsedate_to_datetime
from pathlib import Path

import requests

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


def parse_rss_date(raw_date: str) -> str:
    if not raw_date:
        return TODAY_ISO
    try:
        dt = parsedate_to_datetime(raw_date)
        return dt.strftime("%Y-%m-%d")
    except Exception:
        try:
            return datetime.fromisoformat(raw_date.replace("Z", "+00:00")).strftime("%Y-%m-%d")
        except Exception:
            return TODAY_ISO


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


def fetch_rss_items(
    url: str,
    source_name: str,
    origin: str,
    topic: str,
    limit: int = 8,
) -> list[dict]:
    resp = requests.get(url, headers=HEADERS, timeout=20)
    resp.raise_for_status()
    root = ET.fromstring(resp.content)
    items = []
    for idx, node in enumerate(root.findall(".//item")[:limit]):
        title = strip_html(node.findtext("title") or "", max_len=170)
        link = (node.findtext("link") or "").strip()
        pub_date = parse_rss_date(node.findtext("pubDate") or "")
        desc = strip_html(node.findtext("description") or "", max_len=280)
        # Google News RSS exposes real media name in <source>
        node_source = strip_html(node.findtext("source") or "", max_len=60)
        final_source = node_source if node_source else source_name
        # Strip trailing " - Media" from Google News titles if duplicate
        if node_source and title.endswith(f" - {node_source}"):
            title = title[: -(len(node_source) + 3)].strip()
        if not title or not link:
            continue
        items.append(
            {
                "id": f"{origin.lower()}-{idx}-{abs(hash(link)) % 100000}",
                "title": title,
                "source": final_source,
                "url": link,
                "date": pub_date,
                "origin": origin,
                "region": origin,
                "topic": topic,
                "type": "Noticia",
                "summary": desc or title,
                "marketImpact": "Seguimiento informativo de mercado y oferta/demanda energética.",
            }
        )
    return items


def update_news(global_data: dict) -> bool:
    """Descarga noticias reales desde RSS de Argentina y Global con deduplicación por título y URL."""
    collected: list[dict] = []

    feeds = [
        # Argentina
        (
            "https://econojournal.com.ar/feed/",
            "EconoJournal",
            "Argentina",
            "Vaca Muerta",
            10,
        ),
        (
            "https://news.google.com/rss/search?q=Vaca+Muerta+OR+YPF+OR+petroleo+OR+GNL+Argentina&hl=es-419&gl=AR&ceid=AR:es-419",
            "Google News AR",
            "Argentina",
            "Vaca Muerta",
            10,
        ),
        (
            "https://news.google.com/rss/search?q=site:ambito.com+energia+OR+petroleo+OR+Vaca+Muerta&hl=es-419&gl=AR&ceid=AR:es-419",
            "Ámbito",
            "Argentina",
            "Argentina",
            8,
        ),
        (
            "https://news.google.com/rss/search?q=site:masenergia.lmneuquen.com+OR+site:energiaonline.com.ar&hl=es-419&gl=AR&ceid=AR:es-419",
            "Más Energía",
            "Argentina",
            "Vaca Muerta",
            8,
        ),
        # Internacional
        (
            "https://oilprice.com/rss/main",
            "OilPrice.com",
            "Global",
            "Mercados",
            8,
        ),
        (
            "https://www.rigzone.com/news/rss/rigzone_latest.aspx",
            "Rigzone",
            "Global",
            "Mercados",
            6,
        ),
        (
            "https://www.rigzone.com/news/rss/rigzone_production.aspx",
            "Rigzone",
            "Global",
            "Producción",
            6,
        ),
        (
            "https://www.rigzone.com/news/rss/rigzone_finance.aspx",
            "Rigzone",
            "Global",
            "Empresas",
            6,
        ),
        (
            "https://news.google.com/rss/search?q=OPEC+OR+Brent+crude+OR+WTI+oil+OR+LNG+market&hl=en-US&gl=US&ceid=US:en",
            "Google News Global",
            "Global",
            "Mercados",
            8,
        ),
        # Minería, Litio & Cobre (Argentina y Global)
        (
            "https://news.google.com/rss/search?q=litio+OR+cobre+OR+mineria+OR+RIGI+Argentina&hl=es-419&gl=AR&ceid=AR:es-419",
            "Google News AR Minería",
            "Argentina",
            "Litio & Minería",
            8,
        ),
        (
            "https://news.google.com/rss/search?q=lithium+OR+copper+mining+OR+gold+price+market&hl=en-US&gl=US&ceid=US:en",
            "Google News Global Mining",
            "Global",
            "Cobre & Metales",
            6,
        ),
    ]

    for url, source_name, origin, topic, limit in feeds:
        try:
            items = fetch_rss_items(url, source_name, origin, topic, limit=limit)
            is_mining = "miner" in topic.lower() or "litio" in topic.lower() or "cobre" in topic.lower()
            for it in items:
                it["sector"] = "Minería" if is_mining else "Energía"
            collected.extend(items)
            logger.info("RSS %s: %d noticias obtenidas", source_name, len(items))
        except Exception as exc:
            logger.warning("No se pudo leer RSS %s: %s", source_name, exc)

    if not collected:
        return False

    seen_urls = set()
    seen_titles = set()
    unique = []
    for item in collected:
        norm_title = re.sub(r"[^a-z0-9]+", " ", item["title"].lower()).strip()
        if item["url"] in seen_urls or (norm_title and norm_title in seen_titles):
            continue
        seen_urls.add(item["url"])
        if norm_title:
            seen_titles.add(norm_title)
        unique.append(item)

    unique.sort(key=lambda x: x.get("date", ""), reverse=True)
    global_data["news"] = unique[:60]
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
