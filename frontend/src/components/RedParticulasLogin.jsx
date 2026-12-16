import { useEffect, useRef } from 'react';

// Una muestra por celda evita concentraciones y deja reconocible la fotografía.
function crearPuntos(ancho, alto, escritorio, movil) {
  const paso = movil ? 88 : escritorio ? 120 : 146;
  const cols = Math.max(2, Math.ceil(ancho / paso));
  const filas = Math.max(2, Math.ceil(alto / paso));
  return Array.from({ length: Math.min(cols * filas, escritorio ? 66 : 22) }, (_, i) => ({
    baseX: ((i % cols + .15 + Math.random() * .7) / cols) * ancho,
    baseY: ((Math.floor(i / cols) + .15 + Math.random() * .7) / filas) * alto,
    fase: Math.random() * 2 * Math.PI,
    ritmo: .085 + Math.random() * .075,
    profundidad: .45 + Math.random() * .55,
    color: ['#edf2f8', '#879ecd', '#5474bd'][i % 3],
    x: 0, y: 0,
  }));
}

export default function RedParticulasLogin() {
  const lienzo = useRef(null);

  useEffect(() => {
    const canvas = lienzo.current;
    const panel = canvas.parentElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)');
    const escritorio = window.matchMedia('(min-width: 1024px)');
    const movil = window.matchMedia('(max-width: 599px)');
    const puntero = window.matchMedia('(hover: hover) and (pointer: fine)');
    let ancho, alto, dpr, puntos = [];
    let cuadro = 0, anterior = null, tiempo = 0, visible = false;
    let destinoX = 0, destinoY = 0, cursorX = 0, cursorY = 0;

    function pintar() {
      ctx.clearRect(0, 0, ancho, alto);
      const alcance = movil.matches ? 122 : 175;
      for (const p of puntos) {
        const angulo = tiempo * p.ritmo + p.fase;
        p.x = p.baseX + (Math.sin(angulo) * 29 + cursorX) * p.profundidad;
        p.y = p.baseY + (Math.cos(angulo * 1.17 + p.fase) * 23 + cursorY) * p.profundidad;
      }
      ctx.strokeStyle = '#b1c6e9';
      ctx.lineWidth = .85;
      for (let i = 0; i < puntos.length; i++) {
        const p = puntos[i];
        for (let j = i + 1; j < puntos.length; j++) {
          const q = puntos[j];
          const dist = Math.hypot(q.x - p.x, q.y - p.y);
          if (dist >= alcance) continue;
          ctx.globalAlpha = (1 - dist / alcance) * (movil.matches ? .19 : .29);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.stroke();
        }
      }
      for (const p of puntos) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = (movil.matches ? .16 : .23) + .22 * p.profundidad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, .65 + p.profundidad, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function animar(ahora) {
      if (anterior === null) anterior = ahora;
      const dt = ahora - anterior;
      if (dt >= (escritorio.matches ? 32 : 48)) {
        anterior = ahora;
        tiempo += Math.min(dt, 80) / 1000;
        cursorX += (destinoX - cursorX) * .1;
        cursorY += (destinoY - cursorY) * .1;
        pintar();
      }
      cuadro = requestAnimationFrame(animar);
    }

    function actualizar() {
      cancelAnimationFrame(cuadro);
      anterior = null;
      if (visible && !document.hidden && !reducido.matches) {
        cuadro = requestAnimationFrame(animar);
      }
    }
    function ajustar() {
      const rect = canvas.getBoundingClientRect();
      const escala = Math.min(window.devicePixelRatio || 1, movil.matches ? 1.5 : 2);
      if (ancho === rect.width && alto === rect.height && escala === dpr) return;
      ancho = rect.width;
      alto = rect.height;
      dpr = escala;
      canvas.width = Math.round(ancho * dpr);
      canvas.height = Math.round(alto * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      puntos = crearPuntos(ancho, alto, escritorio.matches, movil.matches);
      pintar();
    }
    function mover(e) {
      if (reducido.matches || !escritorio.matches || !puntero.matches || e.pointerType === 'touch') return;
      const rect = panel.getBoundingClientRect();
      destinoX = ((e.clientX - rect.left) / ancho - .5) * 12;
      destinoY = ((e.clientY - rect.top) / alto - .5) * 12;
    }
    function salir() { destinoX = destinoY = 0; }
    const tamano = new ResizeObserver(ajustar);
    const vista = new IntersectionObserver(([entrada]) => { visible = entrada.isIntersecting; actualizar(); });
    ajustar();
    tamano.observe(canvas);
    vista.observe(canvas);
    reducido.addEventListener('change', actualizar);
    document.addEventListener('visibilitychange', actualizar);
    panel.addEventListener('pointermove', mover, { passive: true });
    panel.addEventListener('pointerleave', salir);
    return () => {
      cancelAnimationFrame(cuadro);
      tamano.disconnect();
      vista.disconnect();
      reducido.removeEventListener('change', actualizar);
      document.removeEventListener('visibilitychange', actualizar);
      panel.removeEventListener('pointermove', mover);
      panel.removeEventListener('pointerleave', salir);
    };
  }, []);

  return <canvas ref={lienzo} className="login-particulas" aria-hidden="true" />;
}
