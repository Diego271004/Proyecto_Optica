import { authFetch } from './apiClient';
import { API_URL } from '../config/api';
const API_BASE_URL = `${API_URL}/api/pedido`;

export async function generarPedido(pedidoData) {
  try {
    const response = await authFetch(API_BASE_URL, {
      method: 'POST',
      idempotente: true,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(pedidoData),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || data.success === false) {
      const errorMsg = data.message || 'ERROR AL GENERAR PEDIDO';
      throw new Error(errorMsg);
    }

    return data;
  } catch (err) {
    if (err.message && err.message !== 'Failed to fetch' && !err.message.includes('NetworkError') && !err.message.includes('fetch')) {
      throw err;
    }
    throw new Error('ERROR AL PROCESAR EL PEDIDO');
  }
}

export async function listarPedidos() {
  const response = await authFetch(API_BASE_URL, {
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

export async function listarVentasPendientesDePedido() {
  const response = await authFetch(`${API_BASE_URL}/ventas-pendientes`, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) {
    throw new Error(data.message || 'NO SE PUDIERON CARGAR LAS VENTAS PENDIENTES DE PEDIDO');
  }
  return Array.isArray(data) ? data : (data.data || []);
}

export async function actualizarEstadoPedido(idPedido, estado) {
  const response = await authFetch(`${API_BASE_URL}/${idPedido}/estado`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ estado }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) {
    throw new Error(data.message || 'NO SE PUDO ACTUALIZAR EL ESTADO DEL PEDIDO');
  }
  return data;
}

export async function listarLaboratorios() {
  const response = await authFetch(`${API_BASE_URL}/laboratorios`, {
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

export async function obtenerPedidoPorVenta(idVenta) {
  try {
    const response = await authFetch(`${API_BASE_URL}/venta/${idVenta}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) return null;
    const data = await response.json();
    return data.data || null;
  } catch (err) {
    console.warn(`Error al consultar pedido de la venta ${idVenta}:`, err);
    return null;
  }
}

/** Agrega un laboratorio óptico externo a la lista. */
export async function registrarLaboratorio(laboratorio) {
  const response = await authFetch(`${API_BASE_URL}/laboratorios`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(laboratorio),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) {
    throw new Error(data.message || 'NO SE PUDO REGISTRAR EL LABORATORIO');
  }
  return data.data;
}

/** Quita un laboratorio de la lista (los pedidos ya enviados conservan su historial). */
export async function eliminarLaboratorio(idLaboratorio) {
  const response = await authFetch(`${API_BASE_URL}/laboratorios/${idLaboratorio}`, { method: 'DELETE' });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) {
    throw new Error(data.message || 'NO SE PUDO ELIMINAR EL LABORATORIO');
  }
  return data;
}
