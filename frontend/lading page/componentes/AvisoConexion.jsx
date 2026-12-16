import useConexionNavegador from '../hooks/useConexionNavegador';

/**
 * Aviso discreto del estado del navegador. La landing se renderiza igual sin
 * conexión y el enlace al login sigue disponible; no se consulta la API.
 */
export default function AvisoConexion() {
  const { estado, reintentar } = useConexionNavegador();

  return (
    <div
      className={`lp-conexion ${estado !== 'en-linea' ? 'lp-conexion-alerta' : ''}`}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <div className="lp-contenedor lp-conexion-fila">
        {estado === 'en-linea' && (
          <span className="lp-estado-linea">
            <span className="lp-punto" aria-hidden="true" />
            En línea
          </span>
        )}
        {estado === 'recuperada' && (
          <span className="lp-estado-linea lp-estado-ok">
            <span className="lp-punto" aria-hidden="true" />
            Conexión recuperada
          </span>
        )}
        {estado === 'sin-conexion' && (
          <>
            <span className="lp-estado-linea lp-estado-error">
              <span className="lp-punto" aria-hidden="true" />
              Sin conexión. Revisa tu internet y pulsa Reintentar.
            </span>
            <button type="button" className="lp-reintentar" onClick={reintentar}>
              Reintentar
            </button>
          </>
        )}
      </div>
    </div>
  );
}
