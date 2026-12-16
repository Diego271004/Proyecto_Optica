import { useState, useEffect, useCallback } from 'react';
import { obtenerRutaPorDefecto, esRutaPermitida } from '../routes/roleRoutes';

const PREFIJO = '#/';

/** Devuelve el nombre de la vista del hash, sin la sección pública (`?seccion=`). */
const vistaDeLaUrl = () => {
  const hash = window.location.hash;
  if (!hash.startsWith(PREFIJO)) return null;
  try {
    return decodeURIComponent(hash.slice(PREFIJO.length).split(/[?#]/)[0]);
  } catch {
    return null;
  }
};

/**
 * Resuelve qué vista corresponde a la URL:
 * - Sin sesión: la raíz y `#/inicio` son la landing pública; el resto, el login.
 * - Con sesión: la raíz (y las vistas ajenas al rol) vuelven al panel del rol.
 * Las vistas privadas siguen protegidas por `esRutaPermitida`.
 */
export function resolverVista(usuario, vista) {
  if (!usuario) {
    if (vista == null || vista === '' || vista === 'inicio') return 'inicio';
    return 'login';
  }
  if (!vista || vista === 'inicio' || vista === 'login' || !esRutaPermitida(usuario.rol, vista)) {
    return obtenerRutaPorDefecto(usuario.rol);
  }
  return vista;
}

/** Conserva `?seccion=` cuando la vista pública es la landing. */
function destinoDe(vista) {
  if (vista !== 'inicio') return PREFIJO + vista;
  const hash = window.location.hash;
  const i = hash.indexOf('?');
  return PREFIJO + (i >= 0 ? hash.slice(i) : '');
}

function normalizarUrl(vista) {
  const hash = window.location.hash;
  const esInicio = vista === 'inicio';
  const yaEsRaizPublica = esInicio && hash.startsWith(`${PREFIJO}?`);
  const yaEsInicio = esInicio && hash === PREFIJO;
  if (yaEsRaizPublica || yaEsInicio) return;
  const destino = destinoDe(vista);
  if (hash !== destino) window.history.replaceState(null, '', destino);
}

/**
 * Navegación de la SPA: la vista actual queda en la dirección del navegador
 * (por ejemplo `#/ventas` o `#/login`), de modo que funcionan el botón «atrás»,
 * recargar la página y los enlaces directos. La raíz `#/` es la landing pública
 * cuando no hay sesión. Las pantallas siguen protegidas por rol.
 */
export function useNavegacion(currentUser) {
  const [currentView, setVista] = useState(() => resolverVista(currentUser, vistaDeLaUrl()));

  const navegar = useCallback((vista, { reemplazar = false } = {}) => {
    setVista(vista);
    const destino = vista === 'inicio' ? PREFIJO : PREFIJO + vista;
    if (window.location.hash !== destino) {
      window.history[reemplazar ? 'replaceState' : 'pushState'](null, '', destino);
    }
  }, []);

  // Ajusta la dirección inicial a la vista resuelta (landing en `#/`, login en `#/login`).
  useEffect(() => {
    const vista = resolverVista(currentUser, vistaDeLaUrl());
    setVista(vista);
    normalizarUrl(vista);
  }, [currentUser]);

  // Botón «atrás» y «adelante», enlaces del hash y enlaces directos.
  useEffect(() => {
    const alCambiarLaUrl = () => {
      const solicitada = vistaDeLaUrl();
      const vista = resolverVista(currentUser, solicitada);
      setVista(vista);
      normalizarUrl(vista);
    };
    window.addEventListener('popstate', alCambiarLaUrl);
    window.addEventListener('hashchange', alCambiarLaUrl);
    return () => {
      window.removeEventListener('popstate', alCambiarLaUrl);
      window.removeEventListener('hashchange', alCambiarLaUrl);
    };
  }, [currentUser]);

  // Guardián de rutas protegidas por rol (enrutamiento estricto por rol).
  useEffect(() => {
    if (!currentUser) {
      if (currentView !== 'inicio' && currentView !== 'login') {
        navegar('login', { reemplazar: true });
      }
      return;
    }
    if (!esRutaPermitida(currentUser.rol, currentView)) {
      navegar(obtenerRutaPorDefecto(currentUser.rol), { reemplazar: true });
    }
  }, [currentUser, currentView, navegar]);

  return { currentView, navegar };
}
