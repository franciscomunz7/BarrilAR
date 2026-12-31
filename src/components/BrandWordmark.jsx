/**
 * Wordmark oficial tipográfico de BarrilAR:
 * - Mantiene la fuente Inter y el tono ámbar/dorado de marca (#D4A14E / text-amberOil).
 * - Reemplaza el punto de la "i" por una mini gotita dorada en SVG.
 * - Encaja levemente la "R" contra la "A" (kerning negativo sutil) para un look integrado.
 */
export default function BrandWordmark({ size = 'md', className = '' }) {
  const isCompact = size === 'xs' || size === 'sm';
  const textCls =
    size === 'xs'
      ? 'text-[11px] font-bold tracking-tight leading-none'
      : size === 'sm'
        ? 'text-sm font-bold tracking-tight leading-none'
        : 'text-lg font-bold tracking-tight leading-none';

  const dropCls =
    size === 'xs'
      ? 'h-[4px] w-[3px] -top-[1px]'
      : size === 'sm'
        ? 'h-[4.8px] w-[3.8px] -top-[1.5px]'
        : 'h-[6px] w-[4.8px] -top-[2px]';

  return (
    <span
      className={`inline-flex items-baseline select-none whitespace-nowrap ${textCls} ${className}`}
      aria-label="BarrilAR"
    >
      <span className="text-lightText dark:text-darkText">
        Barr
        <span className="relative inline-block">
          {/* Dotless i (\u0131) so the mini golden droplet cleanly replaces the dot */}
          {'\u0131'}
          <svg
            viewBox="0 0 10 13"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className={`absolute left-1/2 -translate-x-1/2 pointer-events-none ${dropCls}`}
          >
            <path
              d="M5 0.6C5 0.6 1 5.4 1 8.3C1 10.55 2.79 12.3 5 12.3C7.21 12.3 9 10.55 9 8.3C9 5.4 5 0.6 5 0.6Z"
              className="fill-amberOil"
            />
          </svg>
        </span>
        l
      </span>
      <span
        className={`inline-flex items-baseline text-amberOil ${isCompact ? 'ml-[0.5px]' : 'ml-[0.5px]'}`}
      >
        <span>A</span>
        <span className="-ml-[0.07em]">R</span>
      </span>
    </span>
  );
}
