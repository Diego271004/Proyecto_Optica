import { CAMPOS_MEDIDAS } from '../utils/medidas';

/**
 * Campos de la receta (OD, OI, ADD y DP). Se usa al registrar las lunas de una venta y, si hace
 * falta corregirlas, en el pedido al laboratorio. Las reglas están en utils/medidas.
 */
export default function FormularioMedidas({ medidas, onCambiar, idPrefijo = 'medidas' }) {
  const ejeRequerido = (campo) =>
    (campo === 'odEje' && medidas.odCilindro !== '' && Number(medidas.odCilindro) !== 0) ||
    (campo === 'oiEje' && medidas.oiCilindro !== '' && Number(medidas.oiCilindro) !== 0);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {CAMPOS_MEDIDAS.map(([campo, etiqueta, min, max, step, obligatorio, ayuda]) => (
          <label key={campo} className="block text-xs font-medium text-muted">
            {etiqueta}
            {(obligatorio || ejeRequerido(campo)) && <span className="text-danger"> *</span>}
            <input
              type="number"
              inputMode="decimal"
              min={min}
              max={max}
              step={step}
              value={medidas[campo]}
              onChange={(e) => onCambiar(campo, e.target.value)}
              aria-describedby={`${idPrefijo}-ayuda-${campo}`}
              className="mt-1 h-10 w-full rounded-lg border border-field bg-surface px-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand"
            />
            <span id={`${idPrefijo}-ayuda-${campo}`} className="mt-1 block text-[0.6875rem] font-normal text-muted">
              {ayuda}
            </span>
          </label>
        ))}
      </div>
      <label className="block text-xs font-medium text-muted">
        Observaciones de la receta
        <input
          type="text"
          maxLength={500}
          value={medidas.observaciones}
          onChange={(e) => onCambiar('observaciones', e.target.value)}
          className="mt-1 h-10 w-full rounded-lg border border-field bg-surface px-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand"
        />
      </label>
    </div>
  );
}
