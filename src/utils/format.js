const MONTHS_SHORT_ES = [
  'ene', 'feb', 'mar', 'abr', 'may', 'jun',
  'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
];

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

export function getCurrencyMultiplier(currency = 'USD', rates = {}) {
  if (currency === 'ARS') return Number(rates.usdArsRate || 1);
  if (currency === 'EUR') return Number(rates.usdEurRate || 0.95);
  if (currency === 'BRL') return Number(rates.usdBrlRate || 6.0);
  return 1;
}

export function convertFromUsd(priceUsd, currency = 'USD', rates = {}) {
  if (priceUsd === null || priceUsd === undefined || Number.isNaN(Number(priceUsd))) {
    return null;
  }
  return Number(priceUsd) * getCurrencyMultiplier(currency, rates);
}

export function formatMoney(priceUsd, currency = 'USD', rates = 1, decimals = 2) {
  if (priceUsd === null || priceUsd === undefined || Number.isNaN(Number(priceUsd))) {
    return '—';
  }
  // Backwards compatibility if a plain number (usdArsRate) is passed
  const rateObj = typeof rates === 'number' ? { usdArsRate: rates } : (rates || {});
  const amount = convertFromUsd(priceUsd, currency, rateObj);
  if (amount === null) return '—';
  const actualDecimals = currency === 'ARS' && Math.abs(amount) >= 1000 ? 0 : decimals;
  const formatted = amount.toLocaleString('es-AR', {
    minimumFractionDigits: actualDecimals,
    maximumFractionDigits: actualDecimals,
  });
  return `${currency} ${formatted}`;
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

export function formatDateShort(isoDate) {
  if (!isoDate) return '—';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  return `${day} ${MONTHS_SHORT_ES[monthIdx] || parts[1]}`;
}

export function calcStats(history = []) {
  const prices = history.map((h) => Number(h.price)).filter((n) => !Number.isNaN(n) && n > 0);
  if (prices.length === 0) {
    return { avg: null, volatility: null };
  }
  const avg = prices.reduce((a, b) => a + b, 0) / prices.length;
  const returns = [];
  for (let i = 1; i < prices.length; i += 1) {
    returns.push((prices[i] - prices[i - 1]) / prices[i - 1]);
  }
  let volatility = 0;
  if (returns.length > 1) {
    const meanR = returns.reduce((a, b) => a + b, 0) / returns.length;
    const variance =
      returns.reduce((acc, r) => acc + (r - meanR) ** 2, 0) / (returns.length - 1);
    volatility = Math.sqrt(variance) * 100;
  }
  return { avg, volatility };
}
