import { authFetch } from './apiClient';
import { API_URL } from '../config/api';

const API_BASE_URL = `${API_URL}/api/panel`;

async function consultar(url) {
  let response;
  try {
    response = await authFetch(url, { method: 'GET', headers: { 'Content-Type': 'application/json' } });
  } catch {
    throw new Error('ERROR DE CONEXIÓN. INTENTE MÁS TARDE');
  }

  const cuerpo = await response.json().catch(() => ({}));
  if (!response.ok || cuerpo.success === false) {
    throw new Error(cuerpo.message || 'ERROR DE CONEXIÓN. INTENTE MÁS TARDE');
  }
  return cuerpo.data;
}

// Panel de inicio de la tienda (administradora y vendedoras de esa sede)
export function obtenerPanelSede(idSede) {
  return consultar(`${API_BASE_URL}/sede/${idSede}`);
}
