import { useMemo, useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Search, X } from 'lucide-react';

const CATEGORIES = [
  'Todas',
  'Reservorios y Perforación',
  'Producción y Crudo',
  'Mercados y Refinación',
  'Finanzas O&G',
];

export default function GlossaryDrawer({ open, onClose, glossary }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Todas');
  const [openTerm, setOpenTerm] = useState(null);

  const terms = glossary?.terms || [];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return terms.filter((t) => {
      const okCat = category === 'Todas' || t.category === category;
      const okQ =
        !q ||
        t.term.toLowerCase().includes(q) ||
        t.definition.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q);
      return okCat && okQ;
    });
  }, [terms, query, category]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl h-full bg-lightCard dark:bg-darkCard border-l border-lightBorder dark:border-darkBorder shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 sm:p-5 border-b border-lightBorder dark:border-darkBorder flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-amberOil" />
            <div>
              <h2 className="text-base font-bold">Glosario Técnico ({terms.length} términos)</h2>
              <p className="text-[11px] text-lightMuted dark:text-darkMuted">
                Ingeniería de reservorios, producción, refinación y finanzas O&G
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg inline-flex items-center justify-center border border-lightBorder dark:border-darkBorder hover:border-amberOil"
            aria-label="Cerrar glosario"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-4 border-b border-lightBorder dark:border-darkBorder space-y-3">
          <div className="relative">
            <Search className="h-4 w-4 text-lightMuted dark:text-darkMuted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar término (ej. API, Lifting, R/P, Crack Spread...)"
              className="w-full rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-amberOil"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium border transition-colors ${
                  category === cat
                    ? 'bg-amberOil text-darkBg border-amberOil'
                    : 'border-lightBorder dark:border-darkBorder text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {filtered.length === 0 ? (
            <p className="text-xs text-lightMuted dark:text-darkMuted text-center py-8">
              No se encontraron términos para "{query}".
            </p>
          ) : (
            filtered.map((item) => {
              const isOpen = openTerm === item.term;
              return (
                <div
                  key={item.term}
                  className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenTerm(isOpen ? null : item.term)}
                    className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-left bg-lightBg/50 dark:bg-darkBg/50 hover:bg-lightBg dark:hover:bg-darkBg transition-colors"
                  >
                    <div>
                      <div className="text-xs font-semibold">{item.term}</div>
                      <div className="text-[10px] text-amberOil">{item.category}</div>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 text-lightMuted dark:text-darkMuted shrink-0" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-lightMuted dark:text-darkMuted shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-3.5 py-3 text-xs leading-relaxed text-lightMuted dark:text-darkMuted bg-lightCard dark:bg-darkCard border-t border-lightBorder/60 dark:border-darkBorder/60">
                      {item.definition}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
