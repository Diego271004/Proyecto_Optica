import { authFetch } from './apiClient';
import { apiFetch } from './conmutacion';
import { API_URL } from '../config/api';

const API_BASE_URL = `${API_URL}/api/auth`;

export async function login(usuario, clave) {
  let response;
  try {
    response = await apiFetch(`${API_BASE_URL}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ usuario, clave }),
      // Repetir el inicio de sesión en la otra instancia no duplica datos: como mucho abre otra sesión
    }, { reintentable: true });
  } catch {
    throw new Error('ERROR DE CONEXIÓN. INTENTE MÁS TARDE');
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMsg = data.message || 'ERROR DE CONEXIÓN. INTENTE MÁS TARDE';
    const err = new Error(errorMsg);
    err.intentosRestantes = data.intentosRestantes;
    err.minutosRestantes = data.minutosRestantes;
    err.bloqueadoHasta = data.bloqueadoHasta;
    throw err;
  }

  return data;
}

export async function logout() {
  try {
    const response = await authFetch(`${API_BASE_URL}/logout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    return await response.json().catch(() => ({}));
  } catch {
    return { success: true };
  }
}

export async function verificarBloqueo(usuario) {
  try {
    const response = await apiFetch(`${API_BASE_URL}/verificar-bloqueo/${encodeURIComponent(usuario)}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    if (!response.ok) return { bloqueado: false };
    return await response.json();
  } catch {
    return { bloqueado: false };
  }
}

export function getSavedSession() {
  try {
    const raw = localStorage.getItem('sigeo_session');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveSession(session) {
  try {
    localStorage.setItem('sigeo_session', JSON.stringify(session));
  } catch {}
}

export function clearSavedSession() {
  try {
    localStorage.removeItem('sigeo_session');
  } catch {}
}
