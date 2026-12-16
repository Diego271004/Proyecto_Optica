import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import FormularioMedidas from './FormularioMedidas';
import CampoMonto, { esMontoEnSoles } from './CampoMonto';
import {
  MEDIDAS_VACIAS,
  tipoLunaDesdeTexto,
  resumirMedidas,
  validarMedidas,
} from '../utils/medidas';

const MAX_PRECIO = 20000;
const NUEVA = 'nueva';
const FORMULARIO_VACIO = { tipoTexto: '', precio: '', medidas: { ...MEDIDAS_VACIAS } };

const formularioDe = (luna) => ({
  tipoTexto: luna.descripcionLibre ?? luna.descripcion,
  precio: String(luna.precioUnitario),
  medidas: luna.medidas || luna.medidasGuardadas || { ...MEDIDAS_VACIAS },
});

/**
 * Lunas de laboratorio de la venta (una o varias, p. ej. un par para lejos y otro para cerca).
 * Cada par lleva el tipo de luna escrito libre (p. ej. «Poli blue antirreflejo»), su precio y sus
 * medidas. Los pares agregados se listan
 * con «Editar» y «Quitar», y debajo está «Agregar otra luna». Las medidas se guardan como receta
 * del cliente al registrar la venta, para que el pedido al laboratorio no las vuelva a pedir.
 *
 * `onGuardar(datos, clave)` agrega (clave null) o reemplaza un par; `onQuitar(clave)` lo quita.
 */
