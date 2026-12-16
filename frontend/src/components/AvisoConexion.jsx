import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { estaSinConexion } from '../services/conmutacion';

/**
 * Aviso de conexión (HU-20 CA-03, RT-02). Aparece si el equipo perdió internet o si ninguna de las
 * dos instancias de la API responde, y recuerda el protocolo de contingencia en cuaderno (RN-15).
 * Desaparece solo cuando vuelve la conexión.
 */
export default function AvisoConexion() {
  const [sinRed, setSinRed] = useState(() => typeof navigator !== 'undefined' && navigator.onLine === false);
  const [sinServidor, setSinServidor] = useState(estaSinConexion);

  useEffect(() => {
    const alCambiar = (e) => setSinServidor(Boolean(e.detail?.sinConexion));
    const enLinea = () => setSinRed(false);
    const fueraDeLinea = () => setSinRed(true);
    window.addEventListener('sigeo:conexion', alCambiar);
    window.addEventListener('online', enLinea);
    window.addEventListener('offline', fueraDeLinea);
    return () => {
      window.removeEventListener('sigeo:conexion', alCambiar);
      window.removeEventListener('online', enLinea);
      window.removeEventListener('offline', fueraDeLinea);
    };
  }, []);

  if (!sinRed && !sinServidor) return null;

  return (
    <div
      role="alert"
      className="fixed inset-x-0 bottom-0 z-[120] flex items-start gap-3 border-t-4 border-danger-line bg-danger-bg px-4 py-3 text-danger shadow-2xl sm:items-center sm:px-6"
    >
      <WifiOff className="mt-0.5 h-6 w-6 shrink-0 sm:mt-0" aria-hidden="true" />
      <p className="text-sm font-semibold leading-snug sm:text-base">
        {sinRed ? 'Sin internet en este equipo.' : 'No hay conexión con el sistema.'}{' '}
        <span className="font-normal">
          Anote las ventas y los cobros en el cuaderno de contingencia con fecha y hora. Al volver la conexión,
          regístrelos en orden marcando «Venta del cuaderno de contingencia».
        </span>
      </p>
    </div>
  );
}
