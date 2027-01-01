import { ShieldAlert, X } from 'lucide-react';

export default function LegalModal({ open, onClose, onOpenContact }) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard shadow-2xl p-5 sm:p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amberOil" />
            <h2 className="text-base font-bold">Uso de Datos y Aviso Legal</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg inline-flex items-center justify-center border border-lightBorder dark:border-darkBorder hover:border-amberOil transition-colors"
            aria-label="Cerrar aviso legal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs leading-relaxed text-lightMuted dark:text-darkMuted">
          <p>
            <strong className="text-lightText dark:text-darkText">Origen público de los datos:</strong>{' '}
            la información recopilada en BarrilAR proviene de fuentes públicas y organismos de
            referencia como la Administración de Información Energética de EE.UU. (EIA), la
            Secretaría de Energía de la Nación (Argentina), el IAPG, la OPEP, la IEA, DolarAPI,
            prensa especializada y feeds RSS públicos.
          </p>
          <p>
            <strong className="text-lightText dark:text-darkText">Carácter informativo y educativo:</strong>{' '}
            todos los datos, gráficos, comparadores y calculadoras tienen fines estrictamente
            informativos y educativos. No constituyen asesoramiento financiero, bursátil, fiscal ni
            recomendación de compra o venta de activos.
          </p>
          <p>
            <strong className="text-lightText dark:text-darkText">Demoras y referencias:</strong>{' '}
            las cotizaciones, tipos de cambio y métricas operativas pueden presentar demoras,
            redondeos o diferencias respecto de valores ejecutables en tiempo real. Verificá
            siempre la información en fuentes oficiales antes de tomar decisiones.
          </p>
          <div className="rounded-xl border border-amberOil/40 bg-amberOil/10 p-3 text-lightText dark:text-darkText">
            <strong>Seguridad y prevención de estafas:</strong> BarrilAR nunca solicita datos
            personales sensibles, dinero, transferencias, tarjetas ni contraseñas. Ningún miembro
            del equipo te contactará para pedirte pagos ni información bancaria.
          </div>
          <p>
            <strong className="text-lightText dark:text-darkText">Correcciones y atribución:</strong>{' '}
            si detectás un error en un dato o deseás solicitar una aclaración de atribución, podés
            escribirnos a través de nuestra sección de{' '}
            <button
              type="button"
              onClick={() => {
                onClose();
                if (onOpenContact) onOpenContact();
              }}
              className="text-amberOil underline underline-offset-2 hover:text-amberOil-hover"
            >
              Contacto
            </button>
            .
          </p>
        </div>

        <div className="pt-2 flex justify-end">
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
