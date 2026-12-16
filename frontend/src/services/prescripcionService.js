import { authFetch } from './apiClient';
import { API_URL } from '../config/api';
const API_BASE_URL = `${API_URL}/api/prescripcion`;

export async function registrarPrescripcion(prescripcionData) {
  const response = await authFetch(API_BASE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(prescripcionData),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    const errorMsg = data.message || data.error || 'ERROR DE CONEXIÓN. INTENTE MÁS TARDE';
    throw new Error(errorMsg);
  }

  return data;
}

export async function obtenerPrescripcionesPorCliente(idCliente) {
  const response = await authFetch(`${API_BASE_URL}/cliente/${idCliente}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error('ERROR DE CONEXIÓN. INTENTE MÁS TARDE');
  }

  const data = await response.json();
  return Array.isArray(data) ? data : (data.data || []);
}