export default function LunasVenta({ lunas, onGuardar, onQuitar }) {
  // Qué se está editando: NUEVA (un par nuevo), la clave de un par existente, o null (formulario cerrado)
  const [editando, setEditando] = useState(lunas.length ? null : NUEVA);
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);
  const [error, setError] = useState('');

  const lunaEditada = lunas.find((l) => l.clave === editando) || null;
  // Si el par que se editaba se quitó desde el detalle, el formulario se cierra
  const abierto = editando === NUEVA || Boolean(lunaEditada) || lunas.length === 0;

  const cambiar = (campo, valor) => setFormulario((actual) => ({ ...actual, [campo]: valor }));

  const abrir = (luna = null) => {
    setFormulario(luna ? formularioDe(luna) : FORMULARIO_VACIO);
    setError('');
    setEditando(luna ? luna.clave : NUEVA);
  };

  const cerrar = () => {
    setError('');
    setEditando(null);
  };

  const guardar = () => {
    const { tipoTexto, precio, medidas } = formulario;
    const precioNum = Number(precio);
    // El tipo es libre; si menciona el diseño (bifocal, multifocal…) se usa para exigir la ADD
    const tipoLuna = tipoLunaDesdeTexto(tipoTexto);
    if (!tipoTexto.trim()) return setError('Escriba el tipo de luna (por ejemplo, Poli blue antirreflejo).');
    if (!(esMontoEnSoles(precio) && precioNum > 0 && precioNum <= MAX_PRECIO)) {
      return setError(`El precio de las lunas debe estar entre S/ 0.10 y S/ ${MAX_PRECIO.toLocaleString('es-PE')}.`);
    }
    const problema = validarMedidas(medidas, tipoLuna);
    if (problema) return setError(problema);

    // Si las medidas no cambiaron respecto de la receta ya guardada, se reutiliza esa receta
    const sinCambios = lunaEditada?.idPrescripcion && lunaEditada?.medidasGuardadas
      && JSON.stringify(lunaEditada.medidasGuardadas) === JSON.stringify(medidas);

    onGuardar({
      tipoLuna: tipoLuna || null,
      descripcion: tipoTexto.trim(),
      descripcionLibre: tipoTexto.trim(),
      precioUnitario: precioNum,
      idPrescripcion: sinCambios ? lunaEditada.idPrescripcion : null,
      idClienteReceta: sinCambios ? lunaEditada.idClienteReceta : null,
      medidas: sinCambios ? null : medidas,
      medidasGuardadas: sinCambios ? lunaEditada.medidasGuardadas : null,
      resumenMedidas: resumirMedidas(medidas),
    }, lunaEditada?.clave ?? null);
    cerrar();
  };

  return (
    <div className="space-y-3">
      {lunas.map((luna, indice) => (luna.clave === editando ? null : (
        <div key={luna.clave} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-tint-line bg-tint p-3 text-xs">
          <div className="space-y-1">
            <p className="font-bold text-ink">
              {lunas.length > 1 && <span className="text-brand">Par {indice + 1} · </span>}
              {luna.descripcion} · S/ {Number(luna.precioUnitario).toFixed(2)}
            </p>
            <p className="text-muted">Medidas: {luna.resumenMedidas}</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => abrir(luna)}
              className="flex cursor-pointer items-center gap-1 rounded-md border border-brand bg-surface px-2.5 py-1.5 font-semibold text-brand hover:bg-page"
            >
              <Pencil aria-hidden="true" className="h-3.5 w-3.5" /> Editar
            </button>
            <button
              type="button"
              onClick={() => onQuitar(luna.clave)}
              className="flex cursor-pointer items-center gap-1 rounded-md border border-danger-line bg-surface px-2.5 py-1.5 font-semibold text-danger hover:bg-danger-bg"
            >
              <Trash2 aria-hidden="true" className="h-3.5 w-3.5" /> Quitar
            </button>
          </div>
        </div>
      )))}

      {!abierto && (
        <button
          type="button"
          onClick={() => abrir()}
          className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-brand text-xs font-semibold text-brand transition hover:bg-tint"
        >
          <Plus aria-hidden="true" className="h-4 w-4" /> Agregar otra luna
        </button>
      )}

      {abierto && (
        <div className={`space-y-4 ${lunas.length ? 'rounded-lg border border-gray-200 p-3' : ''}`}>
          {lunas.length > 0 && (
            <p className="text-xs font-bold text-ink">{lunaEditada ? 'Editar luna' : 'Otra luna'}</p>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
            <label className="block text-xs font-semibold text-ink sm:col-span-5">
              Tipo de luna <span className="text-danger">*</span>
              <input
                type="text"
                maxLength={150}
                value={formulario.tipoTexto}
                onChange={(e) => cambiar('tipoTexto', e.target.value)}
                placeholder="Ej. Poli blue antirreflejo, Resina monofocal"
                className="mt-1 h-10 w-full rounded-lg border border-field px-3 text-xs font-normal text-ink outline-none focus:border-brand"
              />
            </label>
            <label className="block text-xs font-semibold text-ink">
              Precio <span className="text-danger">*</span>
              <CampoMonto
                maxLength={8}
                value={formulario.precio}
                onChange={(precio) => cambiar('precio', precio)}
                placeholder="Ej. 120"
                className="mt-1 h-10 w-full rounded-lg border border-field px-3 text-xs font-normal text-ink outline-none focus:border-brand"
              />
            </label>
          </div>

          <section className="rounded-lg border border-gray-200 bg-page p-4">
            <h4 className="mb-3 border-b border-gray-200 pb-2 text-sm font-bold text-ink">
              Medidas de la receta <span className="text-danger">*</span>
              <span className="ml-2 text-xs font-normal text-muted">OD: ojo derecho · OI: ojo izquierdo</span>
            </h4>
            <FormularioMedidas
              idPrefijo="lunas-venta"
              medidas={formulario.medidas}
              onCambiar={(campo, valor) => cambiar('medidas', { ...formulario.medidas, [campo]: valor })}
            />
          </section>

          {error && (
            <p role="alert" className="rounded-lg border border-danger-line bg-danger-bg p-3 text-xs font-semibold text-danger">{error}</p>
          )}

          <div className="flex justify-end gap-2">
            {lunas.length > 0 && (
              <button
                type="button"
                onClick={cerrar}
                className="h-10 cursor-pointer rounded-lg border border-field px-4 text-xs font-medium text-muted hover:bg-page"
              >
                Cancelar
              </button>
            )}
            <button
              type="button"
              onClick={guardar}
              className="flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-brand px-4 text-xs font-semibold text-brand transition hover:bg-tint"
            >
              <Plus aria-hidden="true" className="h-4 w-4" />
              {lunaEditada ? 'Actualizar luna' : 'Agregar luna a la venta'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
