import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';

function normalizeText(str) {
  return String(str ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const GROUP_ORDER = [
  'Secciones',
  'Mercados / Commodities',
  'Acciones',
  'Noticias',
  'Glosario',
];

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
  onSelectCommodity,
  onOpenGlossary,
  onOpenContact,
}) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const id = window.setTimeout(() => inputRef.current?.focus(), 20);
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const sectionsIndex = useMemo(
    () => [
      {
        title: 'Inicio',
        sub: 'Resumen general, carruseles, slider de noticias y termómetro',
        keywords: 'inicio home principal resumen brent wti henry hub noticias slider portada',
        action: () => onNavigate('home'),
      },
      {
        title: 'Termómetro del día',
        sub: 'Mayores subas y bajas diarias entre commodities, metales y acciones',
        keywords: 'termometro subas bajas ganadores perdedores variaciones dia inicio',
        action: () => onNavigate('home', 'termometro'),
      },
      {
        title: 'Empresas destacadas · Top 5',
        sub: 'Top 5 dinámico diario de acciones de energía y minería',
        keywords: 'top 5 empresas destacadas lideres acciones energia mineria inicio',
        action: () => onNavigate('home', 'top-5-destacadas'),
      },
      {
        title: 'Mercados & Energía',
        sub: 'Commodities, crudos, gas natural, refinados, metales y comparador',
        keywords: 'mercados energia commodities crudo petroleo gas gasoil nafta refinados metales mineria spread',
        action: () => onNavigate('markets'),
      },
      {
        title: 'Ranking Mundial de Petróleo',
        sub: '30 países: producción, consumo, balance exportador, reservas y R/P',
        keywords: 'ranking mundial petroleo paises produccion consumo balance reservas rp arabia rusia eeuu',
        action: () => onNavigate('markets', 'ranking-mundial'),
      },
      {
        title: 'Ranking Mundial de Litio',
        sub: 'Países reportados por USGS: producción, reservas, R/P y nota LCE',
        keywords: 'ranking mundial litio li lce salares triangulo chile australia argentina reservas produccion usgs',
        action: () => onNavigate('markets', 'ranking-lithium'),
      },
      {
        title: 'Ranking Mundial de Oro',
        sub: 'Países reportados por USGS: producción, reservas y ratio R/P',
        keywords: 'ranking mundial oro au onza reservas produccion china rusia australia usgs',
        action: () => onNavigate('markets', 'ranking-gold'),
      },
      {
        title: 'Ranking Mundial de Cobre',
        sub: 'Países reportados por USGS: producción, reservas y ratio R/P',
        keywords: 'ranking mundial cobre cu kt reservas produccion chile peru congo usgs',
        action: () => onNavigate('markets', 'ranking-copper'),
      },
      {
        title: 'Acciones & Comparador',
        sub: 'Directorio de empresas de energía, minería y litio + comparativa',
        keywords: 'acciones comparador bolsa tickers directorio ficha equity empresas etf',
        action: () => onNavigate('stocks'),
      },
      {
        title: 'Calculadoras',
        sub: 'Conversor de unidades, Crack Spread 3-2-1 y simuladores',
        keywords: 'calculadoras conversor unidades barril bbl crack spread simulador herramienta litio cobre',
        action: () => onNavigate('calculators'),
      },
      {
        title: 'Vaca Muerta · Panorama Energético Nacional',
        sub: 'Indicadores nacionales, mapa interactivo, producción shale y bloques',
        keywords: 'vaca muerta argentina panorama energetico nacional neuquen rio negro mendoza la pampa shale mapa cuenca',
        action: () => onNavigate('vaca-muerta'),
      },
      {
        title: 'Ranking de Operadoras (Vaca Muerta)',
        sub: 'Operadoras por Petróleo, Gas Natural y Energía / General',
        keywords: 'ranking operadoras ypf vista pan american tecpetrol total shell chevron vaca muerta',
        action: () => onNavigate('vaca-muerta', 'ranking-operadoras'),
      },
      {
        title: 'Noticias',
        sub: 'Actualidad energética, minería, macro y geopolítica',
        keywords: 'noticias actualidad prensa argentina internacional global macro geopolitica',
        action: () => onNavigate('noticias'),
      },
      {
        title: 'Glosario Técnico',
        sub: 'Enciclopedia técnica de petróleo, gas, minería y finanzas',
        keywords: 'glosario diccionario terminos definiciones api gor eur fracking lce',
        action: () => onOpenGlossary?.(),
      },
      {
        title: 'Contacto',
        sub: 'Formulario de contacto y sugerencias para BarrilAR',
        keywords: 'contacto email soporte consultas formulario mensaje',
        action: () => onOpenContact?.(),
      },
    ],
    [onNavigate, onOpenGlossary, onOpenContact]
  );

  const groupedResults = useMemo(() => {
    const q = normalizeText(query);
    if (!q) return [];

    const buckets = {
      Secciones: [],
      'Mercados / Commodities': [],
      Acciones: [],
      Noticias: [],
      Glosario: [],
    };

    sectionsIndex.forEach((sec) => {
      const hay = normalizeText(`${sec.title} ${sec.sub} ${sec.keywords}`);
      if (hay.includes(q)) {
        buckets.Secciones.push({
          title: sec.title,
          sub: sec.sub,
          badge: 'Sección',
          action: sec.action,
        });
      }
    });

    (markets?.benchmarks || []).forEach((b) => {
      const hay = normalizeText(`${b?.name} ${b?.symbol} ${b?.category} ${b?.description}`);
      if (hay.includes(q)) {
        buckets['Mercados / Commodities'].push({
          title: b.name,
          sub: `${b.category} · ${b.symbol}`,
          badge: b.category || 'Mercado',
          action: () => {
            if (onSelectCommodity) onSelectCommodity(b.id);
            else onNavigate('markets');
          },
        });
      }
    });

    (companies?.companies || []).forEach((c) => {
      const hay = normalizeText(`${c?.ticker} ${c?.name} ${c?.country} ${c?.sector} ${c?.group}`);
      if (hay.includes(q)) {
        buckets.Acciones.push({
          title: `${c.ticker} · ${c.name}`,
          sub: `${c.sector} · ${c.country}`,
          badge: c.group === 'Minería & Litio' ? 'Minería' : 'Acción',
          action: () => {
            onSelectCompany?.(c.ticker);
            onNavigate('stocks');
          },
        });
      }
    });

    (argentina?.operators || []).forEach((op) => {
      const hay = normalizeText(`${op?.name} ${op?.flagshipBlock} ${op?.focus} operadora`);
      if (hay.includes(q)) {
        buckets.Secciones.push({
          title: `${op.name} (Operadora)`,
          sub: `${op.focus} · ${op.flagshipBlock}`,
          badge: 'Operadora',
          action: () => onNavigate('vaca-muerta', 'ranking-operadoras'),
        });
      }
    });

    (globalData?.news || []).forEach((n) => {
      const hay = normalizeText(`${n?.title} ${n?.source} ${n?.topic} ${n?.sector}`);
      if (hay.includes(q)) {
        buckets.Noticias.push({
          title: n.title,
          sub: `${n.source || 'Fuente'} · ${n.topic || 'Noticia'}`,
          badge: n.sector || 'Noticia',
          action: () => {
            const origin = String(n?.origin || n?.region || '').toLowerCase();
            onNavigate(origin === 'argentina' ? 'noticias' : 'global');
          },
        });
      }
    });

    (glossary?.terms || []).forEach((t) => {
      const hay = normalizeText(`${t?.term} ${t?.acronym} ${t?.definition} ${t?.category}`);
      if (hay.includes(q)) {
        buckets.Glosario.push({
          title: t.term,
          sub: t.category,
          badge: 'Glosario',
          action: () => onOpenGlossary?.(),
        });
      }
    });

    return GROUP_ORDER.map((group) => ({
      group,
      items: buckets[group].slice(0, group === 'Secciones' ? 8 : 6),
    })).filter((g) => g.items.length > 0);
  }, [
    query,
    sectionsIndex,
    markets,
    companies,
    argentina,
    globalData,
    glossary,
    onNavigate,
    onSelectCompany,
    onSelectCommodity,
    onOpenGlossary,
  ]);

  if (!open) return null;

  const totalMatches = groupedResults.reduce((acc, g) => acc + g.items.length, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-14 sm:pt-16 px-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-4 py-3 border-b border-lightBorder dark:border-darkBorder">
          <Search className="h-4 w-4 text-amberOil shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar ranking, litio, YPF, vaca muerta, brent, noticias..."
            className="flex-1 bg-transparent text-sm focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-[11px] font-medium text-lightMuted dark:text-darkMuted hover:text-amberOil px-1"
            >
              Limpiar
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText"
            aria-label="Cerrar buscador"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-2 space-y-3">
          {!query.trim() ? (
            <div className="py-6 px-3 text-center space-y-3">
              <p className="text-xs text-lightMuted dark:text-darkMuted">
                Buscá cualquier sección, ranking, commodity, acción, noticia o término técnico.
              </p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {['ranking', 'litio', 'vaca muerta', 'YPF', 'brent', 'calculadoras'].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setQuery(chip)}
                    className="rounded-full border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-2.5 py-1 text-[11px] font-medium hover:border-amberOil hover:text-amberOil transition-colors"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          ) : totalMatches === 0 ? (
            <p className="text-xs text-lightMuted dark:text-darkMuted text-center py-8">
              Sin resultados para &ldquo;{query}&rdquo;. Probá con &ldquo;ranking&rdquo;, &ldquo;petróleo&rdquo;, &ldquo;litio&rdquo; o &ldquo;YPF&rdquo;.
            </p>
          ) : (
            groupedResults.map(({ group, items }) => (
              <div key={group} className="space-y-1">
                <div className="px-3 pt-1 text-[10px] font-semibold uppercase tracking-wider text-lightMuted dark:text-darkMuted">
                  {group} ({items.length})
                </div>
                {items.map((r, i) => (
                  <button
                    key={`${group}-${r.title}-${i}`}
                    type="button"
                    onClick={() => {
                      r.action();
                      setQuery('');
                      onClose();
                    }}
                    className="w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-left hover:bg-lightBg dark:hover:bg-darkBg transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amberOil/15 text-amberOil">
                          {r.badge}
                        </span>
                        <span className="text-xs font-semibold truncate">{r.title}</span>
                      </div>
                      <div className="text-[11px] text-lightMuted dark:text-darkMuted truncate mt-0.5">
                        {r.sub}
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-lightMuted dark:text-darkMuted shrink-0" />
                  </button>
                ))}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
