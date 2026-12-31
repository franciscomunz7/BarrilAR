import { useState } from 'react';
import { Mail, Send, X } from 'lucide-react';

export default function ContactModal({ open, onClose }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Sugerencia');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('idle'); // idle | sending | sent | info

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const apiKey = import.meta.env.VITE_WEB3FORMS_KEY;
    if (!apiKey) {
      setStatus('info');
      return;
    }

    setStatus('sending');
    try {
      const resp = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          access_key: apiKey,
          name,
          email,
          subject: `[BarrilAR] ${subject}`,
          message,
        }),
      });
      if (resp.ok) {
        setStatus('sent');
        setName('');
        setEmail('');
        setMessage('');
      } else {
        setStatus('info');
      }
    } catch {
      setStatus('info');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard shadow-2xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-amberOil" />
            <h2 className="text-base font-bold">Contacto</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg inline-flex items-center justify-center border border-lightBorder dark:border-darkBorder hover:border-amberOil"
            aria-label="Cerrar contacto"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {status === 'sent' ? (
          <div className="text-center py-6 space-y-2">
            <p className="text-sm font-semibold text-up">¡Mensaje enviado correctamente!</p>
            <p className="text-xs text-lightMuted dark:text-darkMuted">
              Gracias por escribirnos. Te responderemos a la brevedad.
            </p>
            <button
              type="button"
              onClick={() => {
                setStatus('idle');
                onClose();
              }}
              className="mt-3 rounded-lg bg-amberOil px-4 py-2 text-xs font-semibold text-darkBg"
            >
              Cerrar
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              type="checkbox"
              name="botcheck"
              className="hidden"
              style={{ display: 'none' }}
              tabIndex={-1}
              autoComplete="off"
            />
            <div>
              <label className="block text-[11px] font-medium mb-1">Nombre</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-xs focus:outline-none focus:border-amberOil"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-xs focus:outline-none focus:border-amberOil"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium mb-1">Tipo de consulta</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-xs focus:outline-none focus:border-amberOil"
              >
                <option>Sugerencia</option>
                <option>Reportar dato</option>
                <option>Prensa</option>
                <option>Comercial</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium mb-1">Mensaje</label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-xs focus:outline-none focus:border-amberOil"
              />
            </div>

            {status === 'info' && (
              <p className="rounded-lg bg-amberOil/10 border border-amberOil/30 px-3 py-2 text-[11px] text-amberOil">
                El envío automático aún no tiene configurada la clave de Web3Forms
                (`VITE_WEB3FORMS_KEY`). Podés activar el envío agregando esa variable en Vercel.
              </p>
            )}

            <button
              type="submit"
              disabled={status === 'sending'}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-amberOil hover:bg-amberOil-hover px-4 py-2 text-xs font-semibold text-darkBg transition-colors disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              {status === 'sending' ? 'Enviando…' : 'Enviar mensaje'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
