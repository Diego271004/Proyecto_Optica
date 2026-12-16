import { useEffect } from 'react';

/**
 * Cierra una ventana emergente con la tecla Esc (control del usuario, ISO 9241-110).
 * `activo` indica si la ventana está abierta; `alPresionar` es lo que debe ocurrir al cerrarla.
 */
export function useTeclaEscape(activo, alPresionar) {
  useEffect(() => {
    if (!activo) return undefined;

    const manejar = (evento) => {
      if (evento.key !== 'Escape') return;
      evento.stopImmediatePropagation();
      alPresionar();
    };

    window.addEventListener('keydown', manejar);
    return () => window.removeEventListener('keydown', manejar);
  }, [activo, alPresionar]);
}
