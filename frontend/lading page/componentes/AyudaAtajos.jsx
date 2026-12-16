import { useEffect, useRef } from 'react';
import Icono from './Icono';

/** Ayuda de atajos en un diálogo nativo (cierre con Esc y devolución del foco). */
export default function AyudaAtajos({ abierta, onCerrar }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;

    if (abierta && !dialogo.open) {
      dialogo.showModal();
    } else if (!abierta && dialogo.open) {
      dialogo.close();
    }
  }, [abierta]);

  return (
    <dialog
      ref={ref}
      className="lp-dialogo"
      aria-labelledby="titulo-atajos"
      onCancel={(e) => {
        e.preventDefault();
        onCerrar();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCerrar();
      }}
      onClose={() => {
        if (abierta) onCerrar();
      }}
    >
      <div className="lp-dialogo-contenido">
        <div className="lp-dialogo-cabeza">
          <span className="lp-dialogo-icono" aria-hidden="true">
            <Icono nombre="teclado" />
          </span>
          <button
            type="button"
            className="lp-dialogo-cerrar"
            aria-label="Cerrar la ayuda de atajos"
            onClick={onCerrar}
          >
            <Icono nombre="cerrar" />
          </button>
        </div>
        <h2 id="titulo-atajos">Atajos de teclado</h2>
        <p>Muévete a tu ritmo, sin soltar el teclado.</p>

        <dl>
          <div>
            <dt>Iniciar sesión</dt>
            <dd>
              <kbd>L</kbd>
            </dd>
          </div>
          <div>
            <dt>Abrir esta ayuda</dt>
            <dd>
              <kbd>?</kbd>
            </dd>
          </div>
          <div>
            <dt>Mover la lupa</dt>
            <dd>
              <kbd>←</kbd> <kbd>→</kbd> <kbd>↑</kbd> <kbd>↓</kbd>
            </dd>
          </div>
          <div>
            <dt>Cerrar esta ventana</dt>
            <dd>
              <kbd>Esc</kbd>
            </dd>
          </div>
        </dl>

        <p className="lp-nota">
          Los atajos de una tecla no actúan cuando escribes en un campo. Puedes
          desactivarlos desde Ajustes.
        </p>
      </div>
    </dialog>
  );
}
