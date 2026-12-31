import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpDown, ChevronDown, ChevronUp } from 'lucide-react';
import { ChangePill, DataStatusBadge, ViewToggle } from '../components/UI';
import { formatInteger, formatNumber } from '../utils/format';

export default function ArgentinaView({ argentina, isDark }) {
  const [fuel, setFuel] = useState('oil');
  const [opMode, setOpMode] = useState('table');
  const [sortBy, setSortBy] = useState('oilKbblD');
  const [sortDir, setSortDir] = useState('desc');
  const [expandedBasin, setExpandedBasin] = useState(null);

  const gridColor = isDark ? '#232833' : '#E3E6EC';
  const tickColor = isDark ? '#9AA2B1' : '#5B6474';
  const tooltipBg = isDark ? '#13161C' : '#FFFFFF';
  const tooltipBorder = isDark ? '#232833' : '#E3E6EC';

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
  };

  const sortedOperators = useMemo(() => {
    const arr = [...(argentina.operators || [])];
    arr.sort((a, b) => {
      const av = a[sortBy] ?? 0;
      const bv = b[sortBy] ?? 0;
      return sortDir === 'desc' ? bv - av : av - bv;
    });
    return arr;
  }, [argentina.operators, sortBy, sortDir]);

  const s = argentina.summary;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Argentina & Vaca Muerta</h1>
          <p className="text-sm text-lightMuted dark:text-darkMuted">
            Fuente: {argentina.source}
          </p>
        </div>
        <DataStatusBadge isSample={argentina.isSample} lastUpdated={argentina.lastUpdated} />
      </div>

      {/* KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Petróleo', val: `${formatNumber(s.oilKbblD, 1)} kbbl/d`, change: s.oilChangeYoY },
          { label: 'Gas natural', val: `${formatNumber(s.gasMMm3D, 1)} MMm³/d`, change: s.gasChangeYoY },
          { label: 'Participación Vaca Muerta', val: `${formatNumber(s.vacaMuertaSharePct, 1)}%` },
          { label: 'Exportaciones', val: `${formatNumber(s.exportsKbblD, 1)} kbbl/d`, change: s.exportsChangeYoY },
          { label: 'Pozos activos', val: formatInteger(s.activeWells) },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-4"
          >
            <div className="text-[11px] font-medium uppercase tracking-wider text-lightMuted dark:text-darkMuted">
              {kpi.label}
            </div>
            <div className="text-xl font-bold tabular-nums mt-1">{kpi.val}</div>
            {kpi.change !== undefined && (
              <div className="mt-1.5">
                <ChangePill value={kpi.change} compact />
              </div>
            )}
          </div>
        ))}
      </section>

      {/* Stacked monthly chart */}
      <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold">
              Producción mensual: Shale vs Convencional
            </h2>
            <p className="text-xs text-lightMuted dark:text-darkMuted">
              {fuel === 'oil' ? 'Petróleo en miles de barriles/día (kbbl/d)' : 'Gas en millones de m³/día (MMm³/d)'}
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg p-0.5 self-start">
            <button
              type="button"
              onClick={() => setFuel('oil')}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                fuel === 'oil'
                  ? 'bg-amberOil text-darkBg'
                  : 'text-lightMuted dark:text-darkMuted'
              }`}
            >
              Petróleo
            </button>
            <button
              type="button"
              onClick={() => setFuel('gas')}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                fuel === 'gas'
                  ? 'bg-amberOil text-darkBg'
                  : 'text-lightMuted dark:text-darkMuted'
              }`}
            >
              Gas
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[600px]">
            <div className="w-full h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={argentina.monthlyProduction}
                  margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={{ fill: tickColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: tickColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={46}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      borderColor: tooltipBorder,
                      borderRadius: '0.75rem',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey={fuel === 'oil' ? 'oilShale' : 'gasShale'}
                    name="Shale (no convencional)"
                    stackId="a"
                    fill="#D4A14E"
                    radius={[0, 0, 0, 0]}
                  />
                  <Bar
                    dataKey={fuel === 'oil' ? 'oilConv' : 'gasConv'}
                    name="Convencional"
                    stackId="a"
                    fill="#475569"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* Basins */}
      <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
        <h2 className="text-base font-semibold mb-1">Cuencas productivas</h2>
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

      {/* Operators ranking */}
      <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold">Ranking de operadoras</h2>
            <p className="text-xs text-lightMuted dark:text-darkMuted">
              Hacé clic en los encabezados para ordenar por producción o variación interanual
            </p>
          </div>
          <ViewToggle mode={opMode} onChange={setOpMode} />
        </div>

        {opMode === 'table' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-lightBorder dark:border-darkBorder text-xs text-lightMuted dark:text-darkMuted">
                  <th className="text-left py-2.5 px-2 font-medium">Operadora</th>
                  <th className="text-left py-2.5 px-2 font-medium">Enfoque</th>
                  <th className="text-right py-2.5 px-2 font-medium">
                    <button
                      type="button"
                      onClick={() => handleSort('oilKbblD')}
                      className="inline-flex items-center gap-1 hover:text-amberOil"
                    >
                      Petróleo (kbbl/d) <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="text-right py-2.5 px-2 font-medium">
                    <button
                      type="button"
                      onClick={() => handleSort('gasMMm3D')}
                      className="inline-flex items-center gap-1 hover:text-amberOil"
                    >
                      Gas (MMm³/d) <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="text-right py-2.5 px-2 font-medium">Participación</th>
                  <th className="text-right py-2.5 px-2 font-medium">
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
                {sortedOperators.map((op) => (
                  <tr
                    key={op.name}
                    className="border-b border-lightBorder/60 dark:border-darkBorder/60 hover:bg-lightBg dark:hover:bg-darkBg/60"
                  >
                    <td className="py-2.5 px-2 font-semibold">{op.name}</td>
                    <td className="py-2.5 px-2 text-xs text-lightMuted dark:text-darkMuted">
                      {op.focus}
                    </td>
                    <td className="py-2.5 px-2 text-right font-medium tabular-nums">
                      {formatNumber(op.oilKbblD, 1)}
                    </td>
                    <td className="py-2.5 px-2 text-right tabular-nums">
                      {formatNumber(op.gasMMm3D, 1)}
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
            {sortedOperators.map((op) => (
              <div
                key={op.name}
                className="rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg/50 dark:bg-darkBg/50 p-4"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <div className="text-sm font-bold">{op.name}</div>
                    <div className="text-[11px] text-lightMuted dark:text-darkMuted">
                      {op.focus}
                    </div>
                  </div>
                  <ChangePill value={op.changeYoY} compact />
                </div>
                <div className="text-xs text-lightMuted dark:text-darkMuted mb-2">
                  Bloque insignia: {op.flagshipBlock}
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-lightBorder/60 dark:border-darkBorder/60">
                  <div>
                    <span className="block text-lightMuted dark:text-darkMuted">Petróleo</span>
                    <span className="font-semibold tabular-nums">
                      {formatNumber(op.oilKbblD, 1)} kbbl/d
                    </span>
                  </div>
                  <div>
                    <span className="block text-lightMuted dark:text-darkMuted">Gas</span>
                    <span className="font-semibold tabular-nums">
                      {formatNumber(op.gasMMm3D, 1)} MMm³/d
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
