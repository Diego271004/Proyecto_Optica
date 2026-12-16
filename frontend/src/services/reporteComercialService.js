import { authFetch } from './apiClient';
import { API_URL } from '../config/api';

const API_BASE_URL = `${API_URL}/api/reportecomercial`;

export async function obtenerReporteComercial({ tipo, desde, hasta, idSede = '' }) {
  const params = new URLSearchParams({ tipo, desde, hasta });
  if (idSede) params.set('idSede', idSede);

  const response = await authFetch(`${API_BASE_URL}?${params.toString()}`, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
  });
  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || 'NO SE PUDO GENERAR EL REPORTE');
  }

  return data.data;
}
