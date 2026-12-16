import { authFetch } from './apiClient';
import { API_URL } from '../config/api';

const API_BASE_URL = `${API_URL}/api/egreso`;

export async function listarEgresos({ desde = '', hasta = '', categoria = '' } = {}) {
  const params = new URLSearchParams();
  if (desde) params.set('desde', desde);
  if (hasta) params.set('hasta', hasta);
  if (categoria) params.set('categoria', categoria);

  const url = params.size > 0 ? `${API_BASE_URL}?${params.toString()}` : API_BASE_URL;
  const response = await authFetch(url);
  const data = await response.json().catch(() => ({}));

  if (response.status === 404) {
    throw new Error('La API de Egresos no está activa. Reinicia el backend para cargar este módulo.');
  }
  if (!response.ok || data.success === false) {
    throw new Error(data.message || 'ERROR AL CARGAR EGRESOS');
  }
  return Array.isArray(data) ? data : (data.data || []);
}

export async function registrarEgreso(egreso) {
  const response = await authFetch(API_BASE_URL, {
    method: 'POST',
    idempotente: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(egreso),
  });
  const data = await response.json().catch(() => ({}));

  if (response.status === 404) {
    throw new Error('La API de Egresos no está activa. Reinicia el backend para cargar este módulo.');
  }
  if (!response.ok || data.success === false) {
    throw new Error(data.message || 'ERROR AL REGISTRAR EGRESO');
  }
  return data;
}
