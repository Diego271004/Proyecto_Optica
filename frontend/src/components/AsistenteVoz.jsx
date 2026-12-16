import { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, X } from 'lucide-react';
import { useAjustesVisuales, alternarModoOscuro, aumentarTexto, restablecerTexto } from '../utils/ajustesVisuales';
import { escuchar, hablar, reconocimientoDisponible } from '../utils/voz';
import { interpretarComando, AYUDA_VOZ } from '../utils/comandosVoz';
import { esRutaPermitida } from '../routes/roleRoutes';

/**
 * Micrófono flotante para dar órdenes hablando (se activa en Accesibilidad → Comandos por voz).
 * Se pulsa el botón o la tecla F8, se dice la orden y el sistema responde en pantalla y,
 * si la lectura en voz alta está activa, también hablando.
 */
export default function AsistenteVoz({ rol, onNavegar, onNuevaVenta, onBuscarCliente }) {
  const { comandosVoz } = useAjustesVisuales();
  const [escuchando, setEscuchando] = useState(false);
  const [mensaje, setMensaje] = useState(null); // { dicho, respuesta, error }
  const detener = useRef(null);

  const responder = useCallback((respuesta, dicho, error = false) => {
    setMensaje({ dicho, respuesta, error });
    hablar(respuesta);
  }, []);

  const ejecutar = useCallback((dicho) => {
    const orden = interpretarComando(dicho);
    if (!orden) return responder('No entendí la orden. Diga «ayuda» para escuchar lo que puede decir.', dicho, true);
    switch (orden.tipo) {
      case 'ayuda':
        setMensaje({ dicho, respuesta: AYUDA_VOZ });
        hablar(AYUDA_VOZ, { forzar: true });
        return;
      case 'navegar':
        if (!esRutaPermitida(rol, orden.vista)) return responder(`Su usuario no tiene acceso a ${orden.nombre}.`, dicho, true);
        onNavegar(orden.vista);
        return responder(`Abriendo ${orden.nombre}.`, dicho);
      case 'nuevaVenta':
        onNuevaVenta();
        return responder('Abriendo una nueva venta.', dicho);
      case 'buscarCliente':
        onBuscarCliente(orden.criterio);
        return responder(`Buscando al cliente ${orden.criterio}.`, dicho);
      case 'modoOscuro':
        alternarModoOscuro();
        return responder('Cambié el modo de color.', dicho);
      case 'textoMas':
        aumentarTexto();
        return responder('Agrandé el texto.', dicho);
      case 'textoMenos':
        restablecerTexto();
        return responder('Dejé el texto en tamaño normal.', dicho);
      default:
        return responder('No entendí la orden.', dicho, true);
    }
  }, [rol, onNavegar, onNuevaVenta, onBuscarCliente, responder]);

  const alternarEscucha = useCallback(() => {
    if (escuchando) {
      detener.current?.();
      return;
    }
    setMensaje(null);
    setEscuchando(true);
    detener.current = escuchar({
      onTexto: ejecutar,
      onError: (error) => responder(error, null, true),
      onFin: () => setEscuchando(false),
    });
  }, [escuchando, ejecutar, responder]);

  // Tecla F8: empezar o detener la escucha
  useEffect(() => {
    if (!comandosVoz || !reconocimientoDisponible) return undefined;
    const alTeclear = (e) => {
      if (e.key === 'F8') {
        e.preventDefault();
        alternarEscucha();
      }
    };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [comandosVoz, alternarEscucha]);

  // El mensaje se oculta solo después de unos segundos
  useEffect(() => {
    if (!mensaje) return undefined;
    const t = setTimeout(() => setMensaje(null), mensaje.respuesta === AYUDA_VOZ ? 15000 : 6000);
    return () => clearTimeout(t);
  }, [mensaje]);

  // Al desactivar los comandos se corta cualquier escucha en curso
  useEffect(() => () => detener.current?.(), []);

  if (!comandosVoz || !reconocimientoDisponible) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[90] flex flex-col items-end gap-3">
      {(escuchando || mensaje) && (
        <div
          role="status"
          aria-live="polite"
          className={`max-w-xs rounded-2xl border bg-surface px-4 py-3 text-sm shadow-xl ${mensaje?.error ? 'border-danger-line' : 'border-accent-line'}`}
        >
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              {escuchando && !mensaje && <p className="font-semibold text-ink">Escuchando… diga su orden</p>}
              {mensaje?.dicho && <p className="text-xs text-muted">Usted dijo: «{mensaje.dicho}»</p>}
              {mensaje && <p className={`mt-0.5 font-semibold ${mensaje.error ? 'text-danger' : 'text-ink'}`}>{mensaje.respuesta}</p>}
            </div>
            {mensaje && (
              <button type="button" aria-label="Cerrar mensaje" onClick={() => setMensaje(null)} className="rounded-md p-1 text-muted hover:bg-surface2">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={alternarEscucha}
        aria-pressed={escuchando}
        aria-label={escuchando ? 'Detener la escucha (F8)' : 'Dar una orden por voz (F8)'}
        title={escuchando ? 'Detener la escucha (F8)' : 'Dar una orden por voz (F8)'}
        className={`relative flex h-14 w-14 items-center justify-center rounded-full shadow-lg transition cursor-pointer ${
          escuchando ? 'bg-danger-solid text-white' : 'bg-accent-solid text-on-accent hover:bg-accent-solid-hover'
        }`}
      >
        {escuchando && <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-full bg-danger-solid/40" />}
        <Mic className="relative h-6 w-6" aria-hidden="true" />
      </button>
    </div>
  );
}
