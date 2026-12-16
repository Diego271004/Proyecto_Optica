import { authFetch, leerToken } from './apiClient';
import * as signalR from '@microsoft/signalr';
import { API_URL } from '../config/api';
import { urlApiActiva } from './conmutacion';

const API_BASE_URL = `${API_URL}/api/alerta`;
// El hub se conecta a la instancia en uso (A o B) al crearse la conexión
const urlHub = () => `${urlApiActiva()}/hubs/alertas`;

let hubConnection = null;

export async function listarAlertas(idSede = null, estado = 'ACTIVA') {
  const params = new URLSearchParams();
  if (idSede) params.append('idSede', idSede);
  if (estado && estado !== 'TODAS') params.append('estado', estado);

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

export async function obtenerConteoAlertas(idSede = null) {
  const url = idSede ? `${API_BASE_URL}/conteo?idSede=${idSede}` : `${API_BASE_URL}/conteo`;

  const response = await authFetch(url, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
  });

  if (!response.ok) {
    return 0;
  }

  const data = await response.json();
  return data.conteo ?? 0;
}

export async function atenderAlerta(idAlerta, observaciones = '') {
  const response = await authFetch(`${API_BASE_URL}/${idAlerta}/atender`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ observaciones }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    const errorMsg = data.message || 'ERROR AL ATENDER ALERTA';
    throw new Error(errorMsg);
  }

  return data;
}

let inicioHub = null;

/**
 * Conexión única al hub de alertas (stock y seguridad). `listo` se resuelve cuando la conexión
 * quedó abierta, o con false si no se pudo (las pantallas siguen con su consulta periódica).
 */
export function obtenerHubAlertas() {
  if (!hubConnection) {
    hubConnection = new signalR.HubConnectionBuilder()
      .withUrl(urlHub(), {
        skipNegotiation: false,
        transport: signalR.HttpTransportType.WebSockets | signalR.HttpTransportType.LongPolling,
      })
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Warning)
      .build();
    inicioHub = hubConnection
      .start()
      .then(() => true)
      .catch((err) => {
        console.warn('No se pudo conectar a SignalR (se usará la consulta periódica):', err.message);
        return false;
      });
  }
  return { hub: hubConnection, listo: inicioHub };
}

/**
 * Cierra la conexión al hub al terminar la sesión: los grupos (sede y seguridad) pertenecen a la
 * conexión, así que la siguiente persona que entre empieza con una conexión nueva sin suscripciones.
 */
export async function cerrarHubAlertas() {
  const anterior = hubConnection;
  hubConnection = null;
  inicioHub = null;
  if (anterior) await anterior.stop().catch(() => {});
}

/**
 * Suscribe la conexión a un grupo del hub (solo de la Administradora) y lo repite al reconectarse.
 * Cada grupo se pide una vez por conexión; al cerrar sesión se crea una conexión nueva.
 */
const gruposPedidos = new WeakMap();
export function suscribirGrupoAlertas(metodo) {
  const { hub, listo } = obtenerHubAlertas();
  const pedidos = gruposPedidos.get(hub) ?? new Set();
  if (!pedidos.has(metodo)) {
    pedidos.add(metodo);
    gruposPedidos.set(hub, pedidos);
    const suscribir = () => hub.invoke(metodo, leerToken() || '').catch(() => false);
    hub.onreconnected(suscribir);
    listo.then((conectado) => conectado && suscribir());
  }
  return hub;
}

/**
 * Alertas de stock en tiempo real (RF-24): el hub solo las envía a la Administradora.
 * Devuelve la función para dejar de escuchar.
 */
export function iniciarSignalRAlertas(onAlertaRecibida) {
  const hub = suscribirGrupoAlertas('SuscribirStock');
  const manejar = (alerta) => onAlertaRecibida?.(alerta);
  hub.on('RecibirAlertaStock', manejar);
  return () => hub.off('RecibirAlertaStock', manejar);
}
