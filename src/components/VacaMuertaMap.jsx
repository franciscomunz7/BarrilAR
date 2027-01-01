import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin } from 'lucide-react';

const ZONES = [
  {
    id: 'neuquen',
    province: 'Neuquén',
    level: 'Núcleo / Principal',
    levelColor: '#F59E0B',
    badgeBg: 'rgba(245,158,11,0.18)',
    badgeText: '#92400E',
    center: [-38.35, -68.92],
    radius: 68000,
    focus: 'Shale Oil & Shale Gas (alta productividad)',
    activity: 'Concentra ~85% del shale argentino, la mayor densidad de equipos de perforación y más de 1.500 etapas de fractura mensuales.',
    detail:
      'Bloques núcleo: Loma Campana, Añelo, La Amarga Chica, Bandurria Sur, Bajada del Palo Oeste, Mata Mora Norte y Fortín de Piedra.',
    infra: 'Cabecera de Oldelval, OTASA, Vaca Muerta Norte y Gasoducto Perito Moreno (ex GPNK).',
  },
  {
    id: 'rio-negro',
    province: 'Río Negro',
    level: 'Expansión / Intermedia',
    levelColor: '#F97316',
    badgeBg: 'rgba(249,115,22,0.18)',
    badgeText: '#9A3412',
    center: [-39.12, -67.15],
    radius: 56000,
    focus: 'Shale Oil, Gas & Corredor de Evacuación',
    activity: 'Actividad intermedia en crecimiento sobre el borde sudeste de la cuenca y rol central como corredor exportador hacia el Atlántico.',
    detail:
      'Proyectos y áreas de extensión: Confluencia Norte, Confluencia Sur, Cinco Saltos Norte y bloques fronterizos con Neuquén.',
    infra: 'Traza de Oldelval Duplicar, Vaca Muerta Oil Sur (VMOS) y futura terminal de exportación Punta Colorada.',
  },
  {
    id: 'mendoza-sur',
    province: 'Mendoza (Sur)',
    level: 'Piloto / Expansión',
    levelColor: '#FBBF24',
    badgeBg: 'rgba(251,191,36,0.2)',
    badgeText: '#854D0E',
    center: [-36.68, -69.25],
    radius: 48000,
    focus: 'Pilotos de Shale Oil & Convencional',
    activity: 'Zona limitada en etapa piloto: menor cantidad de pozos horizontales y mayor profundidad/complejidad geológica frente al núcleo neuquino.',
    detail:
      'Lengua mendocina de Vaca Muerta (Malargüe / Pata Mora). Delimitada por los bloques Paso de las Bardas Norte, CN VII A y áreas convencionales de Cerro Fortunoso.',
    infra: 'Conectada al circuito de refino Luján de Cuyo y corredores troncales hacia el sur de la cuenca.',
  },
  {
    id: 'la-pampa',
    province: 'La Pampa',
    level: 'Exploración / Periférica',
    levelColor: '#CBD5E1',
    badgeBg: 'rgba(148,163,184,0.24)',
    badgeText: '#334155',
    center: [-37.82, -67.55],
    radius: 38000,
    focus: 'Exploración Periférica & Convencional',
    activity: 'Actividad reducida en el margen oriental de la formación: menor espesor útil de roca madre, orientada a evaluación exploratoria y recuperación secundaria convencional.',
    detail:
      'Zona delimitada por 25 de Mayo, El Medanito y Jagüel de los Machos. Funciona como borde geográfico este de la Cuenca Neuquina con potencial selectivo de borde.',
    infra: 'Proximidad inmediata a oleoductos troncales que evacuan crudo hacia Bahía Blanca y Punta Colorada.',
  },
];

const OSM_TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

