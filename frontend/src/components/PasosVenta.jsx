import { Check } from 'lucide-react';

const PASOS = [
  { id: 1, etiqueta: 'Cliente y venta' },
  { id: 2, etiqueta: 'Pago' },
];

/**
 * Indicador del proceso de una venta: Cliente y venta → Pago. La venta termina al pagar; el
 * pedido al laboratorio se gestiona aparte, en el módulo Pedidos.
 * `actual` es el paso en curso y `hechos` los ya completados.
 */
export default function PasosVenta({ actual, hechos = [] }) {
  return (
    <ol aria-label="Pasos de la venta" className="mb-5 flex flex-wrap items-center gap-x-2 gap-y-2 text-xs">
      {PASOS.map((paso, indice) => {
        const hecho = hechos.includes(paso.id);
        const enCurso = paso.id === actual;
        return (
          <li key={paso.id} aria-current={enCurso ? 'step' : undefined} className="flex items-center gap-2">
            {indice > 0 && <span aria-hidden="true" className="h-px w-5 bg-line" />}
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full border text-[0.6875rem] font-bold ${
                hecho
                  ? 'border-ok-line bg-ok-bg text-ok'
                  : enCurso
                    ? 'border-brand bg-brand-solid text-on-brand'
                    : 'border-field bg-surface text-muted'
              }`}
            >
              {hecho ? <Check aria-hidden="true" className="h-3.5 w-3.5" /> : indice + 1}
            </span>
            <span className={enCurso ? 'font-bold text-ink' : 'font-medium text-muted'}>
              {paso.etiqueta}
              {hecho && <span className="sr-only"> (completado)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
