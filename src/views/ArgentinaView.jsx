import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, ArrowUpDown, BarChart3, Building2, ChevronDown, ChevronUp, ExternalLink, Factory, Info, Layers, Map, Route, X } from 'lucide-react';
import { ChangePill, ViewToggle } from '../components/UI';
import { formatInteger, formatNumber } from '../utils/format';
import { getChartColors, getTooltipProps } from '../utils/chartTheme';
import CompanyLogo, { getOperatorTicker } from '../components/CompanyLogo';
import VacaMuertaMap from '../components/VacaMuertaMap';
import { useLanguage } from '../i18n/LanguageContext';

const KPI_DETAILS = {
  oil: {
    title: 'Producción Nacional de Petróleo',
    unit: 'kbbl/d (miles de barriles diarios)',
    what: 'Mide el volumen promedio diario de petróleo crudo extraído en todas las cuencas productivas de Argentina (convencional y no convencional).',
    why: 'Es el principal indicador del crecimiento energético local. El salto del shale oil en Vaca Muerta permitió revertir el declino histórico de las cuencas maduras y habilitar exportaciones crecientes.',
    source: 'Secretaría de Energía de la Nación / IAPG',
  },
  gas: {
    title: 'Producción Nacional de Gas Natural',
    unit: 'MMm³/d (millones de metros cúbicos diarios)',
    what: 'Refleja la producción diaria total de gas natural (shale, tight y convencional) disponible para consumo residencial, industrial, generación eléctrica y exportación.',
    why: 'Resulta crítico para reemplazar importaciones costosas de GNL y gasoil durante el invierno, bajar costos eléctricos y sostener acuerdos de exportación regional a Chile y Brasil.',
    source: 'Secretaría de Energía de la Nación / ENARGAS / IAPG',
  },
  shale: {
    title: 'Participación No Convencional (Shale)',
    unit: '% sobre la producción total',
    what: 'Indica qué porcentaje de la producción total de hidrocarburos proviene de reservorios no convencionales (principalmente la formación Vaca Muerta).',
    why: 'Muestra la transformación estructural de la matriz argentina: a mayor participación shale, mayor escalabilidad de pozos horizontales y potencial exportador de largo plazo.',
    source: 'Secretaría de Energía de la Nación (Cap. IV)',
  },
  exports: {
    title: 'Exportaciones de Petróleo Crudo',
    unit: 'kbbl/d (miles de barriles diarios)',
    what: 'Volumen diario promedio de crudo argentino despachado al exterior por vía marítima (Puerto Rosales / Atlántico) y por ducto hacia Chile (OTASA).',
    why: 'Genera ingreso directo de divisas a precio internacional (referencia Brent menos diferencial de calidad y flete), consolidando al sector energético como motor exportador.',
    source: 'Secretaría de Energía de la Nación / INDEC',
  },
  balance: {
    title: 'Balanza Comercial Energética Estimada',
    unit: 'US$ millones (referencia anual)',
    what: 'Diferencia neta entre el valor de las exportaciones de energía (crudo, gas, combustibles) y las importaciones energéticas (GNL, combustibles, electricidad).',
    why: 'Es una de las variables macroeconómicas más observadas del país: el paso de déficit crónico a superávit alivia la restricción externa y fortalece las reservas.',
    source: 'INDEC (ICA) / Secretaría de Energía de la Nación',
  },
  wells: {
    title: 'Pozos Activos en Producción',
    unit: 'Cantidad de pozos',
    what: 'Número de pozos de petróleo y gas que se encuentran actualmente en extracción efectiva (excluye pozos inactivos, abandonados o en espera de terminación).',
    why: 'Combinado con la producción total, permite estimar la productividad media por pozo y comparar el rendimiento entre operadoras shale y cuencas convencionales.',
    source: 'Secretaría de Energía de la Nación / IAPG',
  },
  frac: {
    title: 'Etapas de Fractura Mensuales',
    unit: 'Etapas / mes',
    what: 'Cantidad total de operaciones de estimulación hidráulica (fracking) realizadas en un mes sobre pozos horizontales en Vaca Muerta.',
    why: 'Es el mejor termómetro adelantado de actividad futura: más etapas de fractura hoy se traducen en nuevos pozos conectados y mayor producción en los meses siguientes.',
    source: 'Fundación Contactos Energéticos / NCS Multistage / IAPG',
  },
};

