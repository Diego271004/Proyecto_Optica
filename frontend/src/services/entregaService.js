import { authFetch } from './apiClient';
import { API_URL } from '../config/api';
const API_BASE_URL = `${API_URL}/api/entrega`;

export async function listarPedidosParaEntrega(idSede = null, estado = null) {
  const params = new URLSearchParams();
  if (idSede) params.append('idSede', idSede);
  if (estado && estado !== 'TODOS') params.append('estado', estado);

  const url = `${API_BASE_URL}/pedidos-pendientes?${params.toString()}`;

  const response = await authFetch(url, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
  });

  if (!response.ok) {
    throw new Error('ERROR DE CONEXIÓN. INTENTE MÁS TARDE');
  }

  const data = await response.json();
  return Array.isArray(data) ? data : (data.data || []);
}

export async function registrarEntrega(entregaData) {
  const response = await authFetch(API_BASE_URL, {
    method: 'POST',
    idempotente: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entregaData),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    // Si la venta mantiene saldo > 0: "NO SE PUEDE ENTREGAR EL PEDIDO PORQUE TIENE UN SALDO PENDIENTE" (MSG-15)
    // Si ya fue entregado: "EL PEDIDO YA FUE ENTREGADO" (MSG-16)
    const errorMsg = data.message || 'NO SE PUEDE ENTREGAR EL PEDIDO PORQUE TIENE UN SALDO PENDIENTE';
    throw new Error(errorMsg);
  }

  return data;
}

export async function obtenerEntregaPorPedido(idPedido) {
  const response = await authFetch(`${API_BASE_URL}/pedido/${idPedido}`, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
  });

  if (!response.ok) {
    throw new Error('EL PEDIDO AÚN NO HA SIDO ENTREGADO');
  }

  const data = await response.json();
  return data.data || data;
}
