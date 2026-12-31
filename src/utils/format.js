export function formatNumber(value, decimals = 2) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—';
  }
  return Number(value).toLocaleString('es-AR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatInteger(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—';
  }
  return Number(value).toLocaleString('es-AR', {
    maximumFractionDigits: 0,
  });
}

export function formatMoney(priceUsd, currency = 'USD', usdArsRate = 1, decimals = 2) {
  if (priceUsd === null || priceUsd === undefined || Number.isNaN(Number(priceUsd))) {
    return '—';
  }
  const amount = currency === 'ARS' ? Number(priceUsd) * Number(usdArsRate || 1) : Number(priceUsd);
  const actualDecimals = currency === 'ARS' && amount >= 1000 ? 0 : decimals;
  const formatted = amount.toLocaleString('es-AR', {
    minimumFractionDigits: actualDecimals,
    maximumFractionDigits: actualDecimals,
  });
  return currency === 'ARS' ? `ARS ${formatted}` : `USD ${formatted}`;
}

export function formatPercent(value, showSign = true) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—';
  }
  const num = Number(value);
  const sign = showSign && num > 0 ? '+' : '';
  return `${sign}${num.toLocaleString('es-AR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}%`;
}

export function formatDateAr(isoDate) {
  if (!isoDate) return '—';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}
