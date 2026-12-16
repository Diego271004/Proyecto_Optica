import { useEffect, useRef, useState } from 'react';
import lentes from '../img/opt/lentes-transparente.webp';
import retrato from '../img/opt/retrato-transparente.webp';
import manoLentes from '../img/mano_lentes.png';
import examenVisual from '../img/opt/examen-visual.webp';
import examenVisualMovil from '../img/opt/examen-visual-768.webp';
import { irASeccion } from '../hooks/useSeccionActiva';
import Icono from './Icono';
import LogoOpticasRoma from '../../src/components/LogoOpticasRoma';

const lema = 'Más de 37 años brindando los mejores servicios de Óptica, Optometría y Oftalmología en Huancayo';
const mapa = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Jirón Lima 358, Edificio Murakami, Huancayo 12001, Perú');

function Ancla({ id, className = '', children, ...props }) {
  return <a href={`#/?seccion=${id}`} className={className} {...props} onClick={(e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); irASeccion(id);
  }}>{children}</a>;
}

function MarcaSeccion({ numero, children, claro = false }) {
  return <div className={`roma-etiqueta ${claro ? 'roma-etiqueta-clara' : ''}`}><span>{numero}</span><span className="roma-regla" /><span>{children}</span></div>;
}

function HeroRoma() {
  const producto = useRef(null);
  const cuadro = useRef(0);
  useEffect(() => () => cancelAnimationFrame(cuadro.current), []);
  const mover = (e) => {
    if (e.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - left) / width - .5;
    const y = (e.clientY - top) / height - .5;
    cancelAnimationFrame(cuadro.current);
    cuadro.current = requestAnimationFrame(() => {
      producto.current?.style.setProperty('--puntero-x', `${x * 14}px`);
      producto.current?.style.setProperty('--puntero-y', `${y * 10}px`);
      producto.current?.style.setProperty('--puntero-giro', `${x * 2}deg`);
    });
  };
  const restablecer = () => {
    cancelAnimationFrame(cuadro.current);
    producto.current?.style.setProperty('--puntero-x', '0px');
    producto.current?.style.setProperty('--puntero-y', '0px');
    producto.current?.style.setProperty('--puntero-giro', '0deg');
  };
  return <section id="inicio" tabIndex="-1" data-seccion data-escena className="roma-hero" onPointerMove={mover} onPointerLeave={restablecer}>
    <div className="roma-hero-atmosfera" aria-hidden="true" />
    <div className="roma-hero-encabezado"><span className="roma-micro">Una mirada que nos une.</span><span className="roma-micro">Huancayo, Perú <span aria-hidden="true">↗</span></span></div>
    <div className="roma-hero-titulo">
      <p className="roma-sobretitulo"><span className="roma-punto" /> Ópticas Roma · Salud visual y estilo</p>
      <h1><span><span>UNA NUEVA</span></span><span><span>FORMA</span></span><span><span className="roma-titulo-contorno">DE VER.</span></span></h1>
    </div>
    <div className="roma-hero-producto" ref={producto}>
      <div className="roma-orbita" aria-hidden="true" />
      <img src={lentes} width="1536" height="1024" alt="Montura de lentes negra, vista de frente en tres cuartos" fetchPriority="high" decoding="async" />
      <span className="roma-producto-nota roma-micro">Otra perspectiva.<br />La misma esencia.</span>
    </div>
    <div className="roma-hero-base">
      <div className="roma-hero-intro"><p>{lema}.</p><div className="roma-acciones"><Ancla id="servicios" className="roma-boton">Conoce nuestros servicios <Icono nombre="flecha" /></Ancla><Ancla id="contacto" className="roma-enlace">Contáctanos <span aria-hidden="true">↗</span></Ancla></div></div>
      <Ancla id="vision" className="roma-explorar"><span className="roma-explorar-circulo" aria-hidden="true">↓</span><span>Una nueva perspectiva<br /><small>Desliza para descubrir</small></span></Ancla>
      <span className="roma-hero-indice roma-micro" aria-hidden="true">01 — 07</span>
    </div>
    <div className="roma-hero-linea" aria-hidden="true" />
  </section>;
}

function TextoVision() {
  return <div className="roma-optotipo" aria-hidden="true">
    <span>R</span><span>O M A</span><span>C A D A</span><span>M I R A D A</span><span>C U E N T A</span><span>O P T I C A S · R O M A</span><span>H U A N C A Y O · P E R U</span>
  </div>;
}

