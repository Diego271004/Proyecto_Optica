import { useEffect, useState } from 'react';
import { irASeccion } from '../hooks/useSeccionActiva';
import Icono from './Icono';

/** Botón de regreso al inicio; aparece después del primer pliegue. */
export default function BotonVolverArriba() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let cuadro = 0;
    const calcular = () => {
      cuadro = 0;
      setVisible(window.scrollY > window.innerHeight * 0.9);
    };
    const alDesplazar = () => {
      if (!cuadro) cuadro = requestAnimationFrame(calcular);
    };
    calcular();
    window.addEventListener('scroll', alDesplazar, { passive: true });
    return () => {
      if (cuadro) cancelAnimationFrame(cuadro);
      window.removeEventListener('scroll', alDesplazar);
    };
  }, []);

  return (
    <button
      type="button"
      className={`lp-volver-arriba ${visible ? 'lp-visible' : ''}`}
      aria-label="Volver al inicio de la página"
      tabIndex={visible ? 0 : -1}
      onClick={() => irASeccion('inicio')}
    >
      <Icono nombre="arriba" />
    </button>
  );
}
