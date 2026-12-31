import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin } from 'lucide-react';

const ZONES = [
  {
    id: 'neuquen',
    province: 'Neuquén',
    level: 'Núcleo / Principal',
    levelColor: '#D4A14E',
    center: [-38.35, -68.92],
    radius: 68000,
    focus: 'Shale Oil & Shale Gas',
    detail:
      'Concentra la mayor parte de la producción no convencional del país. Bloques referentes: Loma Campana, Añelo, La Amarga Chica, Bandurria Sur, Bajada del Palo Oeste y Fortín de Piedra.',
    infra: 'Cabecera de Oldelval, OTASA y Gasoducto Perito Moreno (ex GPNK).',
  },
  {
    id: 'rio-negro',
    province: 'Río Negro',
    level: 'Expansión / Intermedia',
    levelColor: '#10B981',
    center: [-39.12, -67.15],
    radius: 56000,
    focus: 'Shale Oil, Gas & Evacuación',
    detail:
      'Área en expansión sobre el flanco sudeste de la Cuenca Neuquina y corredor estratégico de transporte hacia la costa atlántica.',
    infra: 'Traza de Oldelval Duplicar, Vaca Muerta Oil Sur (VMOS) y futura terminal Punta Colorada.',
  },
  {
    id: 'mendoza-sur',
    province: 'Mendoza (Sur)',
    level: 'Expansión / Intermedia',
    levelColor: '#38BDF8',
    center: [-36.68, -69.25],
    radius: 48000,
    focus: 'Shale Oil & Convencional',
    detail:
      'Lengua mendocina de Vaca Muerta (Malargüe / Pata Mora). Proyectos piloto no convencionales junto con yacimientos convencionales históricos.',
    infra: 'Conectada al circuito de Luján de Cuyo y corredores troncales de evacuación.',
  },
  {
    id: 'la-pampa',
    province: 'La Pampa',
    level: 'Exploración / Periférica',
    levelColor: '#94A3B8',
    center: [-37.82, -67.55],
    radius: 38000,
    focus: 'Exploración & Convencional',
    detail:
      'Borde oriental de la Cuenca Neuquina (zona 25 de Mayo / El Medanito). Actividad centrada en convencional y evaluación periférica.',
    infra: 'Proximidad a ductos de evacuación de la cuenca hacia el Atlántico.',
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
    });

    const tiles = L.tileLayer(OSM_TILES, {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
      maxZoom: 18,
    }).addTo(map);

    ZONES.forEach((z) => {
      const circle = L.circle(z.center, {
        radius: z.radius,
        color: z.levelColor,
        weight: 2,
        fillColor: z.levelColor,
        fillOpacity: z.id === 'neuquen' ? 0.34 : z.id === 'la-pampa' ? 0.18 : 0.25,
      }).addTo(map);

      const marker = L.circleMarker(z.center, {
        radius: z.id === 'neuquen' ? 8 : 6,
        color: '#0B0D10',
        weight: 1.5,
        fillColor: z.levelColor,
        fillOpacity: 1,
      }).addTo(map);

      const popupHtml = `
        <div style="min-width:210px;max-width:260px;font-family:Inter,system-ui,sans-serif;line-height:1.4;color:#0F172A">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px">
            <strong style="font-size:13px">${z.province}</strong>
            <span style="font-size:10px;font-weight:700;padding:2px 6px;border-radius:9999px;background:${z.levelColor}26;color:${z.id === 'neuquen' ? '#9A6B16' : z.id === 'rio-negro' ? '#047857' : z.id === 'mendoza-sur' ? '#0369A1' : '#334155'}">${z.level}</span>
          </div>
          <div style="font-size:11px;font-weight:600;margin-bottom:4px;opacity:0.9">${z.focus}</div>
          <div style="font-size:11px;opacity:0.85;margin-bottom:4px">${z.detail}</div>
          <div style="font-size:10px;opacity:0.75;border-top:1px solid rgba(148,163,184,0.35);padding-top:4px">${z.infra}</div>
        </div>
      `;

      circle.bindTooltip(`<strong>${z.province}</strong> · ${z.level}`, { sticky: true });
      circle.bindPopup(popupHtml);
      marker.bindPopup(popupHtml);
    });

    mapRef.current = map;
    tileRef.current = tiles;

    return () => {
      map.remove();
      mapRef.current = null;
      tileRef.current = null;
    };
  }, []);

  // Toggle dark visual filter cleanly on OSM tile pane only (keeps markers & popups in true brand colors)
  useEffect(() => {
    const pane = mapRef.current?.getPane('tilePane');
    if (!pane) return;
    if (isDark) pane.classList.add('barrilar-dark-tiles');
    else pane.classList.remove('barrilar-dark-tiles');
  }, [isDark]);

  return (
    <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-amberOil" />
            <h2 className="text-base font-semibold">Mapa interactivo: Cuenca Neuquina & Vaca Muerta</h2>
          </div>
          <p className="text-xs text-lightMuted dark:text-darkMuted">
            Tocá o pasá el mouse sobre cada provincia para ver su nivel de actividad, bloques referentes e infraestructura
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-medium text-lightMuted dark:text-darkMuted">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#D4A14E]" /> Núcleo
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" /> Expansión
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#38BDF8]" /> Piloto / Sur
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#94A3B8]" /> Periférica
          </span>
        </div>
      </div>

      <div
        ref={containerRef}
        className="w-full h-[300px] sm:h-[360px] rounded-xl overflow-hidden border border-lightBorder dark:border-darkBorder relative z-0"
      />

      <p className="text-[11px] text-lightMuted dark:text-darkMuted">
        * Las áreas y referencias son orientativas según información pública del sector (Secretaría de Energía de la Nación / IAPG).
      </p>
    </section>
  );
}
