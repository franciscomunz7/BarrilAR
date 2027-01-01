import { useEffect, useState } from 'react';
import { ShieldAlert, X } from 'lucide-react';

const TABS = [
  { id: 'aviso', label: 'Aviso legal' },
  { id: 'terminos', label: 'Términos y Condiciones' },
  { id: 'privacidad', label: 'Política de Privacidad' },
];

export default function LegalModal({ open, onClose, initialTab = 'aviso' }) {
  const [activeTab, setActiveTab] = useState(initialTab);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab || 'aviso');
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Información legal de BarrilAR"
        className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 pt-4 pb-3 border-b border-lightBorder/70 dark:border-darkBorder/70 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldAlert className="h-4 w-4 text-amberOil shrink-0" />
            <h2 className="text-sm sm:text-base font-bold truncate">Información Legal</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-lg inline-flex items-center justify-center border border-lightBorder dark:border-darkBorder hover:border-amberOil hover:text-amberOil transition-colors shrink-0"
            aria-label="Cerrar aviso legal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 px-4 sm:px-6 py-2.5 border-b border-lightBorder/60 dark:border-darkBorder/60 bg-lightBg/40 dark:bg-darkBg/40 shrink-0">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-amberOil text-darkBg shadow-sm'
                    : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto px-4 sm:px-6 py-4 space-y-3 text-xs sm:text-[13px] leading-relaxed text-pretty text-lightMuted dark:text-darkMuted">
          {activeTab === 'aviso' && (
            <>
              <p>
                <strong className="text-lightText dark:text-darkText">Carácter informativo:</strong>{' '}
                BarrilAR (<code>barrilar.com.ar</code>) es una plataforma digital de consulta,
                análisis y herramientas referenciales sobre energía, minería, mercados y
                oportunidades laborales del sector.
              </p>
              <p>
                <strong className="text-lightText dark:text-darkText">
                  No constituye asesoramiento:
                </strong>{' '}
                Los datos, cotizaciones, indicadores, noticias, comparativas y resultados de los
                simuladores tienen fines exclusivamente informativos y educativos. No constituyen
                asesoramiento financiero, legal, contable, laboral ni recomendación de inversión.
              </p>
              <p>
                <strong className="text-lightText dark:text-darkText">
                  Exactitud y actualizaciones:
                </strong>{' '}
                Los valores de mercado, tipos de cambio, referencias de combustibles y precios de
                commodities pueden presentar demoras, redondeos o variaciones según provincia,
                ciudad, proveedor o estación de servicio. Se recomienda confirmar toda cifra en
                fuentes oficiales antes de tomar decisiones comerciales o financieras.
              </p>
              <p>
                <strong className="text-lightText dark:text-darkText">Enlaces a terceros:</strong>{' '}
                BarrilAR incluye enlaces externos hacia portales oficiales, plataformas de empleo
                (como Jooble), instituciones educativas y medios de comunicación. BarrilAR no
                controla ni es responsable por el contenido, disponibilidad, exactitud o políticas
                de dichos sitios externos, ni implica patrocinio, representación oficial o
                afiliación comercial con las marcas mencionadas.
              </p>
            </>
          )}

          {activeTab === 'terminos' && (
            <>
              <p>
                <strong className="text-lightText dark:text-darkText">Última actualización:</strong>{' '}
                Enero de 2027.
              </p>
              <p>
                <strong className="text-lightText dark:text-darkText">1. Aceptación:</strong> Al
                acceder y utilizar BarrilAR (<code>barrilar.com.ar</code>), el usuario acepta estos
                Términos y Condiciones. Si no está de acuerdo con alguno de sus puntos, debe
                abstenerse de utilizar la plataforma.
              </p>
              <p>
                <strong className="text-lightText dark:text-darkText">2. Uso permitido:</strong> El
                usuario se compromete a hacer un uso lícito y responsable del sitio, sin intentar
                interferir con su funcionamiento, realizar extracciones automatizadas abusivas ni
                utilizar la marca o los contenidos con fines engañosos.
              </p>
              <p>
                <strong className="text-lightText dark:text-darkText">
                  3. Simuladores y herramientas:
                </strong>{' '}
                Las calculadoras y simuladores permiten ingresar valores propios o utilizar valores
                de referencia editables. Los resultados son aproximaciones matemáticas basadas en
                los parámetros cargados y no sustituyen presupuestos, cotizaciones formales ni
                evaluaciones técnicas profesionales.
              </p>
              <p>
                <strong className="text-lightText dark:text-darkText">
                  4. Vacantes y formación:
                </strong>{' '}
                Los avisos laborales y recursos de formación mostrados en la sección Oportunidades
                provienen de integraciones automatizadas y fuentes externas públicas. BarrilAR no
                participa en los procesos de selección, contratación, inscripción ni cobro de cursos
                ofrecidos por terceros.
              </p>
              <p>
                <strong className="text-lightText dark:text-darkText">
                  5. Propiedad intelectual:
                </strong>{' '}
                El diseño, código, estructura, logotipos propios y textos originales de BarrilAR
                pertenecen a la plataforma. Las marcas comerciales, nombres de empresas y contenidos
                enlazados de terceros pertenecen a sus respectivos titulares.
              </p>
              <p>
                <strong className="text-lightText dark:text-darkText">
                  6. Limitación de responsabilidad:
                </strong>{' '}
                BarrilAR se ofrece "tal cual" y "según disponibilidad". No garantiza la
                disponibilidad ininterrumpida del sitio ni se responsabiliza por pérdidas directas
                o indirectas derivadas del uso de la información, simulaciones o enlaces a terceros.
              </p>
              <p>
                <strong className="text-lightText dark:text-darkText">7. Modificaciones:</strong>{' '}
                Estos términos pueden actualizarse en cualquier momento para reflejar cambios en las
                funcionalidades o servicios del sitio. El uso continuado implica la aceptación de la
                versión vigente.
              </p>
            </>
          )}

          {activeTab === 'privacidad' && (
            <>
              <p>
                <strong className="text-lightText dark:text-darkText">Última actualización:</strong>{' '}
                Enero de 2027.
              </p>
              <p>
                <strong className="text-lightText dark:text-darkText">
                  1. Datos que se recopilan:
                </strong>{' '}
                BarrilAR no requiere registro ni creación de cuenta para utilizar sus herramientas
                públicas. Si el usuario utiliza el formulario de contacto (cuando esté disponible),
                solo se tratan los datos que decida enviar voluntariamente (nombre, correo
                electrónico y mensaje) para responder su consulta.
              </p>
              <p>
                <strong className="text-lightText dark:text-darkText">
                  2. Preferencias locales:
                </strong>{' '}
                La plataforma puede utilizar almacenamiento local del navegador (
                <code>localStorage</code>) únicamente para recordar preferencias técnicas de uso
                (como el tema claro/oscuro o la moneda seleccionada), sin identificar personalmente
                al usuario.
              </p>
              <p>
                <strong className="text-lightText dark:text-darkText">
                  3. Analíticas y cookies:
                </strong>{' '}
                El sitio puede emplear métricas técnicas básicas y anónimas de tráfico y rendimiento
                (como las provistas por el servicio de alojamiento o herramientas de analítica web)
                con el fin de mejorar la velocidad y estabilidad de la plataforma.
              </p>
              <p>
                <strong className="text-lightText dark:text-darkText">
                  4. Servicios de terceros:
                </strong>{' '}
                Los enlaces hacia sitios externos (ofertas laborales, portales oficiales, cursos o
                redes) se rigen por las políticas de privacidad de cada plataforma de destino.
              </p>
              <p>
                <strong className="text-lightText dark:text-darkText">
                  5. Conservación y derechos del usuario:
                </strong>{' '}
                Los datos enviados mediante contacto no se venden ni se ceden a terceros con fines
                comerciales. El usuario puede solicitar la actualización o eliminación de cualquier
                consulta enviada escribiendo a través de los canales de contacto disponibles en el
                sitio.
              </p>
              <p>
                <strong className="text-lightText dark:text-darkText">6. Actualizaciones:</strong>{' '}
                Esta política podrá actualizarse si se incorporan nuevas funcionalidades, como
                alertas por correo electrónico o servicios adicionales.
              </p>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-lightBorder/70 dark:border-darkBorder/70 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-amberOil hover:bg-amberOil-hover px-4 py-2 text-xs font-semibold text-darkBg transition-colors"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}
