import { useState } from 'react';

const COMPANY_BRANDS = {
  YPF:      { tv: 'ypf',                        bg: '#00529B', fg: '#FFFFFF', label: 'YPF' },
  VIST:     { tv: 'vista-energy',               bg: '#0F172A', fg: '#22C55E', label: 'VIST' },
  PBR:      { tv: null,                         bg: '#008542', fg: '#FFD100', label: 'PBR' },
  PAMP:     { tv: 'pampa-energia',              bg: '#1E3A8A', fg: '#FDE047', label: 'PAMP' },
  TGS:      { tv: null,                         bg: '#0E7490', fg: '#FFFFFF', label: 'TGS' },
  XOM:      { tv: 'exxon',                      bg: '#DC2626', fg: '#FFFFFF', label: 'XOM' },
  CVX:      { tv: 'chevron',                    bg: '#1D4ED8', fg: '#F87171', label: 'CVX' },
  SHEL:     { tv: 'shell',                      bg: '#FACC15', fg: '#B91C1C', label: 'SHEL' },
  TTE:      { tv: null,                         bg: '#EF4444', fg: '#FFFFFF', label: 'TTE' },
  BP:       { tv: 'bp',                         bg: '#15803D', fg: '#FDE047', label: 'BP' },
  COP:      { tv: 'conocophillips',             bg: '#991B1B', fg: '#FFFFFF', label: 'COP' },
  SLB:      { tv: 'schlumberger',               bg: '#001489', fg: '#FFFFFF', label: 'SLB' },
  HAL:      { tv: 'halliburton',                bg: '#B91C1C', fg: '#FFFFFF', label: 'HAL' },
  OXY:      { tv: null,                         bg: '#1E40AF', fg: '#EF4444', label: 'OXY' },
  EQNR:     { tv: 'equinor',                    bg: '#EC4899', fg: '#FFFFFF', label: 'EQNR' },
  EC:       { tv: 'ecopetrol',                  bg: '#166534', fg: '#FACC15', label: 'EC' },
  VLO:      { tv: 'valero-energy',              bg: '#003865', fg: '#F59E0B', label: 'VLO' },
  MPC:      { tv: 'marathon-petroleum',         bg: '#1D4ED8', fg: '#FFFFFF', label: 'MPC' },
  PSX:      { tv: 'phillips-66',                bg: '#DC2626', fg: '#FFFFFF', label: 'PSX' },
  EOG:      { tv: null,                         bg: '#0F172A', fg: '#38BDF8', label: 'EOG' },
  CNQ:      { tv: 'canadian-natural-resources', bg: '#0369A1', fg: '#FFFFFF', label: 'CNQ' },
  SU:       { tv: 'suncor-energy',              bg: '#EA580C', fg: '#FFFFFF', label: 'SU' },
  ENB:      { tv: 'enbridge',                   bg: '#D97706', fg: '#0F172A', label: 'ENB' },
  BKR:      { tv: 'baker-hughes',               bg: '#065F46', fg: '#34D399', label: 'BKR' },
  // Argentina Operators
  PAE:      { tv: null, bg: '#0F766E', fg: '#FFFFFF', label: 'PAE' },
  PLUS:     { tv: null, bg: '#B45309', fg: '#FFFFFF', label: 'PLUS' },
  TECP:     { tv: null, bg: '#334155', fg: '#38BDF8', label: 'TECP' },
  CGC:      { tv: null, bg: '#7C2D12', fg: '#FDBA74', label: 'CGC' },
  CAPX:     { tv: null, bg: '#4338CA', fg: '#FFFFFF', label: 'CAPX' },
  HARB:     { tv: 'harbour-energy', bg: '#0369A1', fg: '#FFFFFF', label: 'HARB' },
  PETRONAS: { tv: null,             bg: '#0D9488', fg: '#FFFFFF', label: 'PTR' },
  // Minería, Litio & Metales Estratégicos
  ALB:      { tv: 'albemarle',                  bg: '#4C1D95', fg: '#C4B5FD', label: 'ALB' },
  SQM:      { tv: null,                         bg: '#0F766E', fg: '#FFFFFF', label: 'SQM' },
  LAC:      { tv: 'lithium-americas',           bg: '#3730A3', fg: '#A5B4FC', label: 'LAC' },
  SGML:     { tv: 'sigma-lithium',              bg: '#065F46', fg: '#6EE7B7', label: 'SGML' },
  LIT:      { tv: null,                         bg: '#5B21B6', fg: '#FDE047', label: 'LIT' },
  FCX:      { tv: 'freeport-mcmoran',           bg: '#9A3412', fg: '#FDBA74', label: 'FCX' },
  SCCO:     { tv: 'southern-copper',            bg: '#B45309', fg: '#FFFFFF', label: 'SCCO' },
  BHP:      { tv: 'bhp',                        bg: '#C2410C', fg: '#FFFFFF', label: 'BHP' },
  RIO:      { tv: 'rio-tinto',                  bg: '#991B1B', fg: '#FFFFFF', label: 'RIO' },
  VALE:     { tv: 'vale',                       bg: '#007E7A', fg: '#FACC15', label: 'VALE' },
  TECK:     { tv: 'teck-resources',             bg: '#1E3A8A', fg: '#93C5FD', label: 'TECK' },
  COPX:     { tv: null,                         bg: '#7C2D12', fg: '#FDBA74', label: 'COPX' },
  NEM:      { tv: 'newmont',                    bg: '#1E293B', fg: '#FACC15', label: 'NEM' },
  GOLD:     { tv: 'barrick-gold',               bg: '#0F172A', fg: '#F59E0B', label: 'GOLD' },
  PAAS:     { tv: 'pan-american-silver',        bg: '#334155', fg: '#E2E8F0', label: 'PAAS' },
  HL:       { tv: 'hecla-mining',               bg: '#475569', fg: '#F8FAFC', label: 'HL' },
  CDE:      { tv: 'coeur-mining',               bg: '#1F2937', fg: '#CBD5E1', label: 'CDE' },
  GLD:      { tv: null,                         bg: '#A16207', fg: '#FEF08A', label: 'GLD' },
  SLV:      { tv: 'ishares',                    bg: '#475569', fg: '#FFFFFF', label: 'SLV' },
};

