// Etiquetas legibles de los códigos que guarda la API: se definen una sola vez para todas las pantallas.

/** Medios de pago (tabla medio_pago, RF-13), en el orden en que se ofrecen al cobrar. */
export const MEDIOS_PAGO = [
  { id: 1, nombre: 'Efectivo' },
  { id: 2, nombre: 'Yape' },
  { id: 3, nombre: 'Plin' },
  { id: 4, nombre: 'Transferencia' },
  { id: 5, nombre: 'Tarjeta POS' },
];

/** Estados del pedido al laboratorio (RD-11). */
export const ESTADOS_PEDIDO = {
  PENDIENTE: 'Pendiente de envío',
  EN_LABORATORIO: 'Enviado al laboratorio',
  LISTO: 'Listo para entregar',
  ENTREGADO: 'Entregado',
  CANCELADO: 'Cancelado',
};

export const nombreMedioPago = (id) => MEDIOS_PAGO.find((m) => m.id === Number(id))?.nombre ?? 'Medio de pago';
export const nombreEstadoPedido = (estado) => ESTADOS_PEDIDO[estado] ?? estado;
