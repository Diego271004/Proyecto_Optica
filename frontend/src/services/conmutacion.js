// Conmutación entre las dos instancias de la API (HU-20, RNF-19; SDD 4.8.8).
// Se trabaja con la instancia A. Si no responde en 10 segundos o devuelve 502, 503 o 504, la
// petición se repite en la B y se sigue usando la B hasta que la A vuelva a responder a /api/salud
// (se comprueba cada 5 minutos). Si ninguna responde se avisa a la pantalla (protocolo de
// contingencia, RN-15). Las pantallas no notan el cambio: siguen usando API_URL en sus rutas.
import { API_URL, API_URL_B } from '../config/api';

const ESPERA_MS = 10_000;
const COMPROBAR_A_MS = 5 * 60_000;
const ESTADOS_DE_CAIDA = new Set([502, 503, 504]);

let usandoB = false;
let temporizadorA = null;
let sinConexion = false;

const hayRespaldo = () => Boolean(API_URL_B) && API_URL_B !== API_URL;

/** Dirección base de la instancia en uso (para SignalR y para depurar). */
export function urlApiActiva() {
  return usandoB && hayRespaldo() ? API_URL_B : API_URL;
}

function avisar(estado) {
  if (sinConexion === estado) return;
  sinConexion = estado;
  window.dispatchEvent(new CustomEvent('sigeo:conexion', { detail: { sinConexion: estado } }));
}

export const estaSinConexion = () => sinConexion;

function enInstancia(url, base) {
  return url.startsWith(API_URL) ? base + url.slice(API_URL.length) : url;
}

// El plazo de 10 s se suma a la señal de cancelación de la pantalla, si trae una
function unirSenales(propia, plazo) {
  if (!propia) return plazo;
  if (typeof AbortSignal.any === 'function') return AbortSignal.any([propia, plazo]);
  const control = new AbortController();
  const cancelar = () => control.abort();
  if (propia.aborted || plazo.aborted) cancelar();
  propia.addEventListener('abort', cancelar, { once: true });
  plazo.addEventListener('abort', cancelar, { once: true });
  return control.signal;
}

async function pedir(url, opciones) {
  const control = new AbortController();
  const reloj = setTimeout(() => control.abort(), ESPERA_MS);
  try {
    return await fetch(url, { ...opciones, signal: unirSenales(opciones.signal, control.signal) });
  } finally {
    clearTimeout(reloj);
  }
}

async function saludOk(base) {
  try {
    const r = await pedir(`${base}/api/salud`, { method: 'GET', cache: 'no-store' });
    return r.ok;
  } catch {
    return false;
  }
}

/** Cambia la instancia en uso. Mientras se use B, cada 5 minutos se comprueba si A volvió. */
function activar(base) {
  const aB = base === API_URL_B;
  if (aB === usandoB) return;
  usandoB = aB;
  clearInterval(temporizadorA);
  temporizadorA = null;
  if (aB) {
    temporizadorA = setInterval(async () => {
      if (await saludOk(API_URL)) activar(API_URL);
    }, COMPROBAR_A_MS);
  }
  window.dispatchEvent(new CustomEvent('sigeo:instancia', { detail: { base } }));
}

/**
 * fetch con conmutación. `reintentable` indica que repetir la petición en la otra instancia no puede
 * duplicar nada (consultas, o registros con Idempotency-Key). Si no lo es y la instancia no responde,
 * se cambia de instancia para las siguientes peticiones pero el error llega a la pantalla.
 */
export async function apiFetch(url, opciones = {}, { reintentable = false } = {}) {
  const propia = url.startsWith(API_URL);
  const metodo = (opciones.method || 'GET').toUpperCase();
  const repetible = reintentable || metodo === 'GET' || metodo === 'HEAD';
  const primera = propia ? enInstancia(url, urlApiActiva()) : url;

  let respuesta;
  let error;
  try {
    respuesta = await pedir(primera, opciones);
    if (!propia || !ESTADOS_DE_CAIDA.has(respuesta.status)) {
      avisar(false);
      return respuesta;
    }
  } catch (err) {
    // La pantalla canceló la petición: no es una caída de la instancia
    if (opciones.signal?.aborted) throw err;
    error = err;
  }

  if (!propia || !hayRespaldo()) {
    if (propia) avisar(true);
    if (respuesta) return respuesta;
    throw error;
  }

  // La instancia en uso no respondió: se prueba la otra
  const otraBase = urlApiActiva() === API_URL ? API_URL_B : API_URL;

  // 502/503/504 los responde el proxy: la API no llegó a ejecutar la operación, se puede repetir.
  // Si no se puede repetir, las siguientes peticiones ya van a la otra instancia.
  if (!repetible && !respuesta) {
    activar(otraBase);
    throw error;
  }

  try {
    const segunda = await pedir(enInstancia(url, otraBase), opciones);
    const cayo = ESTADOS_DE_CAIDA.has(segunda.status);
    if (!cayo) activar(otraBase); // se queda en la instancia que sí respondió
    avisar(cayo);
    return segunda;
  } catch (err) {
    avisar(true);
    throw err;
  }
}
