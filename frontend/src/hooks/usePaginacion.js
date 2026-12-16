import { useState } from 'react';

export const FILAS_POR_PAGINA = 50;

/**
 * Divide una lista en páginas para que la tabla dibuje solo las filas visibles (RNF-05): con miles de
 * ventas, dibujarlas todas a la vez deja la pantalla sin responder.
 * `clave` resume los filtros aplicados: cuando cambia, se vuelve a la primera página.
 */
export function usePaginacion(lista, { tamano = FILAS_POR_PAGINA, clave = '' } = {}) {
  const [pagina, setPagina] = useState(1);
  const [claveAnterior, setClaveAnterior] = useState(clave);

  // Filtros nuevos: primera página (ajuste durante el render, sin un efecto adicional)
  if (clave !== claveAnterior) {
    setClaveAnterior(clave);
    setPagina(1);
  }

  const total = lista.length;
  const totalPaginas = Math.max(1, Math.ceil(total / tamano));
  const actual = Math.min(pagina, totalPaginas); // si la lista se acorta, no queda en una página vacía
  const inicio = (actual - 1) * tamano;

  return {
    visibles: lista.slice(inicio, inicio + tamano),
    pagina: actual,
    totalPaginas,
    total,
    desde: total === 0 ? 0 : inicio + 1,
    hasta: Math.min(inicio + tamano, total),
    irA: (n) => setPagina(Math.min(Math.max(1, n), totalPaginas)),
  };
}
