import { useId } from 'react';
import { NotebookPen } from 'lucide-react';

/** Fecha y hora actuales de Lima en el formato de un campo datetime-local (AAAA-MM-DDTHH:mm). */
export const ahoraLima = () =>
  new Date().toLocaleString('sv-SE', { timeZone: 'America/Lima' }).slice(0, 16).replace(' ', 'T');

/**
 * Venta anotada en el cuaderno de contingencia (RN-15): al volver la conexión se registra marcando
 * esta casilla y escribiendo la fecha y hora anotadas. Las ventas del cuaderno se registran en orden.
 * valor: { activa: boolean, fecha: 'AAAA-MM-DDTHH:mm' }.
 */
export default function CampoContingencia({ valor, onCambiar, deshabilitado = false }) {
  const id = useId();
  return (
    <fieldset className="mt-4 rounded-lg border border-field bg-page px-3 py-2.5 text-sm" disabled={deshabilitado}>
      <legend className="sr-only">Venta del cuaderno de contingencia</legend>
      <label className="flex cursor-pointer items-start gap-2 font-semibold text-ink">
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4"
          checked={valor.activa}
          onChange={(e) => onCambiar({ activa: e.target.checked, fecha: valor.fecha || ahoraLima() })}
        />
        <span className="flex items-center gap-1.5">
          <NotebookPen aria-hidden="true" className="h-4 w-4" /> Venta del cuaderno de contingencia
        </span>
      </label>
      {valor.activa && (
        <div className="mt-2">
          <label htmlFor={id} className="text-xs font-semibold text-muted">Fecha y hora anotadas en el cuaderno</label>
          <input
            id={id}
            type="datetime-local"
            required
            max={ahoraLima()}
            value={valor.fecha}
            onChange={(e) => onCambiar({ ...valor, fecha: e.target.value })}
            className="mt-1 h-10 w-full rounded-lg border border-field bg-surface px-3 text-sm text-ink"
          />
          <p className="mt-1 text-xs text-muted">Registre las ventas del cuaderno en el orden en que se anotaron.</p>
        </div>
      )}
    </fieldset>
  );
}
