import BrandWordmark from './BrandWordmark';

const SIZES = {
  xs: 'h-4 w-4',
  sm: 'h-5 w-5',
  md: 'h-8 w-8',
  lg: 'h-10 w-10',
};

export default function BarrilARLogo({ compact = false, size = 'md' }) {
  const dim = SIZES[size] || SIZES.md;
  return (
    <div className="group inline-flex items-center gap-0 overflow-visible select-none">
      <span className="relative inline-flex items-center justify-center shrink-0 overflow-visible -mr-1.5">
        <img
          src="/logo-barrilar.png"
          alt="BarrilAR"
          className={`${dim} object-contain shrink-0 rotate-[26deg] group-hover:rotate-[30deg] origin-bottom-right transition-transform duration-300`}
          draggable={false}
        />
        {!compact && (
          <svg
            aria-hidden="true"
            viewBox="0 0 10 14"
            fill="none"
            className="logo-drop-nudge pointer-events-none absolute -top-0.5 -right-0.5 w-[5px] h-[7px] text-amberOil"
          >
            <path
              d="M5 0.5 C5 0.5, 9 6.2, 9 9.2 C9 11.6, 7.2 13.5, 5 13.5 C2.8 13.5, 1 11.6, 1 9.2 C1 6.2, 5 0.5, 5 0.5 Z"
              fill="currentColor"
            />
          </svg>
        )}
      </span>
      {!compact && <BrandWordmark size="md" />}
    </div>
  );
}
