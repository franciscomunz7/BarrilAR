const DROPS = [
  { left: '6%', width: 22, height: 52, duration: '9.5s', delay: '-1.2s' },
  { left: '15%', width: 16, height: 42, duration: '12.5s', delay: '-6.4s' },
  { left: '25%', width: 18, height: 46, duration: '8.2s', delay: '-3.8s' },
  { left: '75%', width: 18, height: 46, duration: '11.4s', delay: '-5.1s' },
  { left: '85%', width: 24, height: 56, duration: '13.5s', delay: '-8.7s' },
  { left: '93%', width: 15, height: 40, duration: '7.8s', delay: '-2.3s' },
];

export default function LiquidGoldCanvas({ isDark = true }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden z-0 ${
        isDark
          ? 'bg-[#060709] bg-[radial-gradient(ellipse_at_center,rgba(217,155,38,0.08)_0%,transparent_65%)]'
          : 'bg-gradient-to-b from-lightCard via-lightCard/95 to-lightBg/80'
      }`}
    >
      {/* Subtle top oil pool rim */}
      <div
        className={`absolute inset-x-0 top-0 h-1.5 ${
          isDark
            ? 'bg-gradient-to-b from-black via-[#120e07] to-transparent'
            : 'bg-gradient-to-b from-amberOil/20 to-transparent'
        }`}
      />

      {DROPS.map((drop, idx) => (
        <svg
          key={idx}
          width={drop.width}
          height={drop.height}
          viewBox="0 0 36 84"
          fill="none"
          style={{
            left: drop.left,
            '--drop-duration': drop.duration,
            '--drop-delay': drop.delay,
          }}
          className="hero-oil-drop absolute -top-3"
        >
          <defs>
            <linearGradient id={`oil-body-${idx}`} x1="18" y1="0" x2="18" y2="84" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={isDark ? '#0b0d11' : '#1f242d'} />
              <stop offset="62%" stopColor={isDark ? '#050608' : '#12151b'} />
              <stop offset="100%" stopColor={isDark ? '#000000' : '#080a0d'} />
            </linearGradient>
            <linearGradient id={`oil-rim-${idx}`} x1="6" y1="20" x2="30" y2="82" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="rgba(217, 155, 38, 0.15)" />
              <stop offset="65%" stopColor="rgba(217, 155, 38, 0.45)" />
              <stop offset="100%" stopColor="rgba(255, 200, 90, 0.55)" />
            </linearGradient>
          </defs>

          {/* Heavy crude oil teardrop */}
          <path
            d="M18 0 C18 14, 15 24, 9 38 C3 52, 3 68, 10 77 C14 82, 22 82, 26 77 C33 68, 33 52, 27 38 C21 24, 18 14, 18 0 Z"
            fill={`url(#oil-body-${idx})`}
            stroke={`url(#oil-rim-${idx})`}
            strokeWidth="1.25"
          />

          {/* Specular curved highlight */}
          <path
            d="M12.5 44 C10 53, 10.5 63, 13.5 70"
            stroke="rgba(255, 220, 145, 0.45)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      ))}
    </div>
  );
}
