import { authFetch } from './apiClient';
import { API_URL } from '../config/api';
const API_BASE_URL = `${API_URL}/api/inventario`;

export async function listarInventarioSede(idSede = 1, criterio = '') {
  try {
    const url = criterio
      ? `${API_BASE_URL}/sede/${idSede}?criterio=${encodeURIComponent(criterio)}`
      : `${API_BASE_URL}/sede/${idSede}`;

    const response = await authFetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      throw new Error('ERROR AL CARGAR INVENTARIO');
    }

    const data = await response.json();
    return Array.isArray(data) ? data : (data.data || []);
  } catch (err) {
    if (err.message && err.message !== 'Failed to fetch' && !err.message.includes('NetworkError') && !err.message.includes('fetch')) {
      throw err;
    }
    throw new Error('ERROR AL CARGAR INVENTARIO');
  }
}

async function enviarCambio(ruta, cuerpo, mensajeError) {
  const response = await authFetch(`${API_BASE_URL}/${ruta}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) {
    throw new Error(data.message || mensajeError);
  }
  return data;
}

/** Ingreso de mercadería: suma `cantidad` unidades al stock actual de la sede. */
export function agregarStock(idInventario, cantidad) {
  return enviarCambio('agregar-stock', { idInventario: Number(idInventario), cantidad: Number(cantidad) },
    'NO SE PUDO AGREGAR EL STOCK');
}

/** CUS-05: fija el stock mínimo; el servidor genera o cierra la alerta de stock. */
export function actualizarStockMinimo(idInventario, stockMinimo) {
  return enviarCambio('stock-minimo', { idInventario: Number(idInventario), stockMinimo: Number(stockMinimo) },
    'NO SE PUDO CAMBIAR EL STOCK MÍNIMO');
}
