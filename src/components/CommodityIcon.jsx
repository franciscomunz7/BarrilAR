import { Droplet, Flame, Fuel } from 'lucide-react';

const SIZE_CLASSES = {
  sm: { box: 'h-6 w-6 rounded-md', icon: 'h-3.5 w-3.5' },
  md: { box: 'h-8 w-8 rounded-lg', icon: 'h-4 w-4' },
  lg: { box: 'h-11 w-11 rounded-xl', icon: 'h-5 w-5' },
};

function resolveCommodityKind(id = '', name = '', category = '') {
  const key = `${id} ${name}`.toLowerCase();
  const cat = String(category || '').toLowerCase();

  // Explicitly keep GLP with Refinados / Combustibles as requested
  if (key.includes('glp') || key.includes('propano') || key.includes('lpg')) {
    return 'refined';
  }
  if (
    key.includes('henry') ||
    key.includes('ttf') ||
    key.includes('jkm') ||
    key.includes('gnl') ||
    cat === 'gas'
  ) {
    return 'gas';
  }
  if (
    key.includes('rbob') ||
    key.includes('gasolina') ||
    key.includes('ulsd') ||
    key.includes('diésel') ||
    key.includes('diesel') ||
    key.includes('jet') ||
    key.includes('nafta') ||
    cat === 'refinados'
  ) {
    return 'refined';
  }
  return 'crude';
}

export default function CommodityIcon({
  id = '',
  name = '',
  category = '',
  size = 'sm',
  className = '',
}) {
  const sz = SIZE_CLASSES[size] || SIZE_CLASSES.sm;
  const kind = resolveCommodityKind(id, name, category);

  if (kind === 'gas') {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center border border-sky-400/30 bg-sky-400/15 text-sky-500 dark:text-sky-400 ${sz.box} ${className}`}
        aria-hidden="true"
      >
        <Flame className={sz.icon} />
      </span>
    );
  }

  if (kind === 'refined') {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center border border-emerald-500/30 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 ${sz.box} ${className}`}
        aria-hidden="true"
      >
        <Fuel className={sz.icon} />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center border border-amberOil/30 bg-amberOil/15 text-amberOil ${sz.box} ${className}`}
      aria-hidden="true"
    >
      <Droplet className={sz.icon} />
    </span>
  );
}
