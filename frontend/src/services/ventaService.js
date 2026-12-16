import { authFetch } from './apiClient';
import { API_URL } from '../config/api';
import { obtenerPedidoPorVenta } from './pedidoService';
import { obtenerEntregaPorPedido } from './entregaService';
const API_BASE_URL = `${API_URL}/api/venta`;

export async function registrarVenta(ventaData) {
  const response = await authFetch(API_BASE_URL, {
    method: 'POST',
    idempotente: true,
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(ventaData),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    const errorMsg = data.message || 'ERROR DE CONEXIÓN. INTENTE MÁS TARDE';
    throw new Error(errorMsg);
  }

  return data;
}

export async function actualizarVenta(idVenta, ventaData) {
  const response = await authFetch(`${API_BASE_URL}/${idVenta}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(ventaData),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) {
    throw new Error(data.message || 'ERROR AL ACTUALIZAR VENTA');
  }
  return data;
}

export async function anularVenta(idVenta) {
  const response = await authFetch(`${API_BASE_URL}/${idVenta}`, {
    method: 'DELETE',
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) {
    throw new Error(data.message || 'ERROR AL ANULAR VENTA');
  }
  return data;
}

/**
 * Una página del historial de ventas, filtrada en el servidor.
 * filtros: { texto, estadoPago, vendedora, desde, hasta, pagina, tamano, idSede }
 * Devuelve { ventas, total, pagina, tamano }.
 */
export async function listarVentas(filtros = {}) {
  const params = new URLSearchParams();
  Object.entries(filtros).forEach(([clave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== '') params.set(clave, valor);
  });
  const consulta = params.toString();

  const response = await authFetch(consulta ? `${API_BASE_URL}?${consulta}` : API_BASE_URL, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error('ERROR DE CONEXIÓN. INTENTE MÁS TARDE');
  }

  const data = await response.json();
  return {
    ventas: Array.isArray(data.data) ? data.data : [],
    total: Number(data.total) || 0,
    pagina: Number(data.pagina) || 1,
    tamano: Number(data.tamano) || 50,
  };
}

export async function obtenerVentaPorId(idVenta) {
  const response = await authFetch(`${API_BASE_URL}/${idVenta}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error('VENTA NO ENCONTRADA');
  }

  const data = await response.json();
  return data.data || data;
}

export async function listarProductos(criterio = '') {
  const url = criterio
    ? `${API_BASE_URL}/productos?criterio=${encodeURIComponent(criterio)}`
    : `${API_BASE_URL}/productos`;

  const response = await authFetch(url, {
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

/** Venta con su pedido de laboratorio y su entrega, para la línea de tiempo del detalle. */
export async function cargarHistorialVenta(idVenta) {
  const venta = await obtenerVentaPorId(idVenta);
  const pedido = venta.tieneLunas ? await obtenerPedidoPorVenta(idVenta) : null;
  const entrega = pedido?.estado === 'ENTREGADO'
    ? await obtenerEntregaPorPedido(pedido.idPedido).catch(() => null)
    : null;
  return { venta, pedido, entrega };
}
