import { authFetch } from './apiClient';
import { API_URL } from '../config/api';
const API_BASE_URL = `${API_URL}/api/producto`;

export async function listarProductos(criterio = '', categoria = 'TODAS', incluirDeBaja = false) {
  const params = new URLSearchParams();
  if (criterio) params.append('criterio', criterio);
  if (categoria && categoria !== 'TODAS') params.append('categoria', categoria);
  if (incluirDeBaja) params.append('incluirDeBaja', 'true');

  const url = `${API_BASE_URL}?${params.toString()}`;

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

export async function obtenerProductoPorId(id) {
  const response = await authFetch(`${API_BASE_URL}/${id}`, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
  });

  if (!response.ok) {
    throw new Error('PRODUCTO NO ENCONTRADO');
  }

  const data = await response.json();
  return data.data || data;
}

export async function crearProducto(productoData) {
  const response = await authFetch(API_BASE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(productoData),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    const errorMsg = data.message || 'ERROR AL REGISTRAR PRODUCTO';
    throw new Error(errorMsg);
  }

  return data;
}

export async function actualizarProducto(id, productoData) {
  const response = await authFetch(`${API_BASE_URL}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(productoData),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    const errorMsg = data.message || 'ERROR AL ACTUALIZAR PRODUCTO';
    throw new Error(errorMsg);
  }

  return data;
}

export async function darDeBajaProducto(id) {
  const response = await authFetch(`${API_BASE_URL}/${id}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    const errorMsg = data.message || 'ERROR AL DAR DE BAJA EL PRODUCTO';
    throw new Error(errorMsg);
  }

  return data;
}
