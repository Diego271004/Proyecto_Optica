import { authFetch } from './apiClient';
import { suscribirGrupoAlertas } from './alertaService';
import { API_URL } from '../config/api';

// Pantalla Seguridad (HU-18, RNF-21): alertas y bitácora. Solo la Administradora General.
const API_BASE_URL = `${API_URL}/api/seguridad`;

async function request(path, options = {}) {
  const response = await authFetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'No se pudo completar la operación.');
  return data;
}

/** Alertas de seguridad; estado: 'NUEVA', 'REVISADA' o vacío para todas. */
export function listarAlertasSeguridad(estado = '') {
  const params = estado ? `?estado=${encodeURIComponent(estado)}` : '';
  return request(`/alertas${params}`);
}

export function revisarAlertaSeguridad(idAlerta) {
  return request(`/alertas/${encodeURIComponent(idAlerta)}/revisar`, { method: 'PUT' });
}

/** Ante un incidente: cierra todas las sesiones abiertas salvo la propia. Devuelve { cerradas, message }. */
export function revocarTodasLasSesiones() {
  return request('/sesiones/revocar', { method: 'POST' });
}

/** Últimos respaldos diarios, simulacros y restauraciones (HU-19), más recientes primero. */
export function listarRespaldos(cantidad = 30) {
  return request(`/respaldos?cantidad=${encodeURIComponent(cantidad)}`);
}

/** Bitácora filtrada: desde y hasta ('yyyy-MM-dd', hora de Lima), usuario y tipo de evento. */
export function listarEventosSeguridad({ desde, hasta, usuario, tipo } = {}) {
  const params = new URLSearchParams();
  if (desde) params.append('desde', desde);
  if (hasta) params.append('hasta', hasta);
  if (usuario) params.append('usuario', usuario);
  if (tipo) params.append('tipo', tipo);
  const consulta = params.toString();
  return request(`/eventos${consulta ? `?${consulta}` : ''}`);
}

/**
 * Recibe las alertas de seguridad en tiempo real. El hub solo suscribe una sesión de la
 * Administradora; al reconectarse se vuelve a suscribir. Devuelve la función para dejar de escuchar.
 */
export function escucharAlertasSeguridad(onAlerta) {
  const hub = suscribirGrupoAlertas('SuscribirSeguridad');
  hub.on('RecibirAlertaSeguridad', onAlerta);
  return () => hub.off('RecibirAlertaSeguridad', onAlerta);
}
