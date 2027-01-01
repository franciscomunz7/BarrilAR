import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Clock, ExternalLink, GraduationCap, MapPin, RotateCcw, Wallet } from 'lucide-react';
import { FORMACION_DATA } from '../data/formacion';

const FORMACION_BATCH = 6;
const REGIONES = ['Todas', 'Argentina', 'Latam', 'Mundial'];
const TIPOS = [
  'Todos',
  'Cursos gratuitos',
  'Tecnicaturas',
  'Universidades',
  'Posgrados / Certificaciones',
];
const MODALIDADES = ['Todas', 'A distancia', 'Presencial / Híbrida'];

export default function FormacionSection() {
  const [region, setRegion] = useState('Todas');
  const [pais, setPais] = useState('Todos');
  const [tipo, setTipo] = useState('Todos');
  const [modalidad, setModalidad] = useState('Todas');
  const [visibleCount, setVisibleCount] = useState(FORMACION_BATCH);

  const paisesDisponibles = useMemo(() => {
    const base =
      region === 'Todas'
        ? FORMACION_DATA
        : FORMACION_DATA.filter((item) => item.region === region);
    const set = new Set(base.map((item) => item.pais).filter(Boolean));
    return ['Todos', ...Array.from(set)];
  }, [region]);

  const handleRegionChange = (nextRegion) => {
    setRegion(nextRegion);
    setPais('Todos');
    setVisibleCount(FORMACION_BATCH);
  };

  const hasActiveFilters =
    region !== 'Todas' || pais !== 'Todos' || tipo !== 'Todos' || modalidad !== 'Todas';

  const clearFilters = () => {
    setRegion('Todas');
    setPais('Todos');
    setTipo('Todos');
    setModalidad('Todas');
    setVisibleCount(FORMACION_BATCH);
  };

  const filtered = useMemo(() => {
    return FORMACION_DATA.filter((item) => {
      if (region !== 'Todas' && item.region !== region) return false;
      if (pais !== 'Todos' && item.pais !== pais) return false;
      if (tipo !== 'Todos' && item.tipo !== tipo) return false;
      if (modalidad !== 'Todas' && item.modalidad !== modalidad) return false;
      return true;
    });
  }, [region, pais, tipo, modalidad]);

  const visibleItems = filtered.slice(0, visibleCount);
  const remaining = Math.max(0, filtered.length - visibleCount);

  return (
    <section
      id="formacion"
      className="scroll-mt-24 rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-4 sm:p-5 space-y-4"
    >
      <div className="flex items-start gap-2.5">
        <GraduationCap className="h-4 w-4 text-amberOil shrink-0 mt-1" />
        <div>
          <h2 className="text-base font-semibold">Formación</h2>
          <p className="text-xs text-lightMuted dark:text-darkMuted">
            Cursos, certificaciones, tecnicaturas y carreras universitarias de petróleo, gas, litio,
            energía y minería en LATAM y el mundo.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <select
          value={region}
          onChange={(e) => handleRegionChange(e.target.value)}
          aria-label="Filtrar por región"
          className="rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-xs font-medium focus:outline-none focus:border-amberOil cursor-pointer"
        >
          {REGIONES.map((r) => (
            <option key={r} value={r}>
              {r === 'Todas' ? 'Región: Todas' : r}
            </option>
          ))}
        </select>

        <select
          value={pais}
          onChange={(e) => {
            setPais(e.target.value);
            setVisibleCount(FORMACION_BATCH);
          }}
          aria-label="Filtrar por país"
          className="rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-xs font-medium focus:outline-none focus:border-amberOil cursor-pointer"
        >
          {paisesDisponibles.map((p) => (
            <option key={p} value={p}>
              {p === 'Todos' ? 'Todos los países' : p}
            </option>
          ))}
        </select>

        <select
          value={tipo}
          onChange={(e) => {
            setTipo(e.target.value);
            setVisibleCount(FORMACION_BATCH);
          }}
          aria-label="Filtrar por tipo"
          className="rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-xs font-medium focus:outline-none focus:border-amberOil cursor-pointer"
        >
          {TIPOS.map((tp) => (
            <option key={tp} value={tp}>
              {tp === 'Todos' ? 'Tipo: Todos' : tp}
            </option>
          ))}
        </select>

        <select
          value={modalidad}
          onChange={(e) => {
            setModalidad(e.target.value);
            setVisibleCount(FORMACION_BATCH);
          }}
          aria-label="Filtrar por modalidad"
          className="rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-xs font-medium focus:outline-none focus:border-amberOil cursor-pointer"
        >
          {MODALIDADES.map((m) => (
            <option key={m} value={m}>
              {m === 'Todas' ? 'Modalidad: Todas' : m}
            </option>
          ))}
        </select>
      </div>

      {/* Results counter + clear */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-lightMuted dark:text-darkMuted">
        <span>Mostrando {filtered.length} programas</span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1 text-amberOil hover:text-amberOil-hover font-medium transition-colors"
          >
            <RotateCcw className="h-3 w-3" />
            Limpiar filtros
          </button>
        )}
      </div>

      {/* Grid or empty state */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/50 dark:bg-darkBg/50 p-6 text-center space-y-2.5">
          <p className="text-xs sm:text-sm font-medium text-lightText dark:text-darkText">
            No hay programas para esa combinación de filtros.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amberOil/50 bg-amberOil/10 px-3 py-1.5 text-xs font-semibold text-amberOil hover:bg-amberOil/20 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Limpiar filtros
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {visibleItems.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/50 dark:bg-darkBg/50 hover:border-amberOil/60 p-3.5 sm:p-4 flex flex-col h-full gap-2 transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold leading-snug text-lightText dark:text-darkText">
                        {item.institucion}
                      </h3>
                      <div className="text-xs font-medium text-amberOil mt-0.5 truncate">
                        {item.nombre}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full border border-lightBorder dark:border-darkBorder px-2 py-0.5 text-[10px] font-medium text-lightMuted dark:text-darkMuted shrink-0 whitespace-nowrap">
                      <MapPin className="h-2.5 w-2.5 text-amberOil" />
                      {item.pais}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-medium">
                    <span className="rounded-full bg-amberOil/15 text-amberOil px-2 py-0.5">
                      {item.tipo}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-lightBorder dark:border-darkBorder px-2 py-0.5 text-lightMuted dark:text-darkMuted">
                      <Clock className="h-2.5 w-2.5" />
                      {item.duracion}
                    </span>
                    <span className="rounded-full border border-lightBorder dark:border-darkBorder px-2 py-0.5 text-lightMuted dark:text-darkMuted">
                      {item.modalidad}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-lightBorder dark:border-darkBorder px-2 py-0.5 text-lightMuted dark:text-darkMuted">
                      <Wallet className="h-2.5 w-2.5" />
                      {item.costo}
                    </span>
                  </div>

                  <p className="text-xs text-lightMuted dark:text-darkMuted leading-snug line-clamp-1">
                    {item.descripcion}
                  </p>
                </div>

                <div className="mt-auto pt-2 border-t border-lightBorder/60 dark:border-darkBorder/60 flex justify-end">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amberOil hover:text-amberOil-hover transition-colors"
                  >
                    Ver en sitio oficial
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </article>
            ))}
          </div>

          {filtered.length > FORMACION_BATCH && (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1">
              {remaining > 0 && (
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + FORMACION_BATCH)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-4 py-2 text-xs font-semibold hover:border-amberOil hover:text-amberOil transition-colors no-underline"
                >
                  Mostrar más ({remaining} restantes) <ChevronDown className="h-3.5 w-3.5" />
                </button>
              )}
              {visibleCount > FORMACION_BATCH && (
                <button
                  type="button"
                  onClick={() => setVisibleCount(FORMACION_BATCH)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-4 py-2 text-xs font-medium text-lightMuted dark:text-darkMuted hover:border-amberOil hover:text-amberOil transition-colors no-underline"
                >
                  Mostrar menos <ChevronUp className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <p className="text-[11px] text-lightMuted dark:text-darkMuted pt-1 border-t border-lightBorder/60 dark:border-darkBorder/60">
        Directorio de referencia estático. Verificá fechas de inscripción, requisitos y aranceles
        vigentes en cada sitio oficial.
      </p>
    </section>
  );
}
