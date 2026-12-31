import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { formatPercent } from '../utils/format';

export function ChangePill({ value, compact = false }) {
  const num = Number(value);
  const isUp = !Number.isNaN(num) && num > 0;
  const isDown = !Number.isNaN(num) && num < 0;

  const classes = isUp
    ? 'bg-up/15 text-up'
    : isDown
      ? 'bg-down/15 text-down'
      : 'bg-lightMuted/15 text-lightMuted dark:text-darkMuted';

  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full font-medium tabular-nums ${
        compact ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs'
      } ${classes}`}
    >
      {isUp ? (
        <ArrowUpRight className="h-3 w-3 shrink-0" />
      ) : isDown ? (
        <ArrowDownRight className="h-3 w-3 shrink-0" />
      ) : (
        <Minus className="h-3 w-3 shrink-0" />
      )}
      {formatPercent(num)}
    </span>
  );
}

export function DataStatusBadge({ isSample, lastUpdated }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium border ${
        isSample
          ? 'bg-amberOil/10 text-amberOil border-amberOil/30'
          : 'bg-up/10 text-up border-up/30'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${isSample ? 'bg-amberOil' : 'bg-up'}`}
        aria-hidden="true"
      />
      {isSample ? 'Datos de referencia' : `Datos reales · Actualizado: ${lastUpdated}`}
    </span>
  );
}

export function ViewToggle({ mode, onChange }) {
  return (
    <div className="inline-flex rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg p-0.5">
      <button
        type="button"
        onClick={() => onChange('cards')}
        className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
          mode === 'cards'
            ? 'bg-lightCard dark:bg-darkCard text-lightText dark:text-darkText shadow-sm'
            : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
        }`}
      >
        Tarjetas
      </button>
      <button
        type="button"
        onClick={() => onChange('table')}
        className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
          mode === 'table'
            ? 'bg-lightCard dark:bg-darkCard text-lightText dark:text-darkText shadow-sm'
            : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
        }`}
      >
        Tabla
      </button>
    </div>
  );
}
