#!/usr/bin/env python3
"""
BarrilAR - Actualizador automático de Bonos y Obligaciones Negociables (ONs)
del sector Energía, Petróleo, Gas, Vaca Muerta, Eléctricas/Renovables y Minería.

Fuente pública gratuita:
  - Data912 API (https://data912.com/live/arg_corp) — Panel educativo / no real-time de ONs BYMA.

Regla estricta: NO inventa precios, TIR, cupones ni vencimientos.
Campos no provistos por la API quedan en null y se muestran como "—" en la UI.
Guarda el resultado en public/data/bonds.json.
"""

from __future__ import annotations

import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import requests

ROOT = Path(__file__).resolve().parent.parent
OUT_PATH = ROOT / "public" / "data" / "bonds.json"
TIMEOUT = 15
DATA912_CORP_URL = "https://data912.com/live/arg_corp"

HEADERS = {
    "User-Agent": "BarrilAR-BondsBot/1.0 (+https://barrilar.com.ar)",
    "Accept": "application/json",
}

# Mapeo de prefijos BYMA reales a (Emisor, ticker logo si existe, sector)
ISSUER_PREFIX_MAP: list[tuple[str, str, str, str]] = [
    ("YMC", "YPF", "YPF", "Petróleo y Gas"),
    ("YM", "YPF", "YPF", "Petróleo y Gas"),
    ("YP", "YPF", "YPF", "Petróleo y Gas"),
    ("VSC", "Vista Energy", "VIST", "Petróleo y Gas"),
    ("VS", "Vista Energy", "VIST", "Petróleo y Gas"),
    ("PN", "Pan American Energy", "PAE", "Petróleo y Gas"),
    ("PAE", "Pan American Energy", "PAE", "Petróleo y Gas"),
    ("MGC", "Pampa Energía", "PAMP", "Petróleo y Gas"),
    ("MG", "Pampa Energía", "PAMP", "Petróleo y Gas"),
    ("PT", "Pampa Energía", "PAMP", "Petróleo y Gas"),
    ("TT", "Tecpetrol", "TECP", "Petróleo y Gas"),
    ("TEC", "Tecpetrol", "TECP", "Petróleo y Gas"),
    ("TSC", "TGS", "TGS", "Transporte de Gas"),
    ("TGS", "TGS", "TGS", "Transporte de Gas"),
    ("TGN", "TGN", "TGN", "Transporte de Gas"),
    ("T6", "TGN", "TGN", "Transporte de Gas"),
    ("GN", "Genneia", "GNNE", "Eléctricas / Renovables"),
    ("GEN", "Genneia", "GNNE", "Eléctricas / Renovables"),
    ("MSU", "MSU Energy", "MSU", "Eléctricas / Renovables"),
    ("MR", "MSU Energy", "MSU", "Eléctricas / Renovables"),
    ("PQ", "PCR", "PCR", "Eléctricas / Renovables"),
    ("PC", "PCR", "PCR", "Eléctricas / Renovables"),
    ("ALB", "Albanesi", "ALB", "Eléctricas / Renovables"),
    ("AL", "Albanesi", "ALB", "Eléctricas / Renovables"),
    ("CP", "CGC", "CGC", "Petróleo y Gas"),
    ("CG", "CGC", "CGC", "Petróleo y Gas"),
    ("CAP", "Capex", "CAPX", "Petróleo y Gas"),
    ("PLU", "Pluspetrol", "PLUS", "Petróleo y Gas"),
    ("EDN", "Edenor", "EDN", "Eléctricas / Renovables"),
    ("DNC", "Edenor", "EDN", "Eléctricas / Renovables"),
    ("CEPU", "Central Puerto", "CEPU", "Eléctricas / Renovables"),
    ("RC", "Rizobacter / Agro-Energía", "RZO", "Eléctricas / Renovables"),
]


def match_issuer(symbol: str) -> tuple[str, str, str] | None:
    sym = symbol.upper().strip()
    for prefix, issuer, logo_ticker, sector in ISSUER_PREFIX_MAP:
        if sym.startswith(prefix):
            return issuer, logo_ticker, sector
    return None


def infer_currency(symbol: str) -> str:
    sym = symbol.upper().strip()
    if sym.endswith("D"):
        return "USD MEP"
    if sym.endswith("C"):
        return "USD CCL"
    if sym.endswith("O"):
        return "ARS"
    return "USD"


def to_float(val: Any) -> float | None:
    if val is None or val == "":
        return None
    try:
        num = float(val)
        return num if num == num else None
    except Exception:
        return None


def fetch_data912_corp() -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    try:
        resp = requests.get(DATA912_CORP_URL, headers=HEADERS, timeout=TIMEOUT)
        if resp.status_code != 200:
            print(f"[Data912 arg_corp] HTTP {resp.status_code}")
            return []
        data = resp.json()
        if not isinstance(data, list):
            print("[Data912 arg_corp] Respuesta inesperada (no es lista).")
            return []

        for row in data:
            if not isinstance(row, dict):
                continue
            symbol = str(row.get("symbol") or "").strip().upper()
            if not symbol:
                continue
            matched = match_issuer(symbol)
            if not matched:
                continue
            issuer, logo_ticker, sector = matched
            price = to_float(row.get("c"))
            pct_change = to_float(row.get("pct_change"))
            volume = to_float(row.get("v"))
            bid = to_float(row.get("px_bid"))
            ask = to_float(row.get("px_ask"))
            if price is None and bid is None and ask is None:
                continue

            items.append(
                {
                    "symbol": symbol,
                    "issuer": issuer,
                    "logoTicker": logo_ticker,
                    "sector": sector,
                    "currency": infer_currency(symbol),
                    "price": price,
                    "change1d": pct_change,
                    "volume": volume,
                    "bid": bid,
                    "ask": ask,
                    # Campos no provistos por Data912: se mantienen null (nunca inventados)
                    "tir": None,
                    "coupon": None,
                    "maturity": None,
                    "law": None,
                    "source": "Data912 (BYMA)",
                }
            )
    except Exception as exc:
        print(f"[Data912 arg_corp] Error: {exc}")

    # Ordenar por volumen descendente para priorizar especies líquidas
    items.sort(key=lambda x: x.get("volume") or 0, reverse=True)
    print(f"[Data912 arg_corp] {len(items)} ONs del sector energía/minería obtenidas.")
    return items


def main() -> int:
    bonds = fetch_data912_corp()
    payload = {
        "lastUpdated": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        "source": "Data912 (panel educativo BYMA · no real-time)",
        "sourceUrl": "https://data912.com/live/arg_corp",
        "total": len(bonds),
        "items": bonds,
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Guardado {OUT_PATH} · Total ONs reales: {len(bonds)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
