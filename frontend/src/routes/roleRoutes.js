/**
 * Roles de SIGEO, vistas permitidas a cada uno y permisos de supervisión.
 * El backend aplica los mismos permisos (SIGEO.API/Security/Roles.cs): aquí solo se evita
 * mostrar lo que el rol no puede usar.
 *
 * - Administradora: control total de la tienda.
 * - Vendedora: atiende (ventas, clientes, cobros, pedidos y entregas) y consulta productos.
 */

export const ROL_ADMINISTRADORA = 'ADMINISTRADORA_GENERAL';
export const ROL_VENDEDORA = 'VENDEDORA';

export const NOMBRES_ROL = {
  [ROL_ADMINISTRADORA]: 'Administradora',
  [ROL_VENDEDORA]: 'Vendedora',
};

// Atención en tienda: lo que hacen ambos roles
const VISTAS_ATENCION = [
  'panel-sede',
  'clientes',
  'ficha',
  'ventas',
  'venta',
  'cobrar',
  'pedidos',
  'entregas',
  'productos',
  'inventario',
];

export const VISTAS_VENDEDORA = VISTAS_ATENCION;
export const VISTAS_ADMINISTRADORA = [...VISTAS_ATENCION, 'egresos', 'reportes', 'usuarios-roles', 'seguridad'];

/** Ambos roles trabajan en la tienda (sede única): usan el mismo menú y los mismos atajos. */
export const esRolTienda = (rol) => rol === ROL_ADMINISTRADORA || rol === ROL_VENDEDORA;

/**
 * Supervisión: editar y anular ventas, registrar egresos, gestionar catálogo, stock y alertas,
 * ver costos y reportes, y administrar cuentas. Solo la administradora.
 */
export const puedeSupervisar = (rol) => rol === ROL_ADMINISTRADORA;

/** Vista inicial tras iniciar sesión: el panel de la tienda para ambos roles. */
export function obtenerRutaPorDefecto() {
  return 'panel-sede';
}

/** Indica si una vista está permitida para el rol actual. */
export function esRutaPermitida(rol, vista) {
  if (rol === ROL_ADMINISTRADORA) return VISTAS_ADMINISTRADORA.includes(vista);
  if (rol === ROL_VENDEDORA) return VISTAS_VENDEDORA.includes(vista);
  return false;
}
