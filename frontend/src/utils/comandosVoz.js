/**
 * Convierte una frase dicha por la usuaria en una acción del sistema.
 * Es una función pura (sin React ni navegador) para poder probarla por separado.
 *
 * Devuelve uno de:
 *   { tipo: 'navegar', vista, nombre }   "ir a pedidos", "abrir ventas", "inventario"
 *   { tipo: 'nuevaVenta' }                "nueva venta", "registrar venta"
 *   { tipo: 'buscarCliente', criterio }   "buscar cliente Juan Pérez"
 *   { tipo: 'modoOscuro' } | { tipo: 'textoMas' } | { tipo: 'textoMenos' }
 *   { tipo: 'ayuda' }                     "ayuda", "qué puedo decir"
 *   null                                   si no se entendió
 */

// Palabras clave → pantalla. Se revisan en orden: las frases más específicas primero.
export const DESTINOS_VOZ = [
  { claves: ['usuarios', 'roles'], vista: 'usuarios-roles', nombre: 'Usuarios y roles' },
  { claves: ['productos', 'inventario', 'stock'], vista: 'productos', nombre: 'Productos e inventario' },
  { claves: ['pedidos', 'laboratorio'], vista: 'pedidos', nombre: 'Pedidos' },
  { claves: ['entregas', 'entregar'], vista: 'entregas', nombre: 'Entregas' },
  { claves: ['egresos', 'gastos'], vista: 'egresos', nombre: 'Egresos' },
  { claves: ['reportes', 'reporte'], vista: 'reportes', nombre: 'Reportes' },
  { claves: ['clientes'], vista: 'clientes', nombre: 'Clientes' },
  { claves: ['ventas'], vista: 'ventas', nombre: 'Ventas' },
  { claves: ['inicio', 'panel', 'principal'], vista: 'panel-sede', nombre: 'Inicio' },
];

export function normalizarFrase(frase) {
  return String(frase || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[¿?¡!.,;:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function interpretarComando(frase) {
  const t = normalizarFrase(frase);
  if (!t) return null;

  if (/\b(ayuda|que puedo decir|comandos|que puedo hacer)\b/.test(t)) return { tipo: 'ayuda' };

  // "buscar cliente Juan Pérez", "busca al cliente Pérez", "buscar a Juan"
  const busqueda = t.match(/\bbusca(?:r)?\b(.*)$/);
  if (busqueda) {
    const criterio = busqueda[1].replace(/^\s*((a|al|el|la|los|un|una)\s+)*(clientes?\s*)?((a|al)\s+)?/, '').trim();
    return criterio ? { tipo: 'buscarCliente', criterio } : { tipo: 'navegar', ...destino('clientes') };
  }

  if (/\b(nueva venta|registrar (una )?venta|vender|hacer (una )?venta)\b/.test(t)) return { tipo: 'nuevaVenta' };
  if (/\bmodo (oscuro|claro|noche|dia)\b/.test(t)) return { tipo: 'modoOscuro' };
  if (/\b(texto|letra)s? (mas )?(grande|grandes)\b|\b(aumentar|agrandar) (el )?(texto|letra)/.test(t)) return { tipo: 'textoMas' };
  if (/\b(texto|letra)s? (mas )?(pequena|pequeno|chica|normal)\b|\b(reducir|achicar) (el )?(texto|letra)/.test(t)) return { tipo: 'textoMenos' };

  const encontrado = DESTINOS_VOZ.find((d) => d.claves.some((c) => new RegExp(`\\b${c}\\b`).test(t)));
  return encontrado ? { tipo: 'navegar', vista: encontrado.vista, nombre: encontrado.nombre } : null;
}

function destino(vista) {
  const d = DESTINOS_VOZ.find((x) => x.vista === vista);
  return { vista: d.vista, nombre: d.nombre };
}

/** Frase de ayuda con lo que se puede decir (se muestra y se lee). */
export const AYUDA_VOZ =
  'Puede decir: nueva venta; buscar cliente y el nombre; ir a ventas, clientes, pedidos, entregas, ' +
  'productos, egresos, reportes o inicio; modo oscuro; texto más grande o texto normal.';
