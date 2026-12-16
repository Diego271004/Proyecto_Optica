import { useEffect } from 'react';

/** Scroll nativo; solo se actualizan escenas visibles, sin un bucle permanente. */
export default function useMovimientoRoma(ref) {
  useEffect(() => {
    const raiz = ref.current;
    if (!raiz) return;
    const preferencia = window.matchMedia('(prefers-reduced-motion: reduce)');
    const escenas = [...raiz.querySelectorAll('[data-escena]')];
    let cuadro = 0;
    const calcular = () => {
      cuadro = 0;
      raiz.classList.toggle('roma-desplazada', window.scrollY > 32);
      for (const escena of escenas) {
        const { top, height } = escena.getBoundingClientRect();
        if (top > window.innerHeight || top + height < 0) continue;
        const p = preferencia.matches ? 0 : Math.max(-1, Math.min(1, (window.innerHeight * .5 - top - height * .5) / window.innerHeight));
        escena.style.setProperty('--recorrido', p.toFixed(4));
      }
    };
    const solicitar = () => { if (!cuadro) cuadro = requestAnimationFrame(calcular); };
    const observador = new IntersectionObserver((entradas) => {
      for (const entrada of entradas) {
        entrada.target.classList.toggle('roma-activa', entrada.isIntersecting);
        if (entrada.isIntersecting) entrada.target.classList.add('roma-vista');
      }
    }, { threshold: .12 });
    escenas.forEach((escena) => observador.observe(escena));
    let primera = true;
    try {
      primera = sessionStorage.getItem('roma_intro_vista') !== 'si';
      sessionStorage.setItem('roma_intro_vista', 'si');
    } catch { /* La página sigue operativa sin almacenamiento. */ }
    if (primera && !preferencia.matches) raiz.classList.add('roma-entrada');
    const reducir = () => {
      if (preferencia.matches) {
        raiz.classList.remove('roma-entrada');
        escenas.forEach((escena) => escena.style.setProperty('--recorrido', '0'));
      }
      solicitar();
    };
    window.addEventListener('scroll', solicitar, { passive: true });
    window.addEventListener('resize', solicitar);
    preferencia.addEventListener('change', reducir);
    calcular();
    return () => {
      cancelAnimationFrame(cuadro);
      observador.disconnect();
      window.removeEventListener('scroll', solicitar);
      window.removeEventListener('resize', solicitar);
      preferencia.removeEventListener('change', reducir);
    };
  }, [ref]);
}