function VisionRoma() {
  const lienzo = useRef(null);
  const cuadro = useRef(0);
  const posicion = useRef({ x: 58, y: 40 });
  const [pausada, setPausada] = useState(false);
  useEffect(() => () => cancelAnimationFrame(cuadro.current), []);
  const colocar = (x, y) => {
    posicion.current = { x: Math.max(15, Math.min(85, x)), y: Math.max(15, Math.min(85, y)) };
    cancelAnimationFrame(cuadro.current);
    cuadro.current = requestAnimationFrame(() => {
      lienzo.current?.style.setProperty('--lente-x', `${posicion.current.x}%`);
      lienzo.current?.style.setProperty('--lente-y', `${posicion.current.y}%`);
    });
  };
  const mover = (e) => {
    if (pausada || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    colocar((e.clientX - left) / width * 100, (e.clientY - top) / height * 100);
  };
  return <section id="vision" tabIndex="-1" data-escena className="roma-vision">
    <div className="roma-vision-intro"><MarcaSeccion numero="02">La experiencia de mirar</MarcaSeccion><h2>CADA MIRADA<br /><span>CUENTA.</span></h2><p>A veces, cambiar de perspectiva<br />lo cambia todo.</p><p className="roma-vision-ayuda" id="ayuda-lente">Mueve el cursor o toca la composición.<br />Con teclado, usa las flechas sobre la lente.</p><button type="button" className="roma-control-lente" aria-pressed={pausada} onClick={() => { if (!pausada) colocar(posicion.current.x, posicion.current.y); setPausada(!pausada); }}>{pausada ? 'Activar interacción' : 'Pausar interacción'} <span aria-hidden="true">{pausada ? '▷' : 'Ⅱ'}</span></button><small>Una experiencia artística de enfoque.<br />No representa una evaluación clínica.</small></div>
    <div ref={lienzo} className="roma-vision-lienzo" onPointerMove={mover} onPointerDown={mover}>
      <TextoVision />
      <div className="roma-vision-nitida" aria-hidden="true"><TextoVision /></div>
      <button type="button" className="roma-lente" aria-label="Lente interactiva: mover con las flechas" aria-describedby="ayuda-lente" onKeyDown={(e) => {
        const pasos = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] };
        if (pausada || !pasos[e.key]) return;
        e.preventDefault(); const [x, y] = pasos[e.key]; colocar(posicion.current.x + x, posicion.current.y + y);
      }}><span className="roma-lente-destello" aria-hidden="true" /><span className="lp-sr">Enfoque artístico</span></button>
      <span className="roma-vision-cruz" aria-hidden="true">+</span><span className="roma-vision-pie roma-micro">Ópticas Roma / Una visión propia</span>
    </div>
  </section>;
}

function ServiciosRoma() {
  const servicios = [
    ['01', 'Óptica', 'Una forma de ver. Una forma de expresarte.', 'Conoce nuestra atención en óptica.'],
    ['02', 'Optometría', 'Tu visión merece atención.', 'Consulta sobre nuestra atención en optometría.'],
    ['03', 'Oftalmología', 'La salud de tus ojos importa.', 'Consulta sobre nuestra atención en oftalmología.'],
  ];
  return <section id="servicios" tabIndex="-1" data-seccion data-escena className="roma-servicios roma-clara">
    <div className="roma-servicios-intro"><MarcaSeccion numero="03" claro>A tu lado, en cada mirada</MarcaSeccion><h2>VER BIEN.<br /><span>VIVIR MEJOR.</span></h2><p>Tres ámbitos de atención.<br />Un mismo compromiso con tu visión.</p></div>
    <figure className="roma-servicios-foto">
      <img src={examenVisual} srcSet={`${examenVisualMovil} 768w, ${examenVisual} 1586w`}
        sizes="(max-width: 900px) 100vw, 56vw" width="1586" height="992" loading="lazy" decoding="async"
        alt="Una profesional examina el ojo de una paciente con una lámpara de hendidura." />
      <figcaption className="roma-micro"><span aria-hidden="true" />Examen con lámpara de hendidura</figcaption>
    </figure>
    <div className="roma-servicios-lista">
      {servicios.map(([n, nombre, frase, consulta]) => (
        <article className="roma-servicio" key={n}>
          <Ancla id="contacto" aria-label={consulta} className="roma-servicio-link">
            <span className="roma-micro">{n}</span>
            <div><h3>{nombre}</h3><p>{frase}</p></div>
            <span className="roma-servicio-enlace"><Icono nombre="flecha" /></span>
          </Ancla>
        </article>
      ))}
      <p className="roma-servicios-nota">¿Buscas orientación? <Ancla id="contacto">Conversemos sobre tu visita <span aria-hidden="true">↗</span></Ancla></p>
    </div>
  </section>;
}

function DetallesRoma() {
  return <section id="detalles" tabIndex="-1" data-escena className="roma-detalles roma-clara">
    <div className="roma-detalles-cabeza"><MarcaSeccion numero="04" claro>Una cuestión de perspectiva</MarcaSeccion><span className="roma-micro">Diseño que se mira de cerca</span></div>
    <h2>LOS DETALLES<br /><span>TAMBIÉN IMPORTAN.</span></h2>
    <div className="roma-detalles-composicion"><div className="roma-detalle-completa"><img src={lentes} width="1536" height="1024" loading="lazy" decoding="async" alt="La silueta completa de la montura negra" /><span className="roma-micro">01 / La forma</span></div><figure className="roma-detalle-cerca"><div><img src={lentes} width="1536" height="1024" loading="lazy" decoding="async" alt="Acercamiento a la unión frontal y lateral de la misma montura" /></div><figcaption className="roma-micro">02 / Otra escala, la misma mirada</figcaption></figure></div>
    <div className="roma-detalles-base"><span className="roma-micro">La expresión está en los detalles.</span><p>Hay formas que hablan de ti.<br />Encuentra tu propia perspectiva.</p><Ancla id="contacto" className="roma-enlace">Visítanos <span aria-hidden="true">↗</span></Ancla></div>
  </section>;
}

