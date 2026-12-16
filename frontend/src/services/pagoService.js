import { authFetch } from './apiClient';
import { API_URL } from '../config/api';
const API_BASE_URL = `${API_URL}/api/pago`;

export async function registrarPago(pagoData) {
  try {
    const response = await authFetch(API_BASE_URL, {
      method: 'POST',
      idempotente: true,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(pagoData),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || data.success === false) {
      const errorMsg = data.message || 'ERROR AL REGISTRAR PAGO';
      throw new Error(errorMsg);
    }

    return data;
  } catch (err) {
    if (err.message && err.message !== 'Failed to fetch' && !err.message.includes('NetworkError') && !err.message.includes('fetch')) {
      throw err;
    }
    throw new Error('ERROR AL PROCESAR COBRANZA');
  }
}

export const registrarCobro = registrarPago;

export async function obtenerPagosPorVenta(idVenta) {
  try {
    const response = await authFetch(`${API_BASE_URL}/venta/${idVenta}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      return [];
    }

    const data = await response.json();
    return Array.isArray(data) ? data : (data.data || []);
  } catch (err) {
    console.warn(`Error al obtener pagos de la venta ${idVenta}:`, err);
    return [];
  }
}
