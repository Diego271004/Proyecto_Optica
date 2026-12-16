import { useCallback, useEffect, useRef, useState } from 'react';
import Cabecera from './componentes/Cabecera';
import { EscenasRoma, PieRoma } from './componentes/EscenasRoma';
import useMovimientoRoma from './hooks/useMovimientoRoma';
import BotonVolverArriba from './componentes/BotonVolverArriba';
import AyudaAtajos from './componentes/AyudaAtajos';
import { ContextoAcceso } from './componentes/contextoAcceso';
import useSeccionActiva, { irASeccion } from './hooks/useSeccionActiva';
import usePreferenciaLocal from './hooks/usePreferenciaLocal';
import { useAtajosTeclado } from '../src/hooks/useAtajosTeclado';
import './landing.css';

const cargarLoginPorDefecto = () => import('../src/pages/LoginPage');
const iniciarSesionPorDefecto = () => {
  window.location.hash = '/login';
};

/**
 * Landing comercial de Ópticas Roma. Es la vista de `#/` sin sesión.
 * El acceso abre el inicio de sesión existente: no hay autenticación nueva.
 */
export default function LandingPage({
  onIniciarSesion = iniciarSesionPorDefecto,
  cargarLogin = cargarLoginPorDefecto,
}) {
  const activa = useSeccionActiva();
  const [atajos, setAtajos] = usePreferenciaLocal('sigeo_landing_atajos', true);
  const [ayuda, setAyuda] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const bloqueo = useRef(false);
  const montado = useRef(true);
  const pagina = useRef(null);
  useMovimientoRoma(pagina);

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  const iniciar = useCallback(async () => {
    if (bloqueo.current) return;
    bloqueo.current = true;
    setCargando(true);
    setError('');
    try {
      await cargarLogin();
      if (montado.current) onIniciarSesion();
    } catch {
      if (montado.current) {
        setError(
          'No se pudo cargar el inicio de sesión. Revisa tu conexión y pulsa Reintentar.'
        );
      }
    } finally {
      bloqueo.current = false;
      if (montado.current) setCargando(false);
    }
  }, [cargarLogin, onIniciarSesion]);

  const mostrarAyuda = useCallback(() => setAyuda(true), []);

  // Reutiliza los atajos existentes; en público solo añade L y ?.
  useAtajosTeclado({
    currentUser: null,
    pausado: ayuda,
    onNavegar: () => {},
    onIniciarSesion: iniciar,
    onMostrarAyuda: mostrarAyuda,
    atajosPublicosActivos: atajos,
  });

  return (
    <ContextoAcceso.Provider value={{ cargando, iniciar }}>
      <div className="sigeo-inicio" ref={pagina}>
        <a
          href="#contenido"
          className="lp-salto"
          onClick={(e) => {
            e.preventDefault();
            irASeccion('contenido', { historial: false });
          }}
        >
          Saltar al contenido
        </a>

        <Cabecera
          activa={activa}
          atajos={atajos}
          onAtajos={setAtajos}
          onAyuda={mostrarAyuda}
        />

        <span className="lp-sr" role="status" aria-live="polite">
          {cargando ? 'Cargando el inicio de sesión. Espera un momento.' : ''}
        </span>

        <main id="contenido" tabIndex="-1">
          {error && (
            <div className="lp-contenedor">
              <div className="lp-error" role="alert">
                <p>{error}</p>
                <button type="button" className="lp-boton lp-boton-linea" onClick={iniciar}>
                  Reintentar
                </button>
              </div>
            </div>
          )}

          <EscenasRoma />
        </main>

        <PieRoma />
        <BotonVolverArriba />
        <AyudaAtajos abierta={ayuda} onCerrar={() => setAyuda(false)} />
      </div>
    </ContextoAcceso.Provider>
  );
}
