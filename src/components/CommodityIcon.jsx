import { Coins, Droplet, Flame, Fuel, Gem, Hexagon, Layers, Sparkles, Zap } from 'lucide-react';

const SIZE_CLASSES = {
  sm: { box: 'h-6 w-6 rounded-md', icon: 'h-3.5 w-3.5' },
  md: { box: 'h-8 w-8 rounded-lg', icon: 'h-4 w-4' },
  lg: { box: 'h-11 w-11 rounded-xl', icon: 'h-5 w-5' },
};

function resolveCommodityKind(id = '', name = '', category = '') {
  const key = `${id} ${name}`.toLowerCase();
  const cat = String(category || '').toLowerCase();

  // Mining & Strategic Metals
  if (key.includes('lithium') || key.includes('litio') || key.includes('(etf lit)')) {
    return 'lithium';
  }
  if (key.includes('gold') || key.includes('oro') || key.includes('xau')) {
    return 'gold';
  }
  if (key.includes('silver') || key.includes('plata') || key.includes('xag')) {
    return 'silver';
  }
  if (key.includes('platinum') || key.includes('platino') || key.includes('xpt')) {
    return 'platinum';
  }
  if (key.includes('copper') || key.includes('cobre') || key.includes('hg')) {
    return 'copper';
  }
  if (key.includes('aluminum') || key.includes('aluminio') || key.includes('ali')) {
    return 'aluminum';
  }

  // Energy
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

const STYLE_MAP = {
  gold: {
    cls: 'border-yellow-500/40 bg-yellow-500/15 text-yellow-700 dark:text-yellow-400',
    Icon: Coins,
  },
  silver: {
    cls: 'border-slate-400/50 bg-slate-400/15 text-slate-700 dark:text-slate-300',
    Icon: Gem,
  },
  platinum: {
    cls: 'border-cyan-500/40 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300',
    Icon: Sparkles,
  },
  copper: {
    cls: 'border-orange-500/40 bg-orange-500/15 text-orange-700 dark:text-orange-400',
    Icon: Hexagon,
  },
  aluminum: {
    cls: 'border-indigo-400/40 bg-indigo-400/15 text-indigo-700 dark:text-indigo-300',
    Icon: Layers,
  },
  lithium: {
    cls: 'border-violet-500/40 bg-violet-500/15 text-violet-700 dark:text-violet-400',
    Icon: Zap,
  },
  gas: {
    cls: 'border-sky-400/35 bg-sky-400/15 text-sky-700 dark:text-sky-400',
    Icon: Flame,
  },
  refined: {
    cls: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
    Icon: Fuel,
  },
  crude: {
    cls: 'border-amberOil/35 bg-amberOil/15 text-amberOil',
    Icon: Droplet,
  },
};

export default function CommodityIcon({
  id = '',
  name = '',
  category = '',
  size = 'sm',
  className = '',
}) {
  const sz = SIZE_CLASSES[size] || SIZE_CLASSES.sm;
  const kind = resolveCommodityKind(id, name, category);
  const { cls, Icon } = STYLE_MAP[kind] || STYLE_MAP.crude;

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center border ${cls} ${sz.box} ${className}`}
      aria-hidden="true"
    >
      <Icon className={sz.icon} />
    </span>
  );
}
