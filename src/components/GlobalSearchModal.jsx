import { useMemo, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';

export default function GlobalSearchModal({
  open,
  onClose,
  markets,
  companies,
  argentina,
  globalData,
  glossary,
  onNavigate,
  onSelectCompany,
  onOpenGlossary,
}) {
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const list = [];

    (markets?.benchmarks || []).forEach((b) => {
      if (b.name.toLowerCase().includes(q) || b.symbol.toLowerCase().includes(q)) {
        list.push({
          type: 'Commodity',
          title: b.name,
          sub: `${b.category} · ${b.symbol}`,
          action: () => onNavigate('markets'),
        });
      }
    });

    (companies?.companies || []).forEach((c) => {
      if (
        c.ticker.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q)
      ) {
        list.push({
          type: 'Acción',
          title: `${c.ticker} · ${c.name}`,
          sub: `${c.sector} · ${c.country}`,
          action: () => {
            onSelectCompany(c.ticker);
            onNavigate('stocks');
          },
        });
      }
    });

    (argentina?.operators || []).forEach((op) => {
      if (op.name.toLowerCase().includes(q) || (op.flagshipBlock || '').toLowerCase().includes(q)) {
        list.push({
          type: 'Operadora',
          title: op.name,
          sub: `${op.focus} · ${op.oilKbblD} kbbl/d`,
          action: () => onNavigate('argentina'),
        });
      }
    });

    (argentina?.keyBlocks || []).forEach((b) => {
      if (b.name.toLowerCase().includes(q) || b.operator.toLowerCase().includes(q)) {
        list.push({
          type: 'Bloque VM',
          title: b.name,
          sub: `${b.operator} · ${b.type} · ${b.output}`,
          action: () => onNavigate('argentina'),
        });
      }
    });

    (globalData?.news || []).forEach((n) => {
      if (n.title.toLowerCase().includes(q) || (n.source || '').toLowerCase().includes(q)) {
        list.push({
          type: 'Noticia',
          title: n.title,
          sub: `${n.source} · ${n.topic}`,
          action: () => onNavigate('global'),
        });
      }
    });

    (glossary?.terms || []).forEach((t) => {
      if (t.term.toLowerCase().includes(q) || t.definition.toLowerCase().includes(q)) {
        list.push({
          type: 'Glosario',
          title: t.term,
          sub: t.category,
          action: () => onOpenGlossary(),
        });
      }
    });

    return list.slice(0, 14);
  }, [query, markets, companies, argentina, globalData, glossary, onNavigate, onSelectCompany, onOpenGlossary]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-4 py-3 border-b border-lightBorder dark:border-darkBorder">
          <Search className="h-4 w-4 text-amberOil shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar Brent, YPF, Loma Campana, API, noticias..."
            className="flex-1 bg-transparent text-sm focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText"
            aria-label="Cerrar buscador"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {!query.trim() ? (
            <p className="text-xs text-lightMuted dark:text-darkMuted text-center py-6">
              Escribí una palabra clave para saltar a cualquier commodity, empresa, bloque o término.
            </p>
          ) : results.length === 0 ? (
            <p className="text-xs text-lightMuted dark:text-darkMuted text-center py-6">
              Sin resultados para "{query}".
            </p>
          ) : (
            results.map((r, i) => (
              <button
                key={`${r.type}-${r.title}-${i}`}
                type="button"
                onClick={() => {
                  r.action();
                  onClose();
                }}
                className="w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-lightBg dark:hover:bg-darkBg transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amberOil/15 text-amberOil">
                      {r.type}
                    </span>
                    <span className="text-xs font-semibold truncate">{r.title}</span>
                  </div>
                  <div className="text-[11px] text-lightMuted dark:text-darkMuted truncate mt-0.5">
                    {r.sub}
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-lightMuted dark:text-darkMuted shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
