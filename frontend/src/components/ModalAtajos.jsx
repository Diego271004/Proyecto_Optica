import { X, Keyboard } from 'lucide-react';

import { useTeclaEscape } from '../hooks/useTeclaEscape';
import { cerrarAlPulsarFondo } from '../utils/modal';
/** Ventana de ayuda con los atajos de teclado. `atajos` es una lista de [módulo, tecla]. */
export default function ModalAtajos({ atajos, onCerrar }) {
  useTeclaEscape(true, onCerrar);

  return (
    <div className="fixed inset-0 z-50 bg-brand-fixed/55 flex items-center justify-center p-4" onMouseDown={cerrarAlPulsarFondo(onCerrar)}>
      <div className="bg-surface rounded-xl shadow-lg border border-gray-200 max-w-md w-full p-6 text-left">
        <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Keyboard className="w-5 h-5 text-brand" />
            <h3 className="text-base font-bold text-ink">Atajos de teclado</h3>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar ayuda"
            className="text-gray-400 hover:text-gray-600 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 text-sm">
          {atajos.map(([modulo, tecla]) => (
            <div key={tecla} className="flex justify-between items-center p-2 rounded bg-gray-50 border border-gray-100">
              <span className="font-medium text-ink">{modulo}</span>
              <span className="font-mono text-xs bg-surface border border-field px-2 py-0.5 rounded font-bold text-brand">
                {tecla}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-6 text-right">
          <button
            type="button"
            onClick={onCerrar}
            className="h-10 px-5 bg-brand-solid hover:bg-brand-solid-hover text-on-brand font-semibold rounded-lg text-xs transition cursor-pointer"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}