export function getOperatorTicker(operatorName = '') {
  const n = String(operatorName || '').toLowerCase();
  if (n.includes('ypf')) return 'YPF';
  if (n.includes('vista')) return 'VIST';
  if (n.includes('pan american') || n.includes('pae')) return 'PAE';
  if (n.includes('shell')) return 'SHEL';
  if (n.includes('pluspetrol')) return 'PLUS';
  if (n.includes('chevron')) return 'CVX';
  if (n.includes('tecpetrol')) return 'TECP';
  if (n.includes('pampa')) return 'PAMP';
  if (n.includes('total')) return 'TTE';
  if (n.includes('exxon')) return 'XOM';
  if (n.includes('petronas')) return 'PETRONAS';
  if (n.includes('equinor')) return 'EQNR';
  if (n.includes('capex')) return 'CAPX';
  if (n.includes('cgc')) return 'CGC';
  if (n.includes('harbour') || n.includes('wintershall')) return 'HARB';
  return n.slice(0, 4).toUpperCase();
}

const SIZE_CLASSES = {
  sm: { box: 'h-6 w-6 rounded-md', text: 'text-[7.5px]' },
  md: { box: 'h-8 w-8 rounded-lg', text: 'text-[9px]' },
  lg: { box: 'h-11 w-11 rounded-xl', text: 'text-[11px]' },
};

export default function CompanyLogo({ ticker = '', name = '', size = 'md', className = '' }) {
  const [imgError, setImgError] = useState(false);
  const code = String(ticker || '').toUpperCase().trim();
  const brand = COMPANY_BRANDS[code] || {
    tv: null,
    bg: '#1F2937',
    fg: '#D4A14E',
    label: code.slice(0, 4) || '?',
  };
  const sz = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  if (code === 'YPF') {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden border border-[#003E78]/40 dark:border-white/15 bg-[#00529B] shadow-sm select-none ${sz.box} ${className}`}
        title={name || 'YPF'}
        aria-label={name || 'YPF'}
      >
        <svg viewBox="0 0 64 64" className="h-full w-full" role="img" aria-label="YPF">
          <rect width="64" height="64" fill="#00529B" />
          <text
            x="32"
            y="40"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Inter, system-ui, -apple-system, Arial, sans-serif"
            fontWeight="800"
            fontSize="22"
            letterSpacing="0.5"
          >
            YPF
          </text>
          <rect x="12" y="45" width="40" height="3.2" rx="1.6" fill="#60A5FA" opacity="0.95" />
        </svg>
      </span>
    );
  }

  if (code === 'VIST') {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden border border-emerald-500/35 bg-[#0B1220] shadow-sm select-none ${sz.box} ${className}`}
        title={name || 'Vista Energy'}
        aria-label={name || 'Vista Energy'}
      >
        <svg viewBox="0 0 64 64" className="h-full w-full" role="img" aria-label="Vista Energy">
          <rect width="64" height="64" fill="#0B1220" />
          <path d="M16 20L32 46L48 20H40L32 34L24 20H16Z" fill="#22C55E" />
          <circle cx="32" cy="18" r="3.5" fill="#4ADE80" />
        </svg>
      </span>
    );
  }

  if (code === 'PBR') {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden ring-1 ring-inset ring-black/5 dark:ring-white/10 select-none ${sz.box} ${className}`}
        title={name || 'Petrobras'}
        aria-label={name || 'Petrobras'}
      >
        <svg viewBox="0 0 64 64" className="h-full w-full" role="img" aria-label="Petrobras">
          <rect width="64" height="64" fill="#008542" />
          <rect x="0" y="48" width="64" height="16" fill="#FFD100" />
          <text
            x="32"
            y="36"
            textAnchor="middle"
            fill="#FFD100"
            fontFamily="Inter, system-ui, -apple-system, Arial, sans-serif"
            fontWeight="900"
            fontSize="26"
            letterSpacing="-0.5"
          >
            BR
          </text>
        </svg>
      </span>
    );
  }

  if (code === 'TGS') {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden ring-1 ring-inset ring-black/5 dark:ring-white/10 select-none ${sz.box} ${className}`}
        title={name || 'Transportadora de Gas del Sur'}
        aria-label={name || 'TGS'}
      >
        <svg viewBox="0 0 64 64" className="h-full w-full" role="img" aria-label="TGS">
          <rect width="64" height="64" fill="#0E7490" />
          <path d="M8 46 Q24 38 36 44 T56 40 L56 50 L8 50 Z" fill="#38BDF8" opacity="0.85" />
          <text
            x="32"
            y="34"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Inter, system-ui, -apple-system, Arial, sans-serif"
            fontWeight="800"
            fontSize="22"
            letterSpacing="-0.5"
          >
            tgs
          </text>
        </svg>
      </span>
    );
  }

  const logoUrl = brand.tv && !imgError
    ? `https://s3-symbol-logo.tradingview.com/${brand.tv}--big.svg`
    : null;

  if (logoUrl) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden ring-1 ring-inset ring-black/5 dark:ring-white/10 ${sz.box} ${className}`}
        title={name || code}
      >
        <img
          src={logoUrl}
          alt={name || code}
          onError={() => setImgError(true)}
          loading="lazy"
          className="h-full w-full object-cover"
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
