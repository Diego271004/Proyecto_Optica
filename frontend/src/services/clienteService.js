import { authFetch } from './apiClient';
import { API_URL } from '../config/api';
const API_BASE_URL = `${API_URL}/api/cliente`;

export async function registrarCliente(clienteData) {
  const response = await authFetch(API_BASE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(clienteData),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    const errorMsg = data.message || data.mensaje || data.error || 'ERROR DE CONEXIÓN. INTENTE MÁS TARDE';
    if (errorMsg.includes('EL CLIENTE YA EXISTE')) {
      throw new Error('EL CLIENTE YA EXISTE');
    }
    throw new Error(errorMsg);
  }

  return data;
}

export async function actualizarCliente(idCliente, clienteData) {
  const response = await authFetch(`${API_BASE_URL}/${idCliente}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(clienteData),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    const errorMsg = data.message || data.mensaje || data.error || 'ERROR DE CONEXIÓN. INTENTE MÁS TARDE';
    if (errorMsg.includes('EL CLIENTE YA EXISTE')) {
      throw new Error('EL CLIENTE YA EXISTE');
    }
    throw new Error(errorMsg);
  }

  return data;
}

export async function buscarClientes(criterio = '') {
  const url = criterio ? `${API_BASE_URL}?criterio=${encodeURIComponent(criterio)}` : API_BASE_URL;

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

export async function obtenerClientePorId(idCliente) {
  const response = await authFetch(`${API_BASE_URL}/${idCliente}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error('CLIENTE NO ENCONTRADO');
  }

  const data = await response.json();
  return data.data || data;
}

export async function obtenerHistorialCliente(idCliente) {
  const response = await authFetch(`${API_BASE_URL}/${idCliente}/historial`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error('ERROR DE CONEXIÓN. INTENTE MÁS TARDE');
  }

  const data = await response.json();
  return data.data || data;
}
