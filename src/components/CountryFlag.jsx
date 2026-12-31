import { useState } from 'react';

export default function CountryFlag({ iso2 = '', country = '', className = '' }) {
  const [imgError, setImgError] = useState(false);
  const code = String(iso2 || '').toLowerCase().trim();

  if (code && !imgError) {
    return (
      <img
        src={`https://flagcdn.com/w40/${code}.png`}
        alt={country || code.toUpperCase()}
        onError={() => setImgError(true)}
        loading="lazy"
        className={`h-3.5 w-5 rounded-[2px] object-cover border border-white/10 shrink-0 ${className}`}
      />
    );
  }

  return (
    <span
      className={`inline-flex h-3.5 min-w-[20px] items-center justify-center rounded-[2px] bg-slate-500/25 px-1 text-[8px] font-bold uppercase text-lightMuted dark:text-darkMuted shrink-0 ${className}`}
      title={country}
    >
      {code ? code.toUpperCase() : '—'}
    </span>
  );
}
