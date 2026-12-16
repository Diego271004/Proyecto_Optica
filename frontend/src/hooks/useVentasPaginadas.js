import { useEffect, useRef, useState } from 'react';
import { listarVentas } from '../services/ventaService';
import { FILAS_POR_PAGINA } from './usePaginacion';

const ESPERA_ESCRITURA_MS = 300;

/**
 * Historial de ventas paginado en el servidor (RNF-05, RNF-15): cada petición trae solo una página,
 * ya filtrada. Al cambiar los filtros vuelve a la primera página; lo que se escribe en el buscador
 * se envía cuando la usuaria deja de escribir, no en cada tecla.
 * Devuelve las ventas de la página, el objeto que usa <Paginacion> y `recargar` (tras editar o anular).
 */
export function useVentasPaginadas(filtros, { activo = true } = {}) {
  const clave = JSON.stringify(filtros);
  const [pagina, setPagina] = useState(1);
  const [claveAnterior, setClaveAnterior] = useState(clave);
  if (clave !== claveAnterior) {
    setClaveAnterior(clave);
    setPagina(1);
  }

  const [recargas, setRecargas] = useState(0);
  const [resultado, setResultado] = useState({ ventas: [], total: 0, pagina: 1, tamano: FILAS_POR_PAGINA });
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const textoAnterior = useRef(filtros.texto);

  useEffect(() => {
    if (!activo) return undefined;
    const consulta = JSON.parse(clave);
    const retardo = consulta.texto !== textoAnterior.current ? ESPERA_ESCRITURA_MS : 0;
    textoAnterior.current = consulta.texto;
    let vigente = true;

    const temporizador = setTimeout(async () => {
      setCargando(true);
      try {
        const datos = await listarVentas({ ...consulta, pagina, tamano: FILAS_POR_PAGINA });
        if (vigente) {
          setResultado(datos);
          setError('');
        }
      } catch (err) {
        if (vigente) setError(err.message || 'ERROR DE CONEXIÓN. INTENTE MÁS TARDE');
      } finally {
        if (vigente) setCargando(false);
      }
    }, retardo);

    return () => {
      vigente = false;
      clearTimeout(temporizador);
    };
  }, [clave, pagina, recargas, activo]);

  const { total, tamano } = resultado;
  const totalPaginas = Math.max(1, Math.ceil(total / tamano));
  const actual = Math.min(resultado.pagina, totalPaginas);
  const inicio = (actual - 1) * tamano;

  return {
    ventas: activo ? resultado.ventas : [],
    cargando: activo && cargando,
    error,
    recargar: () => setRecargas((n) => n + 1),
    paginacion: {
      pagina: actual,
      totalPaginas,
      total,
      desde: total === 0 ? 0 : inicio + 1,
      hasta: Math.min(inicio + tamano, total),
      irA: (n) => setPagina(Math.min(Math.max(1, n), totalPaginas)),
    },
  };
}
