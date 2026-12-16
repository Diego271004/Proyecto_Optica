import { useEffect, useRef, useState } from 'react';
import { Accessibility, ALargeSmall, Mic, Minus, Moon, MousePointer2, Pause, Plus, Volume2, X } from 'lucide-react';
import {
  useAjustesVisuales,
  alternarModoOscuro,
  alternarInterruptor,
  aumentarTexto,
  reducirTexto,
  restablecerTexto,
} from '../utils/ajustesVisuales';
import { hablar, vozDisponible, reconocimientoDisponible } from '../utils/voz';

/**
 * Panel de accesibilidad de la cabecera (botón ♿): reúne en un solo lugar lo que cada
 * trabajadora puede ajustar según lo que necesite. Las opciones se guardan en este navegador.
 */
export default function PanelAccesibilidad() {
  const ajustes = useAjustesVisuales();
  const [abierto, setAbierto] = useState(false);
  const contenedor = useRef(null);
  const boton = useRef(null);

  // Se cierra con Esc o al pulsar fuera, y el foco vuelve al botón.
  useEffect(() => {
    if (!abierto) return undefined;
    const alPulsar = (e) => {
      if (!contenedor.current?.contains(e.target)) setAbierto(false);
    };
    const alTeclear = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setAbierto(false);
        boton.current?.focus();
      }
    };
    document.addEventListener('mousedown', alPulsar);
    document.addEventListener('keydown', alTeclear, true);
    return () => {
      document.removeEventListener('mousedown', alPulsar);
      document.removeEventListener('keydown', alTeclear, true);
    };
  }, [abierto]);

  const alternarVoz = () => {
    alternarInterruptor('vozActiva');
    // Confirma en voz alta al activar (se fuerza porque el estado recién cambia).
    if (!ajustes.vozActiva) hablar('Lectura en voz alta activada.', { forzar: true });
  };

  const tamano = { grande: 'Grande', reducido: 'Reducido' }[ajustes.nivelTexto] || 'Normal';

  return (
    <div ref={contenedor} className="sigeo-panel-acc relative">
      <button
        ref={boton}
        type="button"
        aria-expanded={abierto}
        aria-haspopup="dialog"
        aria-label="Accesibilidad"
        title="Accesibilidad: texto, colores, cursor y voz"
        onClick={() => setAbierto((v) => !v)}
        className={`flex min-h-[44px] items-center gap-2 px-3 text-sm font-semibold transition cursor-pointer ${
          abierto ? 'bg-white/25 text-white' : 'text-blue-100 hover:bg-white/10'
        }`}
      >
        <Accessibility className="h-5 w-5" aria-hidden="true" />
        <span className="hidden lg:inline">Accesibilidad</span>
      </button>

      {abierto && (
        <section
          role="dialog"
          aria-label="Opciones de accesibilidad"
          className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl border border-line bg-surface p-3 text-left text-ink shadow-2xl"
        >
          <div className="mb-2 flex items-center justify-between px-2">
            <h2 className="text-base font-bold text-ink">Accesibilidad</h2>
            <button type="button" aria-label="Cerrar" onClick={() => setAbierto(false)} className="flex h-9 w-9 items-center justify-center text-muted hover:bg-surface2">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <p className="sigeo-etiqueta px-2 pb-1 pt-2">Ver mejor</p>
          <Interruptor icono={Moon} titulo="Modo oscuro" detalle="Fondo oscuro, cansa menos la vista." activo={ajustes.oscuro} onCambiar={alternarModoOscuro} />

          <div className="px-2 py-2.5">
            <div className="flex items-center gap-3">
              <ALargeSmall className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
              <span className="flex-1 text-sm font-semibold">Tamaño del texto</span>
              <span className="text-xs text-muted" aria-live="polite">{tamano}</span>
            </div>
            <div className="mt-2 flex gap-2 pl-8" role="group" aria-label="Tamaño del texto">
              <PasoTexto onClick={reducirTexto} desactivado={ajustes.nivelTexto === 'reducido'} etiqueta="Reducir el texto"><Minus className="h-4 w-4" aria-hidden="true" /></PasoTexto>
              <PasoTexto onClick={restablecerTexto} activo={ajustes.nivelTexto === 'normal'} etiqueta="Texto normal" ancho>Normal</PasoTexto>
              <PasoTexto onClick={aumentarTexto} desactivado={ajustes.nivelTexto === 'grande'} etiqueta="Agrandar el texto"><Plus className="h-4 w-4" aria-hidden="true" /></PasoTexto>
            </div>
          </div>

          <Interruptor icono={MousePointer2} titulo="Cursor grande" detalle="Flecha del mouse más grande y fácil de ubicar." activo={ajustes.cursorGrande} onCambiar={() => alternarInterruptor('cursorGrande')} />
          <Interruptor icono={Pause} titulo="Reducir animaciones" detalle="Quita movimientos y efectos de la pantalla." activo={ajustes.reducirMovimiento} onCambiar={() => alternarInterruptor('reducirMovimiento')} />

          <p className="sigeo-etiqueta px-2 pb-1 pt-3">Voz</p>
          {vozDisponible ? (
            <>
              <Interruptor icono={Volume2} titulo="Leer en voz alta" detalle="El sistema lee los avisos, errores y confirmaciones." activo={ajustes.vozActiva} onCambiar={alternarVoz} />
              <div className="pl-10 pb-1">
                <button type="button" onClick={() => hablar('Hola. Así suena la voz del sistema.', { forzar: true })} className="px-3 py-1.5 text-xs font-semibold text-brand hover:bg-tint">
                  Probar la voz
                </button>
              </div>
            </>
          ) : (
            <p className="px-2 py-2 text-xs text-muted">Este navegador no puede leer en voz alta.</p>
          )}
          {reconocimientoDisponible ? (
            <Interruptor icono={Mic} titulo="Comandos por voz" detalle="Muestra un micrófono abajo a la derecha (tecla F8) para dar órdenes hablando." activo={ajustes.comandosVoz} onCambiar={() => alternarInterruptor('comandosVoz')} />
          ) : (
            <p className="px-2 py-2 text-xs text-muted">Los comandos por voz solo funcionan en Google Chrome o Microsoft Edge.</p>
          )}
        </section>
      )}
    </div>
  );
}

function Interruptor({ icono: Icono, titulo, detalle, activo, onCambiar }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      onClick={onCambiar}
      className="flex w-full items-center gap-3 px-2 py-2.5 text-left transition hover:bg-tint cursor-pointer"
    >
      <Icono className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-ink">{titulo}</span>
        <span className="block text-xs text-muted">{detalle}</span>
      </span>
      <span aria-hidden="true" className={`relative h-6 w-11 shrink-0 rounded-full transition ${activo ? 'bg-accent-solid' : 'bg-gray-300'}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${activo ? 'left-[1.375rem]' : 'left-0.5'}`} />
      </span>
    </button>
  );
}

function PasoTexto({ onClick, activo, desactivado, etiqueta, ancho, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={desactivado}
      aria-label={etiqueta}
      aria-pressed={activo || undefined}
      className={`flex h-10 items-center justify-center border text-xs font-semibold transition disabled:opacity-40 ${ancho ? 'flex-1' : 'w-10'} ${
        activo ? 'border-brand-solid bg-brand-solid text-on-brand' : 'border-line text-ink hover:bg-tint'
      }`}
    >
      {children}
    </button>
  );
}
