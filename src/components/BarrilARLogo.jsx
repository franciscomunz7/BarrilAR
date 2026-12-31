export default function BarrilARLogo({ compact = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="30"
          height="30"
          rx="8"
          className="fill-amberOil/15 stroke-amberOil/40"
          strokeWidth="1.2"
        />
        <path
          d="M16 6.5C16 6.5 9.5 14.2 9.5 18.8C9.5 22.39 12.41 25.3 16 25.3C19.59 25.3 22.5 22.39 22.5 18.8C22.5 14.2 16 6.5 16 6.5Z"
          fill="#D4A14E"
        />
        <path
          d="M12.2 19.6L14.8 17L17.1 19.1L20 15.6"
          stroke="#0B0D10"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {!compact && (
        <span className="text-lg font-bold tracking-tight text-lightText dark:text-darkText">
          Barril<span className="text-amberOil">AR</span>
        </span>
      )}
    </div>
  );
}
