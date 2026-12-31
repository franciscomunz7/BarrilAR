import { useState } from 'react';

const COMPANY_BRANDS = {
  YPF:      { domain: 'ypf.com',             bg: '#0056A6', fg: '#FFFFFF', label: 'YPF' },
  VIST:     { domain: 'vistaenergy.com',     bg: '#0F172A', fg: '#22C55E', label: 'VIST' },
  PBR:      { domain: 'petrobras.com.br',    bg: '#008542', fg: '#FFD100', label: 'PBR' },
  PAMP:     { domain: 'pampa.com',           bg: '#1E3A8A', fg: '#FDE047', label: 'PAMP' },
  TGS:      { domain: 'tgs.com.ar',          bg: '#0E7490', fg: '#FFFFFF', label: 'TGS' },
  XOM:      { domain: 'exxonmobil.com',      bg: '#DC2626', fg: '#FFFFFF', label: 'XOM' },
  CVX:      { domain: 'chevron.com',         bg: '#1D4ED8', fg: '#F87171', label: 'CVX' },
  SHEL:     { domain: 'shell.com',           bg: '#FACC15', fg: '#B91C1C', label: 'SHEL' },
  TTE:      { domain: 'totalenergies.com',   bg: '#EF4444', fg: '#FFFFFF', label: 'TTE' },
  BP:       { domain: 'bp.com',              bg: '#15803D', fg: '#FDE047', label: 'BP' },
  COP:      { domain: 'conocophillips.com',  bg: '#991B1B', fg: '#FFFFFF', label: 'COP' },
  SLB:      { domain: 'slb.com',             bg: '#001489', fg: '#FFFFFF', label: 'SLB' },
  HAL:      { domain: 'halliburton.com',     bg: '#B91C1C', fg: '#FFFFFF', label: 'HAL' },
  OXY:      { domain: 'oxy.com',             bg: '#1E40AF', fg: '#EF4444', label: 'OXY' },
  EQNR:     { domain: 'equinor.com',         bg: '#EC4899', fg: '#FFFFFF', label: 'EQNR' },
  EC:       { domain: 'ecopetrol.com.co',    bg: '#166534', fg: '#FACC15', label: 'EC' },
  VLO:      { domain: 'valero.com',          bg: '#003865', fg: '#F59E0B', label: 'VLO' },
  MPC:      { domain: 'marathonpetroleum.com', bg: '#1D4ED8', fg: '#FFFFFF', label: 'MPC' },
  PSX:      { domain: 'phillips66.com',      bg: '#DC2626', fg: '#FFFFFF', label: 'PSX' },
  EOG:      { domain: 'eogresources.com',    bg: '#0F172A', fg: '#38BDF8', label: 'EOG' },
  CNQ:      { domain: 'cnrl.com',            bg: '#0369A1', fg: '#FFFFFF', label: 'CNQ' },
  SU:       { domain: 'suncor.com',          bg: '#EA580C', fg: '#FFFFFF', label: 'SU' },
  ENB:      { domain: 'enbridge.com',        bg: '#D97706', fg: '#0F172A', label: 'ENB' },
  BKR:      { domain: 'bakerhughes.com',     bg: '#065F46', fg: '#34D399', label: 'BKR' },
  // Argentina Operators
  PAE:      { domain: 'pan-energy.com',      bg: '#0F766E', fg: '#FFFFFF', label: 'PAE' },
  PLUS:     { domain: 'pluspetrol.net',      bg: '#B45309', fg: '#FFFFFF', label: 'PLUS' },
  TECP:     { domain: 'tecpetrol.com',       bg: '#334155', fg: '#38BDF8', label: 'TECP' },
  CGC:      { domain: 'cgc.energy',          bg: '#7C2D12', fg: '#FDBA74', label: 'CGC' },
  CAPX:     { domain: 'capex.com.ar',        bg: '#4338CA', fg: '#FFFFFF', label: 'CAPX' },
  HARB:     { domain: 'harbourenergy.com',   bg: '#0369A1', fg: '#FFFFFF', label: 'HARB' },
  PETRONAS: { domain: 'petronas.com',        bg: '#0D9488', fg: '#FFFFFF', label: 'PTR' },
  // Minería, Litio & Metales Estratégicos
  ALB:      { domain: 'albemarle.com',       bg: '#4C1D95', fg: '#C4B5FD', label: 'ALB' },
  SQM:      { domain: 'sqm.com',             bg: '#0F766E', fg: '#FFFFFF', label: 'SQM' },
  LAC:      { domain: 'lithiumamericas.com', bg: '#3730A3', fg: '#A5B4FC', label: 'LAC' },
  SGML:     { domain: 'sigmalithiumresources.com', bg: '#065F46', fg: '#6EE7B7', label: 'SGML' },
  LIT:      { domain: 'globalxetfs.com',     bg: '#5B21B6', fg: '#FDE047', label: 'LIT' },
  FCX:      { domain: 'fcx.com',             bg: '#9A3412', fg: '#FDBA74', label: 'FCX' },
  SCCO:     { domain: 'southerncoppercorp.com', bg: '#B45309', fg: '#FFFFFF', label: 'SCCO' },
  BHP:      { domain: 'bhp.com',             bg: '#C2410C', fg: '#FFFFFF', label: 'BHP' },
  RIO:      { domain: 'riotinto.com',        bg: '#991B1B', fg: '#FFFFFF', label: 'RIO' },
  VALE:     { domain: 'vale.com',            bg: '#007E7A', fg: '#FACC15', label: 'VALE' },
  TECK:     { domain: 'teck.com',            bg: '#1E3A8A', fg: '#93C5FD', label: 'TECK' },
  COPX:     { domain: 'globalxetfs.com',     bg: '#7C2D12', fg: '#FDBA74', label: 'COPX' },
  NEM:      { domain: 'newmont.com',         bg: '#1E293B', fg: '#FACC15', label: 'NEM' },
  GOLD:     { domain: 'barrick.com',         bg: '#0F172A', fg: '#F59E0B', label: 'GOLD' },
  PAAS:     { domain: 'panamericansilver.com', bg: '#334155', fg: '#E2E8F0', label: 'PAAS' },
  HL:       { domain: 'hecla.com',           bg: '#475569', fg: '#F8FAFC', label: 'HL' },
  CDE:      { domain: 'coeur.com',           bg: '#1F2937', fg: '#CBD5E1', label: 'CDE' },
  GLD:      { domain: 'spdrgoldshares.com',  bg: '#A16207', fg: '#FEF08A', label: 'GLD' },
  SLV:      { domain: 'ishares.com',         bg: '#475569', fg: '#FFFFFF', label: 'SLV' },
};

const FORCE_SVG_BADGE = new Set([
  'YPF', 'VIST', 'TGS', 'COP', 'BP', 'EC', 'VLO', 'MPC', 'PSX', 'EOG', 'CNQ', 'SU', 'ENB', 'BKR',
  'PLUS', 'TECP', 'CAPX', 'CGC', 'HARB', 'PAE',
  'ALB', 'SQM', 'LAC', 'SGML', 'LIT', 'FCX', 'SCCO', 'BHP', 'RIO', 'VALE', 'TECK', 'COPX',
  'NEM', 'GOLD', 'PAAS', 'HL', 'CDE', 'GLD', 'SLV',
]);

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
    domain: null,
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

  const useSvgDirectly = FORCE_SVG_BADGE.has(code);
  const logoUrl =
    !useSvgDirectly && brand.domain
      ? `https://www.google.com/s2/favicons?domain=${brand.domain}&sz=128`
      : null;

  if (logoUrl && !imgError) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden border border-lightBorder/70 dark:border-darkBorder bg-white dark:bg-slate-200/95 ${sz.box} ${className}`}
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
