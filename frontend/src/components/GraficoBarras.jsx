import { useState } from 'react';

/** Redondea el máximo hacia arriba a un valor «limpio» (1, 2, 2.5 o 5 × 10ⁿ) para la escala. */
function maximoLimpio(valor) {
  if (!(valor > 0)) return 1;
  const potencia = 10 ** Math.floor(Math.log10(valor));
  const paso = [1, 2, 2.5, 5, 10].find((n) => n * potencia >= valor);
  return paso * potencia;
}

/**
 * Gráfico de barras de una sola serie (un solo color: no necesita leyenda, el título la nombra).
 * - `datos`: [{ clave, etiqueta, valor, detalle }]; `detalle` es una línea extra para el tooltip.
 * - `formatear`: cómo se muestra un valor (p. ej. formatearSoles); `formatearEje`, en la escala (más corto).
 * - `orientacion`: 'vertical' (evolución en el tiempo) u 'horizontal' (ranking por nombre).
 * - `resaltar`: clave de la barra que lleva su valor escrito (p. ej. hoy); si no, la más alta.
 * Cada barra muestra su dato al pasar el mouse o con el teclado, y hay una tabla equivalente
 * para lectores de pantalla.
 */
export default function GraficoBarras({
  titulo, datos, formatear = String, formatearEje = formatear, orientacion = 'vertical', resaltar, alto = 180,
}) {
  const [activa, setActiva] = useState(null);
  const maximo = maximoLimpio(Math.max(0, ...datos.map((d) => Number(d.valor) || 0)));
  const claveEtiquetada = resaltar ?? datos.reduce((mayor, d) => (Number(d.valor) > Number(mayor?.valor ?? -1) ? d : mayor), null)?.clave;
  const porcentaje = (valor) => `${Math.max(0, (Number(valor) || 0) / maximo) * 100}%`;
  const vacio = datos.every((d) => !Number(d.valor));

  const tablaAccesible = (
    <table className="sr-only">
      <caption>{titulo}</caption>
      <tbody>
        {datos.map((d) => (
          <tr key={d.clave}><th scope="row">{d.etiqueta}</th><td>{formatear(d.valor)}</td>{d.detalle && <td>{d.detalle}</td>}</tr>
        ))}
      </tbody>
    </table>
  );

  if (orientacion === 'horizontal') {
    return (
      <figure className="grafico-barras m-0">
        {tablaAccesible}
        <ul aria-hidden="true" className="space-y-2.5">
          {datos.map((d) => (
            <li key={d.clave} className="grid grid-cols-[minmax(7rem,12rem)_1fr_auto] items-center gap-3 text-xs" title={d.detalle ? `${d.etiqueta}: ${formatear(d.valor)} · ${d.detalle}` : undefined}>
              <span className="truncate font-medium text-ink">{d.etiqueta}</span>
              <span className="h-3 rounded-r bg-page">
                <span className="block h-full rounded-r-[4px] bg-accent" style={{ width: porcentaje(d.valor) }} />
              </span>
              <span className="text-right font-semibold tabular-nums text-ink">{formatear(d.valor)}</span>
            </li>
          ))}
        </ul>
      </figure>
    );
  }

  // Con muchas barras se rotulan algunas fechas para que no se encimen
  const cadaCuanto = Math.ceil(datos.length / 10);

  return (
    <figure className="grafico-barras m-0">
      {tablaAccesible}
      <div aria-hidden="true" className="relative pl-14" style={{ height: alto }}>
        {/* Escala: líneas guía tenues en 0, la mitad y el máximo */}
        {[1, 0.5, 0].map((f) => (
          <div key={f} className="absolute left-14 right-0 border-t border-dashed border-line" style={{ bottom: `${f * 100}%` }}>
            <span className="absolute -left-14 w-14 -translate-y-1/2 pr-2 text-right text-[0.625rem] tabular-nums text-subtle">{formatearEje(maximo * f)}</span>
          </div>
        ))}

        <div className="relative flex h-full items-end gap-[2px]">
          {datos.map((d) => {
            const etiquetada = d.clave === claveEtiquetada && Number(d.valor) > 0;
            return (
              <button
                key={d.clave}
                type="button"
                tabIndex={0}
                onMouseEnter={() => setActiva(d.clave)}
                onMouseLeave={() => setActiva(null)}
                onFocus={() => setActiva(d.clave)}
                onBlur={() => setActiva(null)}
                className="group relative flex h-full flex-1 cursor-default items-end justify-center rounded-t outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span
                  className={`block w-full max-w-10 rounded-t-[4px] transition ${activa && activa !== d.clave ? 'bg-accent/40' : 'bg-accent'}`}
                  style={{ height: porcentaje(d.valor), minHeight: Number(d.valor) > 0 ? 2 : 0 }}
                />
                {etiquetada && activa !== d.clave && (
                  <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-[0.625rem] font-semibold tabular-nums text-ink" style={{ bottom: `calc(${porcentaje(d.valor)} + 4px)` }}>
                    {formatear(d.valor)}
                  </span>
                )}
                {activa === d.clave && (
                  <span className="pointer-events-none absolute z-10 whitespace-nowrap rounded-lg border border-line bg-surface px-2.5 py-1.5 text-left text-[0.6875rem] shadow-lg" style={{ bottom: `calc(${porcentaje(d.valor)} + 6px)` }}>
                    <span className="block text-muted">{d.etiqueta}</span>
                    <span className="block font-bold tabular-nums text-ink">{formatear(d.valor)}</span>
                    {d.detalle && <span className="block text-muted">{d.detalle}</span>}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {vacio && (
          <p className="absolute inset-0 flex items-center justify-center pl-14 text-xs text-muted">Sin ventas en estos días.</p>
        )}
      </div>

      {/* Rótulos del eje horizontal */}
      <div aria-hidden="true" className="mt-1.5 flex gap-[2px] pl-14">
        {datos.map((d, i) => (
          <span key={d.clave} className={`flex-1 truncate text-center text-[0.625rem] ${d.clave === resaltar ? 'font-bold text-ink' : 'text-muted'}`}>
            {i % cadaCuanto === 0 || d.clave === resaltar ? d.etiqueta : ''}
          </span>
        ))}
      </div>
    </figure>
  );
}
