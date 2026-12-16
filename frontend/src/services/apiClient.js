// Cliente HTTP común: agrega el token de sesión a cada petición (RNF-04)
// y avisa a la aplicación cuando el servidor responde que la sesión ya no es válida.
import { apiFetch } from './conmutacion';

const CLAVE_SESION = 'sigeo_session';

export function leerToken() {
  try {
    const raw = localStorage.getItem(CLAVE_SESION);
    return raw ? JSON.parse(raw).token || null : null;
  } catch {
    return null;
  }
}

// Idempotency-Key (RNF-19, RN-15): una clave por envío pendiente. Si el mismo envío se repite
// porque no llegó respuesta, hubo un error del servidor o la primera sigue en proceso, se reutiliza
// la clave y el servidor devuelve la respuesta guardada en vez de registrar dos veces. Con una
// respuesta definitiva (éxito o datos rechazados) la clave se descarta.
const clavesPendientes = new Map();

function nuevaClave() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  const b = globalThis.crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

const esDefinitiva = (status) => status < 500 && status !== 409;

/**
 * fetch con el token de sesión. Con `idempotente: true` (operaciones que registran datos)
 * agrega la cabecera Idempotency-Key.
 */
export async function authFetch(url, options = {}) {
  const { idempotente, ...opciones } = options;
  const token = leerToken();
  const headers = { ...(opciones.headers || {}) };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const firma = idempotente ? `${url}|${typeof opciones.body === 'string' ? opciones.body : ''}` : null;
  if (firma) {
    if (!clavesPendientes.has(firma)) clavesPendientes.set(firma, nuevaClave());
    headers['Idempotency-Key'] = clavesPendientes.get(firma);
  }

  // Con Idempotency-Key repetir en la otra instancia no duplica: la base es la misma (SDD 4.8.9)
  const response = await apiFetch(url, { ...opciones, headers }, { reintentable: Boolean(firma) });
  if (firma && esDefinitiva(response.status)) clavesPendientes.delete(firma);

  if (response.status === 401 && token) {
    try {
      localStorage.removeItem(CLAVE_SESION);
    } catch {
      // sin almacenamiento disponible: se ignora
    }
    window.dispatchEvent(new Event('sigeo:sesion-expirada'));
  }

  return response;
}
