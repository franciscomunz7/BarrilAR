import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { FORMACION_DATA } from '../data/formacion';
import { useLanguage } from '../i18n/LanguageContext';

function normalizeText(str) {
  return String(str ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function matchesQuery(haystack, normalizedQuery) {
  if (!normalizedQuery) return false;
  const normHay = normalizeText(haystack);
  if (normHay.includes(normalizedQuery)) return true;
  const compactQuery = normalizedQuery.replace(/\s+/g, '');
  if (compactQuery.length >= 3 && normHay.replace(/\s+/g, '').includes(compactQuery)) {
    return true;
  }
  return false;
}

const GROUP_ORDER = [
  'Secciones',
  'Mercados / Commodities',
  'Acciones',
  'Oportunidades & Formación',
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
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [jobsList, setJobsList] = useState([]);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open || jobsList.length > 0) return;
    let active = true;
    fetch('./data/jobs.json', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.jobs)) {
          setJobsList(data.jobs);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open, jobsList.length]);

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
        title: t.nav.home,
        sub: 'Resumen general, carruseles, slider de noticias y termómetro',
        keywords: 'inicio home principal resumo resumen brent wti henry hub noticias slider portada',
        action: () => onNavigate('home'),
      },
      {
        title: t.home.thermometer,
        sub: 'Mayores subas y bajas diarias entre commodities, metales y acciones',
        keywords: 'termometro thermometer subas bajas ganadores perdedores variaciones dia inicio',
        action: () => onNavigate('home', 'termometro'),
      },
      {
        title: t.home.top5Title,
        sub: 'Top 5 dinámico diario de acciones de energía y minería',
        keywords: 'top 5 empresas destacadas lideres acciones stocks acoes energia mineria',
        action: () => onNavigate('home', 'top-5-destacadas'),
      },
      {
        title: t.nav.markets,
        sub: 'Commodities, crudos, gas natural, refinados, metales y comparador',
        keywords: 'mercados markets energia energy commodities crudo petroleo oil gas gasoil nafta refinados metales mineria spread',
        action: () => onNavigate('markets'),
      },
      {
        title: t.rankings.oilTitle,
        sub: '30 países: producción, consumo, balance exportador, reservas y R/P',
        keywords: 'ranking mundial petroleo oil paises produccion consumo balance reservas rp arabia rusia eeuu',
        action: () => onNavigate('markets', 'ranking-mundial'),
      },
      {
        title: 'Ranking Mundial de Litio',
        sub: 'USGS: producción, reservas, R/P y nota LCE',
        keywords: 'ranking mundial litio lithium litio li lce salares triangulo chile australia argentina reservas produccion usgs',
        action: () => onNavigate('markets', 'ranking-lithium'),
      },
      {
        title: 'Ranking Mundial de Oro',
        sub: 'USGS: producción, reservas y ratio R/P',
        keywords: 'ranking mundial oro gold ouro au onza reservas produccion china rusia australia usgs',
        action: () => onNavigate('markets', 'ranking-gold'),
      },
      {
        title: 'Ranking Mundial de Cobre',
        sub: 'USGS: producción, reservas y ratio R/P',
        keywords: 'ranking mundial cobre copper cu kt reservas produccion chile peru congo usgs',
        action: () => onNavigate('markets', 'ranking-copper'),
      },
      {
        title: t.nav.stocks,
        sub: 'Directorio de empresas de energía, minería y litio + comparativa',
        keywords: 'acciones stocks acoes comparador comparator bolsa tickers directorio ficha equity empresas etf',
        action: () => onNavigate('stocks'),
      },
      {
        title: t.bonds.subTabBonds,
        sub: 'Obligaciones Negociables (ONs) y bonos corporativos de energía y minería',
        keywords: 'bonos ons obligaciones negociables renta fija ypf pampa vista tgs tgn genneia msu deuda corp data912 byma',
        action: () => onNavigate('bonos'),
      },
      {
        title: t.nav.calculators,
        sub: 'Conversor de unidades, De dinero a energía, Crack Spread 3-2-1 y simuladores',
        keywords: 'simuladores simulators calculadoras conversor unidades barril bbl crack spread simulador herramienta litio cobre dinero energia pozo surtidor',
        action: () => onNavigate('calculators'),
      },
      {
        title: 'De dinero a energía',
        sub: 'Convertí ARS, USD o EUR a barriles Brent, litros de nafta/gasoil, tanques y km',
        keywords: 'de dinero a energia ars usd eur barriles brent litros nafta gasoil tanques kilometros surtidor simulador calculadora',
        action: () => onNavigate('calculators'),
      },
      {
        title: 'Conversor Energético Completo',
        sub: 'Equivalencias rápidas entre barriles, litros, energía y volumen',
        keywords: 'conversor energetico completo barril bbl litro galon m3 tonelada boe mmbtu btu mwh calculadora',
        action: () => onNavigate('calculators'),
      },
      {
        title: 'Simulador “De Barril a Surtidor”',
        sub: 'Incidencia del precio internacional del crudo y tipo de cambio en un litro de combustible',
        keywords: 'simulador de barril a surtidor nafta gasoil combustible precio dolar tipo de cambio',
        action: () => onNavigate('calculators'),
      },
      {
        title: 'Calculadora de Crack Spread 3-2-1',
        sub: 'Margen bruto teórico de refinación (Crudo, Gasolina RBOB y Diésel ULSD)',
        keywords: 'crack spread 3-2-1 refineria margen bruto crudo gasolina rbob diesel ulsd calculadora',
        action: () => onNavigate('calculators'),
      },
      {
        title: 'Simulador Económico de Pozo / Producción',
        sub: 'Modelo a 5 años para evaluar rentabilidad Shale (Vaca Muerta) vs. Convencional',
        keywords: 'simulador economico de pozo produccion petrolera shale vaca muerta convencional capex breakeven',
        action: () => onNavigate('calculators'),
      },
      {
        title: 'Simulador de Valor de Extracción',
        sub: 'Estimación bruta ilustrativa para cobre, oro y litio LCE',
        keywords: 'simulador valor de extraccion mineria cobre oro litio lce tonelaje ley pureza',
        action: () => onNavigate('calculators'),
      },
      {
        title: t.vacaMuerta.title,
        sub: 'Indicadores nacionales, mapa interactivo, producción shale y bloques',
        keywords: 'vaca muerta vacamuerta argentina panorama energetico nacional neuquen rio negro mendoza la pampa shale mapa cuenca',
        action: () => onNavigate('vaca-muerta'),
      },
      {
        title: `${t.vacaMuerta.operatorsRanking} (Vaca Muerta)`,
        sub: 'Operadoras por Petróleo, Gas Natural y Energía / General',
        keywords: 'ranking operadoras operators ypf vista pan american tecpetrol total shell chevron vaca muerta vacamuerta',
        action: () => onNavigate('vaca-muerta', 'ranking-operadoras'),
      },
      {
        title: t.nav.noticias,
        sub: 'Actualidad energética, minería, macro y geopolítica',
        keywords: 'noticias news actualidad prensa argentina internacional global macro geopolitica',
        action: () => onNavigate('noticias'),
      },
      {
        title: t.nav.jobs,
        sub: 'Vacantes, portales oficiales, formación y licitaciones del sector',
        keywords: 'oportunidades trabajo vacantes carreras jobs empregos cv postular vaca muerta litio mineria adzuna portales oficiales ypf shell',
        action: () => onNavigate('jobs'),
      },
      {
        title: 'Formación y Educación',
        sub: 'Cursos, becas, tecnicaturas y carreras universitarias de energía y minería',
        keywords: 'formacion educacion cursos becas capacitacion universidad tecnicatura posgrado fundacion ypf iapg uba itba unco utn',
        action: () => onNavigate('jobs', 'formacion'),
      },
      {
        title: t.jobs.tendersTitle,
        sub: t.jobs.tendersSub,
        keywords: 'licitaciones proveedores compras enarsa ypf pampa compr.ar neuquen gyp licitacion proveedores compras tender',
        action: () => onNavigate('jobs', 'licitaciones-proveedores'),
      },
      {
        title: t.footer.glossary,
        sub: 'Enciclopedia técnica de petróleo, gas, minería y finanzas',
        keywords: 'glosario glossary glossario diccionario terminos definiciones api gor eur fracking lce',
        action: () => onOpenGlossary?.(),
      },
      {
        title: t.footer.contact,
        sub: 'Formulario de contacto y sugerencias para BarrilAR',
        keywords: 'contacto contact contato email soporte consultas formulario mensaje',
        action: () => onOpenContact?.(),
      },
    ],
    [t, onNavigate, onOpenGlossary, onOpenContact]
  );

  const groupLabels = {
    Secciones: t.search.groupSections,
    'Mercados / Commodities': t.search.groupMarkets,
    Acciones: t.search.groupStocks,
    'Oportunidades & Formación': t.nav.jobs,
    Noticias: t.search.groupNews,
    Glosario: t.search.groupGlossary,
  };

  const groupedResults = useMemo(() => {
    const q = normalizeText(query);
    if (!q) return [];

    const buckets = {
      Secciones: [],
      'Mercados / Commodities': [],
      Acciones: [],
      'Oportunidades & Formación': [],
      Noticias: [],
      Glosario: [],
    };

    sectionsIndex.forEach((sec) => {
      if (matchesQuery(`${sec.title} ${sec.sub} ${sec.keywords}`, q)) {
        buckets.Secciones.push({
          title: sec.title,
          sub: sec.sub,
          badge: t.search.groupSections,
          action: sec.action,
        });
      }
    });

    (markets?.benchmarks || []).forEach((b) => {
      if (matchesQuery(`${b?.name} ${b?.symbol} ${b?.category} ${b?.description}`, q)) {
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
      if (matchesQuery(`${c?.ticker} ${c?.name} ${c?.country} ${c?.sector} ${c?.group}`, q)) {
        buckets.Acciones.push({
          title: `${c.ticker} · ${c.name}`,
          sub: `${c.sector} · ${c.country}`,
          badge: c.group === 'Minería & Litio' ? t.common.mining : t.nav.stocks,
          action: () => {
            onSelectCompany?.(c.ticker);
            onNavigate('stocks');
          },
        });
      }
    });

    jobsList.forEach((job) => {
      if (matchesQuery(`${job?.title} ${job?.company} ${job?.location} ${job?.country} ${job?.sector} vacante`, q)) {
        buckets['Oportunidades & Formación'].push({
          title: job.title,
          sub: `${job.company} · ${job.location || job.country || 'Global'}`,
          badge: 'Vacante',
          action: () => onNavigate('jobs'),
        });
      }
    });

    FORMACION_DATA.forEach((edu) => {
      if (matchesQuery(`${edu.nombre} ${edu.institucion} ${edu.pais} ${edu.region} ${edu.tipo} ${edu.descripcion} educacion formacion curso beca`, q)) {
        buckets['Oportunidades & Formación'].push({
          title: `${edu.institucion} · ${edu.nombre}`,
          sub: `${edu.tipo} · ${edu.pais}`,
          badge: 'Formación',
          action: () => onNavigate('jobs', 'formacion'),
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
          sub: `${n.source || t.common.source} · ${n.topic || t.nav.noticias}`,
          badge: n.sector || t.nav.noticias,
          action: () => {
            const origin = String(n?.origin || n?.region || '').toLowerCase();
            onNavigate(origin === 'argentina' ? 'noticias' : 'global');
          },
        });
      }
    });

    (glossary?.terms || []).forEach((term) => {
      const hay = normalizeText(`${term?.term} ${term?.acronym} ${term?.definition} ${term?.category}`);
      if (hay.includes(q)) {
        buckets.Glosario.push({
          title: term.term,
          sub: term.category,
          badge: t.search.groupGlossary,
          action: () => onOpenGlossary?.(),
        });
      }
    });

    return GROUP_ORDER.map((group) => ({
      group,
      label: groupLabels[group] || group,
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
    t,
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
            placeholder={t.search.placeholder}
            className="flex-1 bg-transparent text-sm focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-[11px] font-medium text-lightMuted dark:text-darkMuted hover:text-amberOil px-1"
            >
              {t.common.clear}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText"
            aria-label={t.common.close}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-2 space-y-3">
          {!query.trim() ? (
            <div className="py-6 px-3 text-center space-y-3">
              <p className="text-xs text-lightMuted dark:text-darkMuted">
                {t.search.emptyHint}
              </p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {['ranking', 'litio', 'vaca muerta', 'YPF', 'brent', 'simuladores'].map((chip) => (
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
              {t.search.noResults} &ldquo;{query}&rdquo;.
            </p>
          ) : (
            groupedResults.map(({ group, label, items }) => (
              <div key={group} className="space-y-1">
                <div className="px-3 pt-1 text-[10px] font-semibold uppercase tracking-wider text-lightMuted dark:text-darkMuted">
                  {label} ({items.length})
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