export default function VacaMuertaMap({ isDark = true }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const isMobile = window.innerWidth < 640;
    const map = L.map(containerRef.current, {
      center: [-38.1, -68.4],
      zoom: isMobile ? 5.6 : 6.4,
      scrollWheelZoom: false,
      attributionControl: true,
      zoomControl: false,
    });

    L.control.zoom({ position: isMobile ? 'bottomright' : 'topleft' }).addTo(map);

    const tiles = L.tileLayer(OSM_TILES, {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
      maxZoom: 18,
    }).addTo(map);

    ZONES.forEach((z) => {
      const circle = L.circle(z.center, {
        radius: z.radius,
        color: z.id === 'la-pampa' ? '#E2E8F0' : z.levelColor,
        weight: z.id === 'neuquen' ? 2.5 : 1.8,
        dashArray: z.id === 'la-pampa' ? '5 4' : undefined,
        fillColor: z.levelColor,
        fillOpacity: z.id === 'neuquen' ? 0.36 : z.id === 'rio-negro' ? 0.28 : z.id === 'mendoza-sur' ? 0.24 : 0.16,
      }).addTo(map);

      const marker = L.circleMarker(z.center, {
        radius: z.id === 'neuquen' ? 8 : 6,
        color: z.id === 'la-pampa' ? '#0B0D10' : '#FFFFFF',
        weight: 1.8,
        fillColor: z.levelColor,
        fillOpacity: 1,
      }).addTo(map);

      const popupHtml = `
        <div style="min-width:210px;max-width:265px;font-family:Inter,system-ui,sans-serif;line-height:1.42;color:#0F172A">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px">
            <strong style="font-size:13px">${z.province}</strong>
            <span style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:9999px;background:${z.badgeBg};color:${z.badgeText};white-space:nowrap">${z.level}</span>
          </div>
          <div style="font-size:11px;font-weight:600;margin-bottom:4px;color:#1E293B">${z.focus}</div>
          <div style="font-size:11px;color:#334155;margin-bottom:5px">${z.activity}</div>
          <div style="font-size:10.5px;color:#475569;margin-bottom:5px">${z.detail}</div>
          <div style="font-size:10px;color:#475569;border-top:1px solid rgba(148,163,184,0.35);padding-top:4px">${z.infra}</div>
        </div>
      `;

      const popupOpts = isMobile
        ? {
            autoPanPaddingTopLeft: L.point(16, 16),
            autoPanPaddingBottomRight: L.point(16, 56),
          }
        : {};

      circle.bindTooltip(`<strong>${z.province}</strong> · ${z.level}`, { sticky: true });
      circle.bindPopup(popupHtml, popupOpts);
      marker.bindPopup(popupHtml, popupOpts);
    });

    mapRef.current = map;
    tileRef.current = tiles;

    return () => {
      map.remove();
      mapRef.current = null;
      tileRef.current = null;
    };
  }, []);

  // Toggle pure monochrome CSS filter on OSM tile pane only (keeps amber/orange/white markers true color)
  useEffect(() => {
    const pane = mapRef.current?.getPane('tilePane');
    if (!pane) return;
    pane.classList.toggle('barrilar-dark-tiles', isDark);
    pane.classList.toggle('barrilar-light-tiles', !isDark);
  }, [isDark]);

  return (
    <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-amberOil shrink-0" />
            <h2 className="text-[15px] sm:text-base font-semibold">Mapa interactivo: Cuenca Neuquina & Vaca Muerta</h2>
          </div>
          <p className="text-xs text-lightMuted dark:text-darkMuted">
            Tocá o pasá el mouse sobre cada provincia para ver su nivel de actividad, bloques delimitantes e infraestructura
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-medium text-lightMuted dark:text-darkMuted">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" /> Núcleo
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F97316]" /> Expansión
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FBBF24]" /> Piloto / Sur
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#CBD5E1] border border-slate-400" /> Periférica
          </span>
        </div>
      </div>

      <div
        ref={containerRef}
        className="w-full h-[300px] sm:h-[360px] rounded-xl overflow-hidden border border-lightBorder dark:border-darkBorder relative z-0 bg-[#111318] dark:bg-[#0B0D10]"
      />

      <p className="text-[10px] leading-snug sm:text-xs text-lightMuted dark:text-darkMuted">
        * Las delimitaciones, polígonos y referencias son orientativas según información pública del sector (Secretaría de Energía de la Nación / IAPG).
      </p>
    </section>
  );
}
