import { Moon, ALargeSmall, Minus, Plus } from 'lucide-react';
import {
  useAjustesVisuales,
  alternarModoOscuro,
  alternarTextoGrande,
  aumentarTexto,
  reducirTexto,
  restablecerTexto,
} from '../utils/ajustesVisuales';

/**
 * Controles de accesibilidad visual de SIGEO fuera del sistema (dentro del sistema está PanelAccesibilidad).
 * variante:
 *  - "menu": filas con texto visible, para el menú «Más opciones» del móvil.
 *  - "login": botones con texto sobre la superficie del inicio de sesión.
 *  - "landing": panel de la landing pública con tamaño de texto graduado.
 */
export default function AjustesVisuales({ variante = 'login' }) {
  const { oscuro, textoGrande, nivelTexto } = useAjustesVisuales();

  if (variante === 'landing') {
    const fila =
      'w-full text-left px-3 py-2.5 rounded-lg flex items-center gap-3 text-sm font-medium text-ink hover:bg-tint transition min-h-[44px]';
    const paso =
      'min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-md border text-xs font-semibold transition ' +
      'border-field text-ink hover:bg-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
    const activo = 'bg-brand-solid text-on-brand border-brand-solid';
    return (
      <div className="flex flex-col gap-1">
        <button
          type="button"
          role="switch"
          aria-checked={oscuro}
          onClick={alternarModoOscuro}
          className={fila}
        >
          <Moon className="w-4 h-4 text-brand" aria-hidden="true" />
          <span className="flex-1">Modo oscuro</span>
          <span className="text-xs text-muted">{oscuro ? 'Activado' : 'Desactivado'}</span>
        </button>

        <div className="px-3 py-2.5 rounded-lg flex flex-col gap-2 text-sm font-medium text-ink">
          <span className="flex items-center gap-3">
            <ALargeSmall className="w-4 h-4 text-brand" aria-hidden="true" />
            <span className="flex-1">Tamaño del texto</span>
            <span className="text-xs text-muted" aria-live="polite">
              {nivelTexto === 'grande' ? 'Grande' : nivelTexto === 'reducido' ? 'Reducido' : 'Normal'}
            </span>
          </span>
          <div className="flex items-center gap-2" role="group" aria-label="Tamaño del texto">
            <button
              type="button"
              className={`${paso} ${nivelTexto === 'reducido' ? activo : ''}`}
              onClick={reducirTexto}
              disabled={nivelTexto === 'reducido'}
              aria-label="Reducir el tamaño del texto"
              title="Reducir el tamaño del texto"
            >
              <Minus className="w-4 h-4" aria-hidden="true" />
              <span className="sr-only">A−</span>
            </button>
            <button
              type="button"
              className={`${paso} flex-1 ${nivelTexto === 'normal' ? activo : ''}`}
              onClick={restablecerTexto}
              aria-pressed={nivelTexto === 'normal'}
            >
              Normal
            </button>
            <button
              type="button"
              className={`${paso} ${nivelTexto === 'grande' ? activo : ''}`}
              onClick={aumentarTexto}
              disabled={nivelTexto === 'grande'}
              aria-label="Aumentar el tamaño del texto"
              title="Aumentar el tamaño del texto"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span className="sr-only">A+</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (variante === 'menu') {
    const fila =
      'w-full text-left px-3 py-3 rounded-lg flex items-center gap-3 text-sm font-medium text-ink hover:bg-tint transition min-h-[44px]';
    return (
      <>
        <button type="button" role="switch" aria-checked={oscuro} onClick={alternarModoOscuro} className={fila}>
          <Moon className="w-4 h-4 text-brand" aria-hidden="true" />
          <span className="flex-1">Modo oscuro</span>
          <span className="text-xs text-muted">{oscuro ? 'Activado' : 'Desactivado'}</span>
        </button>
        <button type="button" aria-pressed={textoGrande} onClick={alternarTextoGrande} className={fila}>
          <ALargeSmall className="w-4 h-4 text-brand" aria-hidden="true" />
          <span className="flex-1">Texto grande</span>
          <span className="text-xs text-muted">{textoGrande ? 'Activado' : 'Desactivado'}</span>
        </button>
      </>
    );
  }

  if (variante === 'login') {
    const boton = (activo) =>
      `min-h-[44px] px-3 rounded-full border text-xs font-medium flex items-center gap-1.5 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
        activo ? 'bg-tint border-brand text-brand' : 'bg-surface border-line text-muted hover:border-field hover:bg-tint'
      }`;
    return (
      <>
        <button type="button" role="switch" aria-checked={oscuro} onClick={alternarModoOscuro} className={boton(oscuro)}>
          <Moon className="w-4 h-4" aria-hidden="true" />
          <span>Modo oscuro</span>
        </button>
        <button type="button" aria-pressed={textoGrande} onClick={alternarTextoGrande} className={boton(textoGrande)}>
          <ALargeSmall className="w-4 h-4" aria-hidden="true" />
          <span>Texto grande</span>
        </button>
      </>
    );
  }

  return null;
}
