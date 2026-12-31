import { HelpCircle } from 'lucide-react';
import { useState } from 'react';

export default function InfoTip({ text }) {
  const [open, setOpen] = useState(false);

  return (
    <span className="relative inline-flex items-center ml-1 align-middle">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        aria-label="Explicación"
        className="text-lightMuted/70 dark:text-darkMuted/70 hover:text-amberOil transition-colors focus:outline-none"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>
      {open && (
        <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 w-56 rounded-lg border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard px-2.5 py-2 text-[11px] font-normal leading-snug text-lightText dark:text-darkText shadow-xl pointer-events-none">
          {text}
        </span>
      )}
    </span>
  );
}
