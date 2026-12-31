import json
import logging
import os
from datetime import date
from pathlib import Path

import requests

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("barrilar-updater")

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "src" / "data"
MARKETS_PATH = DATA_DIR / "markets.json"
COMPANIES_PATH = DATA_DIR / "companies.json"
TODAY_ISO = date.today().isoformat()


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


def update_dolar_ars(markets: dict) -> bool:
    """Actualiza usdArsRate y usdArsSource desde dolarapi.com."""
    try:
        resp = requests.get("https://dolarapi.com/v1/dolares", timeout=15)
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
            bench["change1y"] = pct_change(latest, hist[0]["price"])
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

            # History (últimos 12 puntos)
            pts = []
            for idx, val in closes.tail(12).items():
                pts.append({"date": idx.strftime("%Y-%m"), "price": round(float(val), 2)})
            if pts:
                comp["history"] = pts

            # Daily variation via 5d history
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

            updated = True
            logger.info("Acción actualizada %s: USD %.2f", ticker_symbol, latest)
        except Exception as exc:
            logger.warning("No se pudo actualizar %s: %s", ticker_symbol, exc)

    return updated


def main() -> None:
    markets = load_json(MARKETS_PATH)
    markets_changed = False
    if update_dolar_ars(markets):
        markets_changed = True
    if update_eia_benchmarks(markets):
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


if __name__ == "__main__":
    main()
