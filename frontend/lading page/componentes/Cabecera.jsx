import { useEffect, useRef, useState } from 'react';
import { irASeccion } from '../hooks/useSeccionActiva';
import AjustesLanding from './AjustesLanding';
import LogoOpticasRoma from '../../src/components/LogoOpticasRoma';
import AvisoConexion from './AvisoConexion';
import EnlaceLogin from './EnlaceLogin';
import Icono from './Icono';

const navegacion = [['inicio', 'Inicio'], ['servicios', 'Servicios'], ['nosotros', 'Nosotros'], ['ubicacion', 'Ubicación'], ['contacto', 'Contacto']];

export default function Cabecera({ activa, atajos, onAtajos, onAyuda }) {
  const [abierto, setAbierto] = useState(false);
  const ref = useRef(null);
  const boton = useRef(null);

  useEffect(() => {
    if (abierto) ref.current?.querySelector('nav > a')?.focus();
  }, [abierto]);

  useEffect(() => {
    const cerrarFuera = (e) => {
      if (!ref.current?.contains(e.target)) setAbierto(false);
    };
    const cerrarEsc = (e) => {
      if (e.key !== 'Escape') return;
      const detalles = ref.current?.querySelector('details[open]');
      if (detalles) {
        detalles.open = false;
        detalles.querySelector('summary')?.focus();
        return;
      }
      if (abierto) {
        setAbierto(false);
        boton.current?.focus();
      }
    };
    document.addEventListener('pointerdown', cerrarFuera);
    document.addEventListener('keydown', cerrarEsc);
    return () => {
      document.removeEventListener('pointerdown', cerrarFuera);
      document.removeEventListener('keydown', cerrarEsc);
    };
  }, [abierto]);

  const ir = (e, id) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setAbierto(false);
    irASeccion(id);
  };

  return (
    <header className="lp-cabecera" ref={ref} onBlur={(e) => {
      if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setAbierto(false);
    }}>
      <div className="lp-contenedor lp-cabecera-fila">
        <a
          className="lp-logo"
          href="#/"
            aria-label="Ir al inicio de Ópticas Roma"
          onClick={(e) => ir(e, 'inicio')}
        >
          <LogoOpticasRoma />
        </a>

        <nav
          id="navegacion-principal"
          className={`lp-navegacion ${abierto ? 'lp-menu-abierto' : ''}`}
          aria-label="Secciones de la página"
        >
          {navegacion.map(([id, etiqueta]) => (
            <a
              key={id}
              href={`#/?seccion=${id}`}
              aria-current={activa === id ? 'location' : undefined}
              onClick={(e) => ir(e, id)}
            >
              {etiqueta}
            </a>
          ))}
          <AjustesLanding atajos={atajos} onAtajos={onAtajos} onAyuda={onAyuda} />
        </nav>

        <EnlaceLogin className="lp-acceso-fijo" />
        <button
          ref={boton}
          type="button"
          className="lp-menu-boton lp-control"
          aria-expanded={abierto}
          aria-controls="navegacion-principal"
          aria-label={abierto ? 'Cerrar menú' : 'Abrir menú de secciones'}
          onClick={() => setAbierto(!abierto)}
        >
          <Icono nombre={abierto ? 'cerrar' : 'menu'} />
        </button>
      </div>
      <AvisoConexion />
    </header>
  );
}