export default function ArgentinaView({ argentina, isDark, isSimple }) {
  const { t } = useLanguage();
  const [seriesMode, setSeriesMode] = useState('oil');
  const [opMode, setOpMode] = useState('table');
  const [rankTab, setRankTab] = useState('oil'); // oil | gas | energy
  const [sortBy, setSortBy] = useState('oilKbblD');
  const [sortDir, setSortDir] = useState('desc');
  const [expandedBasin, setExpandedBasin] = useState(null);
  const [showWhyVm, setShowWhyVm] = useState(false);
  const [selectedInfra, setSelectedInfra] = useState(null);
  const [selectedKpi, setSelectedKpi] = useState(null);

  useEffect(() => {
    if (!selectedInfra && !showWhyVm && !selectedKpi) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setSelectedInfra(null);
        setShowWhyVm(false);
        setSelectedKpi(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedInfra, showWhyVm, selectedKpi]);

  const { grid: gridColor, tick: tickColor } = getChartColors(isDark);
  const tooltipBg = isDark ? '#161A22' : '#FFFFFF';
  const tooltipBorder = isDark ? '#2D3545' : '#CBD5E1';

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
  };

  const handleRankTabChange = (tab) => {
    setRankTab(tab);
    setSortDir('desc');
    if (tab === 'oil') setSortBy('oilKbblD');
    else if (tab === 'gas') setSortBy('gasMMm3D');
    else setSortBy('eqKboed');
  };

  const safeArg = argentina && typeof argentina === 'object' ? argentina : {};
  const operatorsList = Array.isArray(safeArg.operators) ? safeArg.operators : [];
  const monthlyProd = Array.isArray(safeArg.monthlyProduction) ? safeArg.monthlyProduction : [];
  const basinsList = Array.isArray(safeArg.basins) ? safeArg.basins : [];
  const s = safeArg.summary && typeof safeArg.summary === 'object' ? safeArg.summary : {};

  const enrichedOperators = useMemo(
    () =>
      operatorsList.map((op) => ({
        ...op,
        eqKboed: Number(((Number(op?.oilKbblD) || 0) + (Number(op?.gasMMm3D) || 0) * 6.29).toFixed(1)),
      })),
    [operatorsList]
  );

  const sortedOperators = useMemo(() => {
    const arr = [...enrichedOperators];
    arr.sort((a, b) => {
      const av = Number(a?.[sortBy] ?? 0);
      const bv = Number(b?.[sortBy] ?? 0);
      return sortDir === 'desc' ? bv - av : av - bv;
    });
    return arr;
  }, [enrichedOperators, sortBy, sortDir]);

  const kpiItems = [
    { key: 'oil', label: t.vacaMuerta.kpiOil, val: `${formatNumber(s.oilKbblD, 1)} kbbl/d`, change: s.oilChangeYoY },
    { key: 'gas', label: t.vacaMuerta.kpiGas, val: `${formatNumber(s.gasMMm3D, 1)} MMm³/d`, change: s.gasChangeYoY },
    { key: 'shale', label: t.vacaMuerta.kpiShale, val: `${formatNumber(s.vacaMuertaSharePct, 1)}%`, sub: t.vacaMuerta.kpiSubShale },
    { key: 'exports', label: t.vacaMuerta.kpiExports, val: `${formatNumber(s.exportsKbblD, 1)} kbbl/d`, change: s.exportsChangeYoY },
    { key: 'balance', label: t.vacaMuerta.kpiBalance, val: `US$ ${formatInteger(s.energyBalanceUsdM)}M`, sub: t.vacaMuerta.kpiSubBalance },
    { key: 'wells', label: t.vacaMuerta.kpiWells, val: formatInteger(s.activeWells), sub: t.vacaMuerta.kpiSubWells },
    { key: 'frac', label: t.vacaMuerta.kpiFrac, val: formatInteger(s.fracStagesMonth), sub: t.vacaMuerta.kpiSubFrac },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t.vacaMuerta.title}</h1>
        <p className="text-sm text-lightMuted dark:text-darkMuted">
          {t.vacaMuerta.subtitle} · {t.common.source}: {argentina.source}
        </p>
      </div>

      {/* Highlighted clickable card opening centered modal */}
      <button
        type="button"
        onClick={() => setShowWhyVm(true)}
        className="w-full rounded-2xl border border-amberOil/40 bg-amberOil/10 dark:bg-amberOil/10 hover:border-amberOil px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="h-2 w-2 rounded-full bg-amberOil shrink-0" aria-hidden="true" />
          <span className="text-xs sm:text-sm font-semibold text-amberOil truncate">
            {t.vacaMuerta.whyBanner}
          </span>
        </div>
        <span className="text-xs font-semibold text-amberOil whitespace-nowrap shrink-0">
          {t.vacaMuerta.seeSummary}
        </span>
      </button>

      {/* Complete clickable KPIs — uniform single-line header, value, and footer alignment */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 items-stretch">
        {kpiItems.map((kpi) => {
          const isFrac = kpi.key === 'frac';
          return (
            <button
              key={kpi.key}
              type="button"
              onClick={() => setSelectedKpi({ ...KPI_DETAILS[kpi.key], label: kpi.label, val: kpi.val, change: kpi.change })}
              className={`h-full text-left rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard hover:border-amberOil/70 p-3.5 transition-colors cursor-pointer group flex ${
                isFrac
                  ? 'col-span-2 sm:col-span-1 flex-row sm:flex-col items-center sm:items-stretch justify-between gap-3 sm:gap-2'
                  : 'flex-col justify-between gap-2'
              } min-w-0`}
            >
              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <span className="text-[10px] font-medium uppercase tracking-wide text-lightMuted dark:text-darkMuted group-hover:text-amberOil transition-colors whitespace-nowrap truncate">
                  {kpi.label}
                </span>
                <Info className="h-3 w-3 text-lightMuted dark:text-darkMuted group-hover:text-amberOil opacity-60 shrink-0" aria-hidden="true" />
              </div>
              <div className="text-[15px] sm:text-base xl:text-[17px] font-bold tabular-nums leading-tight whitespace-nowrap truncate">
                {kpi.val}
              </div>
              <div className="h-5 flex items-center shrink-0">
                {kpi.change !== undefined ? (
                  <ChangePill value={kpi.change} compact />
                ) : (
                  <span className="text-[10px] font-medium text-lightMuted dark:text-darkMuted whitespace-nowrap truncate">
                    {kpi.sub}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </section>

      <VacaMuertaMap isDark={isDark} />

      {/* Monthly chart: Petróleo / Gas / Exportaciones */}
      <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <BarChart3 className="h-4 w-4 text-amberOil shrink-0" />
              <h2 className="text-base font-semibold whitespace-nowrap">
                {seriesMode === 'exports' ? 'Exportaciones de crudo' : 'Producción mensual'}
              </h2>
            </div>
            <p className="text-xs text-lightMuted dark:text-darkMuted">
              {seriesMode === 'oil'
                ? 'Shale vs Convencional · Petróleo en miles de barriles diarios (kbbl/d)'
                : seriesMode === 'gas'
                  ? 'Shale vs Convencional · Gas en millones de m³ diarios (MMm³/d)'
                  : 'Evolución mensual en miles de barriles diarios (kbbl/d)'}
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg p-0.5 self-start">
            {[
              { id: 'oil', label: 'Petróleo' },
              { id: 'gas', label: 'Gas' },
              { id: 'exports', label: 'Exportaciones' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSeriesMode(opt.id)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  seriesMode === opt.id
                    ? 'bg-amberOil text-darkBg'
                    : 'text-lightMuted dark:text-darkMuted'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[760px]">
            <div className="w-full h-80">
              <ResponsiveContainer width="100%" height="100%">
                {seriesMode === 'exports' ? (
                  <AreaChart
                    data={argentina.monthlyProduction}
                    margin={{ top: 16, right: 24, left: 8, bottom: 12 }}
                  >
                    <defs>
                      <linearGradient id="exportsGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis
                      dataKey="month"
                      tick={{ fill: tickColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={30}
                    />
                    <YAxis
                      tick={{ fill: tickColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={48}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: tooltipBg,
                        borderColor: tooltipBorder,
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                      }}
                      labelStyle={{ color: isDark ? '#F4F5F7' : '#111318', fontWeight: 600, marginBottom: '4px' }}
                      itemStyle={{ color: isDark ? '#E5E7EB' : '#374151' }}
                      cursor={{ fill: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)', stroke: isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.15)' }}
                      formatter={(val) => [`${formatNumber(val, 0)} kbbl/d`, 'Exportaciones']}
                    />
                    <Area
                      type="monotone"
                      dataKey="exports"
                      stroke="#10B981"
                      strokeWidth={2.4}
                      fill="url(#exportsGrad)"
                    />
                  </AreaChart>
                ) : (
                  <BarChart
                    data={monthlyProd}
                    barCategoryGap="35%"
                    margin={{ top: 16, right: 24, left: 8, bottom: 12 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis
                      dataKey="month"
                      tick={{ fill: tickColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      tickMargin={8}
                      minTickGap={30}
                    />
                    <YAxis
                      tick={{ fill: tickColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={48}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: tooltipBg,
                        borderColor: tooltipBorder,
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                      }}
                      labelStyle={{ color: isDark ? '#F4F5F7' : '#0F172A', fontWeight: 600, marginBottom: '4px' }}
                      itemStyle={{ color: isDark ? '#E5E7EB' : '#1E293B' }}
                      cursor={{ fill: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)', stroke: isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.15)' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
                    <Bar
                      dataKey={seriesMode === 'oil' ? 'oilShale' : 'gasShale'}
                      name="Shale (no convencional)"
                      stackId="a"
                      fill="#D4A14E"
                      barSize={18}
                    />
                    <Bar
                      dataKey={seriesMode === 'oil' ? 'oilConv' : 'gasConv'}
                      name="Convencional"
                      stackId="a"
                      fill={isDark ? '#475569' : '#64748B'}
                      barSize={18}
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* Operators ranking with Petróleo / Gas Natural / Energía tabs */}
      <section id="ranking-operadoras" className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 space-y-4 scroll-mt-20">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Building2 className="h-4 w-4 text-amberOil shrink-0" />
              <h2 className="text-base font-semibold">Ranking de operadoras</h2>
            </div>
            <p className="text-xs text-lightMuted dark:text-darkMuted">
              {rankTab === 'oil' ? (
                <>
                  <span>Ordenado por producción de petróleo (kbbl/d)</span>
                  <span className="hidden sm:inline"> · </span>
                  <span className="block sm:inline">Hacé clic en los encabezados para reordenar</span>
                </>
              ) : rankTab === 'gas' ? (
                <>
                  <span>Ordenado por producción de gas natural (MMm³/d)</span>
                  <span className="hidden sm:inline"> · </span>
                  <span className="block sm:inline">Hacé clic en los encabezados para reordenar</span>
                </>
              ) : (
                'Referencia eq. (kboed est.): petróleo kbbl/d + gas MMm³/d × 6,29'
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg p-0.5">
              {[
                { id: 'oil', label: 'Petróleo' },
                { id: 'gas', label: 'Gas Natural' },
                { id: 'energy', label: 'Energía / General' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleRankTabChange(t.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    rankTab === t.id
                      ? 'bg-amberOil text-darkBg'
                      : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <ViewToggle mode={opMode} onChange={setOpMode} />
          </div>
        </div>

        {opMode === 'table' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-lightBorder dark:border-darkBorder text-xs text-lightMuted dark:text-darkMuted">
                  <th className="text-center py-2.5 px-2 font-medium w-10">#</th>
                  <th className="sticky left-0 z-10 bg-lightCard dark:bg-darkCard text-left py-2.5 px-2 font-medium">
                    Operadora
                  </th>
                  <th className="text-left py-2.5 px-2 font-medium">Bloques principales</th>
                  {rankTab === 'energy' && (
                    <th className="text-right py-2.5 px-2 font-medium whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleSort('eqKboed')}
                        className="inline-flex items-center gap-1 hover:text-amberOil text-amberOil"
                      >
                        Eq. (kboed est.) <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                  )}
                  <th className="text-right py-2.5 px-2 font-medium whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('oilKbblD')}
                      className={`inline-flex items-center gap-1 hover:text-amberOil ${rankTab === 'oil' ? 'text-amberOil' : ''}`}
                    >
                      Petróleo (kbbl/d) <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="text-right py-2.5 px-2 font-medium whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('gasMMm3D')}
                      className={`inline-flex items-center gap-1 hover:text-amberOil ${rankTab === 'gas' ? 'text-amberOil' : ''}`}
                    >
                      Gas (MMm³/d) <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="text-right py-2.5 px-2 font-medium whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('activeWells')}
                      className="inline-flex items-center gap-1 hover:text-amberOil"
                    >
                      Pozos <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="text-right py-2.5 px-2 font-medium whitespace-nowrap">Part. %</th>
                  <th className="text-right py-2.5 px-2 font-medium whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('changeYoY')}
                      className="inline-flex items-center gap-1 hover:text-amberOil"
                    >
                      Interanual <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody>
                {sortedOperators.map((op, idx) => (
                  <tr
                    key={op.name}
                    className="border-b border-lightBorder/60 dark:border-darkBorder/60 hover:bg-lightBg dark:hover:bg-darkBg/60"
                  >
                    <td className="py-2.5 px-2 text-center text-xs font-bold tabular-nums text-amberOil">
                      #{idx + 1}
                    </td>
                    <td className="sticky left-0 z-10 bg-lightCard dark:bg-darkCard py-2.5 px-2 font-semibold whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <CompanyLogo ticker={getOperatorTicker(op.name)} name={op.name} size="sm" />
                        <span>{op.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-xs text-lightMuted dark:text-darkMuted whitespace-nowrap">
                      {op.flagshipBlock}
                    </td>
                    {rankTab === 'energy' && (
                      <td className="py-2.5 px-2 text-right font-bold tabular-nums text-amberOil">
                        {formatNumber(op.eqKboed, 1)}
                      </td>
                    )}
                    <td className="py-2.5 px-2 text-right font-medium tabular-nums">
                      {formatNumber(op.oilKbblD, 1)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-medium tabular-nums">
                      {formatNumber(op.gasMMm3D, 1)}
                    </td>
                    <td className="py-2.5 px-2 text-right tabular-nums">
                      {formatInteger(op.activeWells)}
                    </td>
                    <td className="py-2.5 px-2 text-right tabular-nums">
                      {formatNumber(op.sharePct, 1)}%
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      <ChangePill value={op.changeYoY} compact />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {sortedOperators.map((op, idx) => (
              <div
                key={op.name}
                className="rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg/50 dark:bg-darkBg/50 p-4"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xs font-bold tabular-nums text-amberOil shrink-0">
                      #{idx + 1}
                    </span>
                    <CompanyLogo ticker={getOperatorTicker(op.name)} name={op.name} size="md" />
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate">{op.name}</div>
                      <div className="text-[11px] text-lightMuted dark:text-darkMuted">
                        {op.focus} · {formatInteger(op.activeWells)} pozos
                      </div>
                    </div>
                  </div>
                  <ChangePill value={op.changeYoY} compact />
                </div>
                <div className="text-xs text-lightMuted dark:text-darkMuted mb-2">
                  Bloques: {op.flagshipBlock}
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-lightBorder/60 dark:border-darkBorder/60">
                  {rankTab === 'energy' ? (
                    <>
                      <div>
                        <span className="block text-lightMuted dark:text-darkMuted">Eq. est.</span>
                        <span className="font-bold text-amberOil tabular-nums">
                          {formatNumber(op.eqKboed, 1)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-lightMuted dark:text-darkMuted">Petróleo</span>
                        <span className="font-semibold tabular-nums">
                          {formatNumber(op.oilKbblD, 1)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-lightMuted dark:text-darkMuted">Gas</span>
                        <span className="font-semibold tabular-nums">
                          {formatNumber(op.gasMMm3D, 1)}
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <span className="block text-lightMuted dark:text-darkMuted">Petróleo</span>
                        <span className={`font-semibold tabular-nums ${rankTab === 'oil' ? 'text-amberOil' : ''}`}>
                          {formatNumber(op.oilKbblD, 1)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-lightMuted dark:text-darkMuted">Gas</span>
                        <span className={`font-semibold tabular-nums ${rankTab === 'gas' ? 'text-amberOil' : ''}`}>
                          {formatNumber(op.gasMMm3D, 1)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-lightMuted dark:text-darkMuted">Part.</span>
                        <span className="font-semibold tabular-nums">
                          {formatNumber(op.sharePct, 1)}%
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="text-[11px] text-lightMuted dark:text-darkMuted">
          * Datos públicos de referencia de período cerrado (Secretaría de Energía de la Nación / IAPG). La métrica «Eq. (kboed est.)» es una conversión referencial orientativa.
        </p>
      </section>

      {/* Key Blocks & Infrastructure */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 flex flex-col h-full justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Layers className="h-4 w-4 text-amberOil shrink-0" />
              <h2 className="text-base font-semibold">Bloques clave de Vaca Muerta</h2>
            </div>
            <p className="text-xs text-lightMuted dark:text-darkMuted mb-4">
              Principales áreas no convencionales por operadora y tipo de recurso
            </p>
            <div className="overflow-x-auto lg:flex-1">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-lightBorder dark:border-darkBorder text-lightMuted dark:text-darkMuted">
                    <th className="text-left py-2 px-2 font-medium">Bloque</th>
                    <th className="text-left py-2 px-2 font-medium">Operadora</th>
                    <th className="text-left py-2 px-2 font-medium">Tipo</th>
                    <th className="text-right py-2 px-2 font-medium">Prod. ref.</th>
                  </tr>
                </thead>
                <tbody>
                  {(argentina.keyBlocks || []).map((b) => (
                    <tr
                      key={b.name}
                      className="border-b border-lightBorder/60 dark:border-darkBorder/60"
                    >
                      <td className="py-2 lg:py-4 px-2 font-semibold">{b.name}</td>
                      <td className="py-2 lg:py-4 px-2 text-lightMuted dark:text-darkMuted">{b.operator}</td>
                      <td className="py-2 lg:py-4 px-2">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                            b.type.includes('Gas')
                              ? 'bg-up/15 text-up'
                              : 'bg-amberOil/15 text-amberOil'
                          }`}
                        >
                          {b.type}
                        </span>
                      </td>
                      <td className="py-2 lg:py-4 px-2 text-right font-medium tabular-nums">{b.output}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {(() => {
            const blocks = argentina.keyBlocks || [];
            const gasCount = blocks.filter((b) => (b.type || '').includes('Gas')).length;
            const oilCount = blocks.length - gasCount;
            return (
              <div className="mt-4 pt-3 border-t border-lightBorder/70 dark:border-darkBorder/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-lightMuted dark:text-darkMuted">
                <span>
                  <strong className="text-lightText dark:text-darkText">{blocks.length}</strong> bloques clave · {oilCount} de petróleo · {gasCount} de gas
                </span>
                <span>Fuente: Secretaría de Energía / IAPG</span>
              </div>
            );
          })()}
        </section>

        <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
          <div className="flex items-center gap-2 mb-1">
            <Route className="h-4 w-4 text-amberOil" />
            <h2 className="text-base font-semibold">Infraestructura y oleoductos</h2>
          </div>
          <p className="text-xs text-lightMuted dark:text-darkMuted mb-4">
            Hacé clic en cada proyecto para ver capacidad, traza y fuente oficial
          </p>
          <div className="space-y-2.5">
            {(argentina.infrastructure || []).map((infra) => (
              <button
                key={infra.name}
                type="button"
                onClick={() => setSelectedInfra(infra)}
                className="w-full text-left rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/40 dark:bg-darkBg/40 p-3 hover:border-amberOil/60 transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <div>
                    <div className="text-xs font-bold inline-flex items-center gap-1.5">
                      {infra.name}
                      <ExternalLink className="h-3 w-3 text-amberOil opacity-75" />
                    </div>
                    <div className="text-[11px] text-lightMuted dark:text-darkMuted">
                      {infra.type} · Cap. proy.: {infra.capacityProjected || infra.capacityCurrent || '—'}
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium bg-amberOil/15 text-amberOil">
                    {infra.status}
                  </span>
                </div>
                <p className="text-[11px] text-lightMuted dark:text-darkMuted">{infra.detail}</p>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Basins */}
      <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
        <div className="flex items-center gap-2 mb-1">
          <Map className="h-4 w-4 text-amberOil shrink-0" />
          <h2 className="text-base font-semibold">Cuencas productivas</h2>
        </div>
        <p className="text-xs text-lightMuted dark:text-darkMuted mb-4">
          Distribución de la producción petrolera nacional por cuenca
        </p>

        <div className="space-y-3">
          {argentina.basins.map((b) => {
            const isOpen = expandedBasin === b.name;
            return (
              <div
                key={b.name}
                className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/40 dark:bg-darkBg/40 p-3.5"
              >
                <div className="flex items-center justify-between gap-3 mb-2">
                  <div>
                    <div className="text-sm font-semibold">{b.name}</div>
                    <div className="text-[11px] text-lightMuted dark:text-darkMuted">
                      {b.type} · {b.provinces}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-bold text-amberOil tabular-nums">
                      {formatNumber(b.sharePct, 1)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setExpandedBasin(isOpen ? null : b.name)}
                      className="inline-flex items-center gap-1 text-xs text-lightMuted dark:text-darkMuted hover:text-amberOil"
                    >
                      {isOpen ? (
                        <>
                          Menos <ChevronUp className="h-3.5 w-3.5" />
                        </>
                      ) : (
                        <>
                          Ver más <ChevronDown className="h-3.5 w-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <div className="h-2 w-full rounded-full bg-lightBorder dark:bg-darkBorder overflow-hidden">
                  <div
                    className="h-full rounded-full bg-amberOil"
                    style={{ width: `${Math.min(100, b.sharePct)}%` }}
                  />
                </div>
                {isOpen && (
                  <div className="mt-3 pt-2.5 border-t border-lightBorder/60 dark:border-darkBorder/60 text-xs text-lightMuted dark:text-darkMuted space-y-1">
                    <p>{b.detail}</p>
                    <p className="text-lightText dark:text-darkText font-medium">
                      Petróleo: {formatNumber(b.oilKbblD, 1)} kbbl/d · Gas:{' '}
                      {formatNumber(b.gasMMm3D, 1)} MMm³/d
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Productividad relativa por operadora + Refinerías de Argentina */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {(() => {
          const prodData = [...(argentina.operators || [])]
            .filter((o) => o.activeWells > 0)
            .map((o) => ({
              name: o.name.split(' ')[0],
              fullName: o.name,
              prodPerWell: Number(((o.oilKbblD * 1000) / o.activeWells).toFixed(0)),
            }))
            .sort((a, b) => b.prodPerWell - a.prodPerWell);
          const leader = prodData[0];
          const last = prodData[prodData.length - 1];
          const avgProd = prodData.length
            ? Math.round(prodData.reduce((sum, item) => sum + item.prodPerWell, 0) / prodData.length)
            : 0;
          const gapProd = leader && last ? leader.prodPerWell - last.prodPerWell : 0;

          return (
            <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 flex flex-col h-full justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Activity className="h-4 w-4 text-amberOil shrink-0" />
                  <h2 className="text-base font-semibold">Productividad relativa por operadora</h2>
                </div>
                <p className="text-xs text-lightMuted dark:text-darkMuted mb-4">
                  Barriles de petróleo diarios promedio por pozo activo (bbl/d por pozo)
                </p>
              </div>
              <div className="w-full h-72 lg:h-80 my-auto">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={prodData}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={getChartColors(isDark).grid} horizontal={false} />
                    <XAxis type="number" tick={{ fill: getChartColors(isDark).tick, fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="name" tick={{ fill: getChartColors(isDark).tick, fontSize: 11 }} axisLine={false} tickLine={false} width={86} />
                    <Tooltip
                      {...getTooltipProps(isDark, true)}
                      formatter={(val, _n, props) => [`${formatInteger(val)} bbl/d`, props.payload.fullName]}
                    />
                    <Bar dataKey="prodPerWell" fill="#D4A14E" maxBarSize={16} radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {prodData.length > 0 && (
                <div className="mt-4 pt-3 border-t border-lightBorder/70 dark:border-darkBorder/70 grid grid-cols-3 gap-2 text-[11px]">
                  <div className="min-w-0">
                    <span className="block text-lightMuted dark:text-darkMuted truncate">Líder</span>
                    <span className="font-semibold text-amberOil tabular-nums truncate block">
                      {leader.name} · {formatInteger(leader.prodPerWell)} bbl/d
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="block text-lightMuted dark:text-darkMuted truncate">Promedio grupo</span>
                    <span className="font-semibold tabular-nums truncate block">
                      {formatInteger(avgProd)} bbl/d
                    </span>
                  </div>
                  <div className="min-w-0 text-right">
                    <span className="block text-lightMuted dark:text-darkMuted truncate">Brecha 1.º–últ.</span>
                    <span className="font-semibold tabular-nums truncate block">
                      +{formatInteger(gapProd)} bbl/d
                    </span>
                  </div>
                </div>
              )}
            </section>
          );
        })()}

        <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
          <div className="flex items-center gap-2 mb-1">
            <Factory className="h-4 w-4 text-amberOil" />
            <h2 className="text-base font-semibold">Refinerías de Argentina</h2>
          </div>
          <p className="text-xs text-lightMuted dark:text-darkMuted mb-4">
            Capacidad de procesamiento instalada (miles de barriles diarios)
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-lightBorder dark:border-darkBorder text-lightMuted dark:text-darkMuted">
                  <th className="sticky left-0 bg-lightCard dark:bg-darkCard text-left py-2 px-2 font-medium">Refinería</th>
                  <th className="text-left py-2 px-2 font-medium">Operadora</th>
                  <th className="text-right py-2 px-2 font-medium">Cap. (kbbl/d)</th>
                  <th className="text-right py-2 px-2 font-medium">Part. %</th>
                </tr>
              </thead>
              <tbody>
                {(argentina.refineries || []).map((r) => (
                  <tr key={r.name} className="border-b border-lightBorder/60 dark:border-darkBorder/60">
                    <td className="sticky left-0 bg-lightCard dark:bg-darkCard py-2 px-2">
                      <div className="font-semibold">{r.name}</div>
                      <div className="text-[10px] text-lightMuted dark:text-darkMuted">{r.location}</div>
                    </td>
                    <td className="py-2 px-2 text-lightMuted dark:text-darkMuted whitespace-nowrap">{r.operator}</td>
                    <td className="py-2 px-2 text-right font-semibold tabular-nums">{formatInteger(r.capacityKbd)}</td>
                    <td className="py-2 px-2 text-right tabular-nums text-amberOil">{formatNumber(r.sharePct, 1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Infrastructure Detail Modal */}
      {selectedInfra && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          onClick={() => setSelectedInfra(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold bg-amberOil/15 text-amberOil mb-1.5">
                  {selectedInfra.status}
                </span>
                <h3 className="text-base font-bold leading-snug">{selectedInfra.name}</h3>
                <p className="text-xs text-lightMuted dark:text-darkMuted">
                  {selectedInfra.type}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInfra(null)}
                className="h-8 w-8 rounded-lg inline-flex items-center justify-center border border-lightBorder dark:border-darkBorder hover:border-amberOil shrink-0"
                aria-label="Cerrar ficha de infraestructura"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-lightMuted dark:text-darkMuted leading-relaxed">
              {selectedInfra.detail}
            </p>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/50 dark:bg-darkBg/50 p-2.5">
                <span className="block text-[10px] text-lightMuted dark:text-darkMuted">Capacidad actual</span>
                <span className="font-bold tabular-nums">{selectedInfra.capacityCurrent || '—'}</span>
              </div>
              <div className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/50 dark:bg-darkBg/50 p-2.5">
                <span className="block text-[10px] text-lightMuted dark:text-darkMuted">Capacidad proyectada</span>
                <span className="font-bold tabular-nums text-amberOil">{selectedInfra.capacityProjected || '—'}</span>
              </div>
              <div className="col-span-2 rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/50 dark:bg-darkBg/50 p-2.5">
                <span className="block text-[10px] text-lightMuted dark:text-darkMuted">Operador / Consorcio</span>
                <span className="font-semibold">{selectedInfra.operator || '—'}</span>
              </div>
              {selectedInfra.route && (
                <div className="col-span-2 rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/50 dark:bg-darkBg/50 p-2.5">
                  <span className="block text-[10px] text-lightMuted dark:text-darkMuted">Traza / Ubicación</span>
                  <span className="font-semibold">{selectedInfra.route}</span>
                </div>
              )}
            </div>

            {selectedInfra.url && (
              <div className="pt-1 flex justify-end">
                <a
                  href={selectedInfra.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amberOil hover:bg-amberOil-hover text-darkBg px-4 py-2 text-xs font-semibold transition-colors"
                >
                  Ver en {selectedInfra.sourceName || 'sitio oficial'}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Why Vaca Muerta Matters Modal */}
      {showWhyVm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          onClick={() => setShowWhyVm(false)}
        >
          <div
            className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard shadow-2xl p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold bg-amberOil/15 text-amberOil mb-1.5">
                  Impacto estratégico
                </span>
                <h3 className="text-base sm:text-lg font-bold leading-snug">
                  ¿Por qué importa Vaca Muerta para Argentina?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowWhyVm(false)}
                className="h-8 w-8 rounded-lg inline-flex items-center justify-center border border-lightBorder dark:border-darkBorder hover:border-amberOil shrink-0"
                aria-label="Cerrar resumen de Vaca Muerta"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-lightMuted dark:text-darkMuted">
              Ubicada principalmente en la Cuenca Neuquina, Vaca Muerta es una de las mayores
              formaciones no convencionales de shale oil y shale gas del mundo. Su desarrollo
              transforma estructuralmente la matriz energética y la balanza comercial argentina.
            </p>

            <div className="space-y-2.5 text-xs">
              <div className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/50 dark:bg-darkBg/50 p-3">
                <strong className="block text-lightText dark:text-darkText mb-0.5">Autoabastecimiento energético</strong>
                <p className="text-lightMuted dark:text-darkMuted">
                  Garantiza suministro local de gas natural y crudo liviano Medanito para refinerías,
                  reduciendo la necesidad de importar combustibles y energía en invierno.
                </p>
              </div>
              <div className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/50 dark:bg-darkBg/50 p-3">
                <strong className="block text-lightText dark:text-darkText mb-0.5">Exportaciones y generación de divisas</strong>
                <p className="text-lightMuted dark:text-darkMuted">
                  Impulsa un superávit comercial energético creciente a través de crudo por el Atlántico
                  y Chile (OTASA), gas regional y futuros proyectos de licuefacción (Argentina LNG).
                </p>
              </div>
              <div className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/50 dark:bg-darkBg/50 p-3">
                <strong className="block text-lightText dark:text-darkText mb-0.5">Empleo e industria de proveedores</strong>
                <p className="text-lightMuted dark:text-darkMuted">
                  Moviliza decenas de miles de puestos de trabajo directos e indirectos en Neuquén,
                  Río Negro, Buenos Aires y provincias proveedoras de arenas, metalmecánica y servicios.
                </p>
              </div>
              <div className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/50 dark:bg-darkBg/50 p-3">
                <strong className="block text-lightText dark:text-darkText mb-0.5">Infraestructura de largo plazo</strong>
                <p className="text-lightMuted dark:text-darkMuted">
                  Financia obras clave como Oldelval Duplicar Plus/Norte, Vaca Muerta Oil Sur (VMOS),
                  terminales portuarias de aguas profundas, gasoductos troncales y rutas logísticas.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* KPI Info Modal */}
      {selectedKpi && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          onClick={() => setSelectedKpi(null)}
        >
          <div
            className="w-full max-w-md max-h-[85vh] overflow-y-auto rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold bg-amberOil/15 text-amberOil mb-1.5">
                  Indicador nacional
                </span>
                <h3 className="text-base font-bold leading-snug">{selectedKpi.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedKpi(null)}
                className="h-8 w-8 rounded-lg inline-flex items-center justify-center border border-lightBorder dark:border-darkBorder hover:border-amberOil shrink-0"
                aria-label="Cerrar detalle del indicador"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl border border-amberOil/30 bg-amberOil/10 p-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-lightMuted dark:text-darkMuted font-medium">
                  Valor de referencia
                </div>
                <div className="text-xl font-bold tabular-nums mt-0.5">{selectedKpi.val}</div>
              </div>
              {selectedKpi.change !== undefined && <ChangePill value={selectedKpi.change} />}
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/50 dark:bg-darkBg/50 p-3">
                <strong className="block text-lightText dark:text-darkText mb-0.5">Qué mide</strong>
                <p className="text-lightMuted dark:text-darkMuted leading-relaxed">{selectedKpi.what}</p>
              </div>
              <div className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/50 dark:bg-darkBg/50 p-3">
                <strong className="block text-lightText dark:text-darkText mb-0.5">Por qué es clave</strong>
                <p className="text-lightMuted dark:text-darkMuted leading-relaxed">{selectedKpi.why}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/50 dark:bg-darkBg/50 p-2.5">
                  <span className="block text-[10px] text-lightMuted dark:text-darkMuted">Unidad</span>
                  <span className="font-semibold text-[11px]">{selectedKpi.unit}</span>
                </div>
                <div className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/50 dark:bg-darkBg/50 p-2.5">
                  <span className="block text-[10px] text-lightMuted dark:text-darkMuted">Fuente oficial</span>
                  <span className="font-semibold text-[11px]">{selectedKpi.source}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