function CampanaRoma() {
  return <section id="campana" tabIndex="-1" data-escena className="roma-campana">
    <div className="roma-campana-ambiente" aria-hidden="true" />
    <div className="roma-campana-cabeza"><MarcaSeccion numero="05">Tu forma de estar en el mundo</MarcaSeccion><span className="roma-micro">Ópticas Roma / Huancayo</span></div>
    <div className="roma-campana-texto"><h2>TU ESTILO.<br /><span>TU MIRADA.</span></h2><p>Lo que ves.<br />Lo que eres.<br />Lo que te hace tú.</p><Ancla id="contacto" className="roma-boton">Encuéntranos en Huancayo <Icono nombre="flecha" /></Ancla></div>
    <div className="roma-retrato"><img src={retrato} width="1122" height="1402" alt="Retrato editorial de una mujer con lentes oscuros" loading="lazy" decoding="async" /></div>
    <span className="roma-campana-marca" aria-hidden="true">ROMA</span><span className="roma-campana-pie roma-micro">Una visión propia.</span>
  </section>;
}

function HistoriaRoma() {
  return <section id="nosotros" tabIndex="-1" data-seccion data-escena className="roma-historia roma-clara"><MarcaSeccion numero="06" claro>Una historia que sigue mirando adelante</MarcaSeccion><div className="roma-historia-contenido"><div className="roma-historia-numero"><span>37<span>+</span></span><p>Años de trayectoria en Huancayo</p></div><div className="roma-historia-texto"><h2>EL TIEMPO PASA.<br /><span>LA CONFIANZA<br />PERMANECE.</span></h2><p>{lema}.</p><Ancla id="ubicacion" className="roma-enlace">Nos vemos en Jirón Lima <span aria-hidden="true">↗</span></Ancla></div></div><div className="roma-historia-base"><span>Tradición en nuestra ciudad.</span><span>La mirada puesta en ti.</span></div></section>;
}

function ContactoRoma() {
  return <section id="ubicacion" tabIndex="-1" data-seccion data-escena className="roma-contacto"><MarcaSeccion numero="07">Aquí empieza tu próxima mirada</MarcaSeccion><div className="roma-contacto-contenido"><div className="roma-direccion"><h2>NOS VEMOS<br /><span>EN ROMA.</span></h2><address>Jirón Lima 358, Edificio Murakami,<br />Huancayo 12001, Perú.</address><a href={mapa} target="_blank" rel="noopener noreferrer" className="roma-boton">Cómo llegar <span aria-hidden="true">↗</span><span className="lp-sr"> (Google Maps, nueva pestaña)</span></a></div><div id="contacto" data-seccion tabIndex="-1" className="roma-contacto-datos"><p className="roma-sobretitulo">Hablemos de tu próxima visita</p><a href="tel:+5164204754" className="roma-contacto-fila"><span className="roma-micro">Llámanos</span><span>(064) 204754</span><Icono nombre="flecha" /></a><a href="mailto:opticasromahuancayo@gmail.com" className="roma-contacto-fila roma-correo"><span className="roma-micro">Escríbenos</span><span>opticasromahuancayo@gmail.com</span><Icono nombre="flecha" /></a><div className="roma-redes"><span className="roma-micro">Síguenos</span><a href="https://www.instagram.com/opticasroma/" target="_blank" rel="noopener noreferrer">Instagram <span aria-hidden="true">↗</span><span className="lp-sr"> (nueva pestaña)</span></a><a href="https://www.facebook.com/OpticaHuancayo" target="_blank" rel="noopener noreferrer">Facebook <span aria-hidden="true">↗</span><span className="lp-sr"> (nueva pestaña)</span></a></div><p className="roma-contacto-nota">Para conocer la disponibilidad de atención,<br />comunícate directamente con nosotros.</p></div></div>
    <div className="roma-entrega" aria-hidden="true">
      <div className="roma-direccion-marca" aria-hidden="true"><span>HYO.</span><span className="roma-micro">Nuestra ciudad.<br />Tu óptica.</span></div>
      <img src={manoLentes} className="roma-entrega-mano" width="2127" height="739" alt="" loading="lazy" decoding="async" draggable="false" />
    </div>
  </section>;
}

export function EscenasRoma() {
  return <><HeroRoma /><VisionRoma /><ServiciosRoma /><DetallesRoma /><CampanaRoma /><HistoriaRoma /><ContactoRoma /></>;
}

export function PieRoma() {
  return <footer className="roma-pie"><Ancla id="inicio" className="lp-logo" aria-label="Ir al inicio de Ópticas Roma"><LogoOpticasRoma /></Ancla><p>Salud visual. Estilo. Huancayo.</p><span className="roma-micro">Una nueva forma de ver.</span><Ancla id="inicio" className="roma-enlace">Volver al inicio ↑</Ancla></footer>;
}
