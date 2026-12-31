const SIZES = {
  xs: 'h-4 w-4',
  sm: 'h-5 w-5',
  md: 'h-8 w-8',
  lg: 'h-10 w-10',
};

export default function BarrilARLogo({ compact = false, size = 'md' }) {
  const dim = SIZES[size] || SIZES.md;
  return (
    <div className="inline-flex items-center gap-2 select-none">
      <img
        src="/logo-barrilar.png"
        alt="BarrilAR"
        className={`${dim} object-contain shrink-0`}
        draggable={false}
      />
      {!compact && (
        <span className="text-lg font-bold tracking-tight text-lightText dark:text-darkText">
          Barril<span className="text-amberOil">AR</span>
        </span>
      )}
    </div>
  );
}
