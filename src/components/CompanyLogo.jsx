import { useState } from 'react';

const COMPANY_BRANDS = {
  YPF:  { domain: 'ypf.com',             bg: '#0056A6', fg: '#FFFFFF', label: 'YPF' },
  VIST: { domain: 'vistaenergy.com',     bg: '#0F172A', fg: '#22C55E', label: 'VIST' },
  PBR:  { domain: 'petrobras.com.br',    bg: '#008542', fg: '#FFD100', label: 'PBR' },
  PAMP: { domain: 'pampa.com',           bg: '#1E3A8A', fg: '#FDE047', label: 'PAMP' },
  TGS:  { domain: 'tgs.com.ar',          bg: '#0E7490', fg: '#FFFFFF', label: 'TGS' },
  XOM:  { domain: 'exxonmobil.com',      bg: '#DC2626', fg: '#FFFFFF', label: 'XOM' },
  CVX:  { domain: 'chevron.com',         bg: '#1D4ED8', fg: '#F87171', label: 'CVX' },
  SHEL: { domain: 'shell.com',           bg: '#FACC15', fg: '#B91C1C', label: 'SHEL' },
  TTE:  { domain: 'totalenergies.com',   bg: '#EF4444', fg: '#FFFFFF', label: 'TTE' },
  BP:   { domain: 'bp.com',              bg: '#15803D', fg: '#FDE047', label: 'BP' },
  COP:  { domain: 'conocophillips.com',  bg: '#991B1B', fg: '#FFFFFF', label: 'COP' },
  SLB:  { domain: 'slb.com',             bg: '#001489', fg: '#FFFFFF', label: 'SLB' },
  HAL:  { domain: 'halliburton.com',     bg: '#B91C1C', fg: '#FFFFFF', label: 'HAL' },
  OXY:  { domain: 'oxy.com',             bg: '#1E40AF', fg: '#EF4444', label: 'OXY' },
  EQNR: { domain: 'equinor.com',         bg: '#EC4899', fg: '#FFFFFF', label: 'EQNR' },
};

// Tickers whose public favicon endpoints often return blank/generic/broken icons -> render crisp institutional SVG badge directly
const FORCE_SVG_BADGE = new Set(['TGS', 'COP']);

const SIZE_CLASSES = {
  sm: { box: 'h-6 w-6 rounded-md', text: 'text-[8px]' },
  md: { box: 'h-8 w-8 rounded-lg', text: 'text-[9px]' },
  lg: { box: 'h-11 w-11 rounded-xl', text: 'text-[11px]' },
};

export default function CompanyLogo({ ticker = '', name = '', size = 'md', className = '' }) {
  const [imgError, setImgError] = useState(false);
  const code = String(ticker || '').toUpperCase().trim();
  const brand = COMPANY_BRANDS[code] || {
    domain: null,
    bg: '#1F2937',
    fg: '#D4A14E',
    label: code.slice(0, 4) || '?',
  };
  const sz = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const useSvgDirectly = FORCE_SVG_BADGE.has(code);
  const logoUrl =
    !useSvgDirectly && brand.domain
      ? `https://www.google.com/s2/favicons?domain=${brand.domain}&sz=128`
      : null;

  if (logoUrl && !imgError) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden border border-lightBorder/80 dark:border-darkBorder/80 bg-white ${sz.box} ${className}`}
        title={name || code}
      >
        <img
          src={logoUrl}
          alt={name || code}
          onError={() => setImgError(true)}
          loading="lazy"
          className="h-full w-full object-contain p-0.5"
        />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center font-bold tracking-tight border border-white/15 select-none shadow-sm ${sz.box} ${sz.text} ${className}`}
      style={{ backgroundColor: brand.bg, color: brand.fg }}
      title={name || code}
      aria-label={name || code}
    >
      {brand.label}
    </span>
  );
}
