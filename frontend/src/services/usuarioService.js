import { authFetch } from './apiClient';
import { API_URL } from '../config/api';

const API_BASE_URL = `${API_URL}/api/usuario`;

async function request(path = '', options = {}) {
  const response = await authFetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'No se pudo completar la operación.');
  return data;
}

export function listarUsuariosAdministracion() {
  return request();
}

export function crearUsuario(datos) {
  return request('', { method: 'POST', body: JSON.stringify(datos) });
}

export function actualizarUsuario(id, datos) {
  return request(`/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(datos) });
}

export function actualizarEstadoUsuario(id, estado) {
  return request(`/${encodeURIComponent(id)}/estado`, {
    method: 'PATCH',
    body: JSON.stringify({ estado }),
  });
}
