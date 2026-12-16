import { Volume2 } from 'lucide-react';
import { hablar, vozDisponible } from '../utils/voz';

/** Botón 🔊 que lee en voz alta un texto (el total, el saldo…). Siempre habla al pulsarlo. */
export default function BotonEscuchar({ texto, etiqueta = 'Escuchar', className = '' }) {
  if (!vozDisponible) return null;
  return (
    <button
      type="button"
      onClick={() => hablar(texto, { forzar: true })}
      aria-label={etiqueta}
      title={etiqueta}
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-brand transition hover:bg-tint cursor-pointer ${className}`}
    >
      <Volume2 className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}
