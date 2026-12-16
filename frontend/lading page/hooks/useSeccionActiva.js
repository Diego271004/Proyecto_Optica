import { useEffect, useState } from 'react';

const movimientoReducido = () =>
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Desplaza a una sección, actualiza la URL y mueve el foco (navegación por anclas). */
export function irASeccion(id, { historial = true, enfocar = true } = {}) {
  const destino = document.getElementById(id);
  if (!destino) return;
  if (historial) {
    const url = id === 'inicio' ? '#/' : `#/?seccion=${encodeURIComponent(id)}`;
    if (window.location.hash !== url) window.history.pushState(null, '', url);
  }
  destino.scrollIntoView({ block: 'start', behavior: movimientoReducido() ? 'auto' : 'smooth' });
  if (enfocar) destino.focus({ preventScroll: true });
}

function seccionDeLaUrl() {
  if (!window.location.hash.startsWith('#/')) return null;
  const consulta = window.location.hash.split('?')[1] || '';
  return new URLSearchParams(consulta).get('seccion');
}

/**
 * Indicador de sección activa durante el scroll y resolución de `#/?seccion=`.
 * Usa un solo listener de scroll con requestAnimationFrame.
 */
export default function useSeccionActiva() {
  const [activa, setActiva] = useState('inicio');

  useEffect(() => {
    let cuadro = 0;
    const secciones = () => [...document.querySelectorAll('[data-seccion]')];

    const actualizar = () => {
      const lista = secciones();
      if (!lista.length) return;
      const cabecera = document.querySelector('.lp-cabecera');
      const limite = (cabecera?.getBoundingClientRect().height || 72) + 48;
      let actual = lista[0].id;
      for (const seccion of lista) {
        if (seccion.getBoundingClientRect().top <= limite) actual = seccion.id;
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        actual = lista[lista.length - 1].id;
      }
      setActiva(actual);
    };

    const alDesplazar = () => {
      cancelAnimationFrame(cuadro);
      cuadro = requestAnimationFrame(actualizar);
    };

    const resolverAncla = () => {
      const id = seccionDeLaUrl();
      if (id) {
        requestAnimationFrame(() => irASeccion(id, { historial: false }));
      } else if (window.location.hash === '#/' || window.location.hash === '') {
        window.scrollTo({ top: 0, behavior: movimientoReducido() ? 'auto' : 'smooth' });
      }
      actualizar();
    };

    window.addEventListener('scroll', alDesplazar, { passive: true });
    window.addEventListener('resize', alDesplazar);
    window.addEventListener('hashchange', resolverAncla);
    window.addEventListener('popstate', resolverAncla);

    const inicial = requestAnimationFrame(resolverAncla);
    actualizar();

    return () => {
      cancelAnimationFrame(cuadro);
      cancelAnimationFrame(inicial);
      window.removeEventListener('scroll', alDesplazar);
      window.removeEventListener('resize', alDesplazar);
      window.removeEventListener('hashchange', resolverAncla);
      window.removeEventListener('popstate', resolverAncla);
    };
  }, []);

  return activa;
}
