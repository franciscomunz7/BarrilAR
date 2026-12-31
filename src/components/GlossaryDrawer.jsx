import { useEffect, useMemo, useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Search, X } from 'lucide-react';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const PAGE_SIZE = 36;

function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export default function GlossaryDrawer({ open, onClose, glossary }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Todas');
  const [letter, setLetter] = useState('Todas');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [openTermId, setOpenTermId] = useState(null);

  const terms = Array.isArray(glossary?.terms) ? glossary.terms : [];

  const categories = useMemo(() => {
    const set = new Set(terms.map((t) => t?.category).filter(Boolean));
    return ['Todas', ...Array.from(set)];
  }, [terms]);

  const filtered = useMemo(() => {
    const q = normalizeText(query);
    return terms
      .filter((t) => {
        if (!t || typeof t !== 'object') return false;
        const okCat = category === 'Todas' || t.category === category;
        const firstChar = normalizeText(t.term).charAt(0).toUpperCase();
        const okLetter = letter === 'Todas' || firstChar === letter;
        if (!okCat || !okLetter) return false;
        if (!q) return true;
        return (
          normalizeText(t.term).includes(q) ||
          normalizeText(t.acronym).includes(q) ||
          normalizeText(t.definition).includes(q) ||
          normalizeText(t.context).includes(q)
        );
      })
      .sort((a, b) => normalizeText(a.term).localeCompare(normalizeText(b.term)));
  }, [terms, query, category, letter]);

  const visibleTerms = filtered.slice(0, visibleCount);
  const hasMore = filtered.length > visibleCount;

  const resetFilters = () => {
    setQuery('');
    setCategory('Todas');
    setLetter('Todas');
    setVisibleCount(PAGE_SIZE);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] rounded-2xl bg-lightCard dark:bg-darkCard border border-lightBorder dark:border-darkBorder shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-lightBorder dark:border-darkBorder flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-amberOil shrink-0" />
            <div>
              <h2 className="text-base font-bold">Glosario Técnico ({terms.length} términos)</h2>
              <p className="text-[11px] text-lightMuted dark:text-darkMuted">
                Mostrando {filtered.length} de {terms.length} términos · Búsqueda sin tildes
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg inline-flex items-center justify-center border border-lightBorder dark:border-darkBorder hover:border-amberOil transition-colors"
            aria-label="Cerrar glosario"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search + Categories + A-Z */}
        <div className="p-4 border-b border-lightBorder dark:border-darkBorder space-y-3">
          <div className="relative">
            <Search className="h-4 w-4 text-lightMuted dark:text-darkMuted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="Buscar término, sigla, definición o contexto (ej. EUR, API, VMOS, Medanito...)"
              className="w-full rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg pl-9 pr-8 py-2 text-xs focus:outline-none focus:border-amberOil"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setVisibleCount(PAGE_SIZE);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-lightMuted dark:text-darkMuted hover:text-amberOil"
                aria-label="Limpiar búsqueda"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Categories */}
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setVisibleCount(PAGE_SIZE);
                }}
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

          {/* A-Z compact bar */}
          <div className="flex flex-wrap items-center gap-1 pt-1">
            <button
              type="button"
              onClick={() => {
                setLetter('Todas');
                setVisibleCount(PAGE_SIZE);
              }}
              className={`rounded px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                letter === 'Todas'
                  ? 'bg-amberOil/20 text-amberOil'
                  : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
              }`}
            >
              Todas
            </button>
            {ALPHABET.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => {
                  setLetter(ch);
                  setVisibleCount(PAGE_SIZE);
                }}
                className={`w-5 h-5 rounded text-[10px] font-semibold transition-colors ${
                  letter === ch
                    ? 'bg-amberOil text-darkBg'
                    : 'text-lightMuted dark:text-darkMuted hover:bg-lightBg dark:hover:bg-darkBg'
                }`}
              >
                {ch}
              </button>
            ))}
          </div>
        </div>

        {/* Terms list */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {visibleTerms.length === 0 ? (
            <div className="text-center py-10 space-y-3">
              <p className="text-xs text-lightMuted dark:text-darkMuted">
                No se encontraron términos que coincidan con tu búsqueda.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-lg bg-amberOil hover:bg-amberOil-hover px-4 py-1.5 text-xs font-semibold text-darkBg transition-colors"
              >
                Limpiar búsqueda
              </button>
            </div>
          ) : (
            <>
              {visibleTerms.map((item) => {
                const key = item.id || item.term;
                const isOpen = openTermId === key;
                return (
                  <div
                    key={key}
                    className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenTermId(isOpen ? null : key)}
                      className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-left bg-lightBg/50 dark:bg-darkBg/50 hover:bg-lightBg dark:hover:bg-darkBg transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold">{item.term}</span>
                          {item.acronym && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amberOil/15 text-amberOil">
                              {item.acronym}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-lightMuted dark:text-darkMuted mt-0.5">
                          {item.category}
                        </div>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 text-lightMuted dark:text-darkMuted shrink-0" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-lightMuted dark:text-darkMuted shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="px-3.5 py-3 text-xs leading-relaxed bg-lightCard dark:bg-darkCard border-t border-lightBorder/60 dark:border-darkBorder/60 space-y-2">
                        <p className="text-lightText/90 dark:text-darkText/90">{item.definition}</p>
                        {item.context && (
                          <div className="rounded-lg bg-lightBg/60 dark:bg-darkBg/60 border border-lightBorder/60 dark:border-darkBorder/60 px-2.5 py-2 text-[11px]">
                            <span className="font-semibold text-amberOil">Contexto / ejemplo: </span>
                            <span className="text-lightMuted dark:text-darkMuted">{item.context}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {hasMore && (
                <div className="pt-3 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="rounded-lg border border-lightBorder dark:border-darkBorder px-4 py-2 text-xs font-medium hover:border-amberOil hover:text-amberOil transition-colors"
                  >
                    Cargar más ({filtered.length - visibleCount} restantes)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
