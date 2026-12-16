import { useState, useEffect } from 'react';
import BotonEscuchar from './BotonEscuchar';
import { CreditCard, Plus, X, Check, AlertTriangle } from 'lucide-react';
import { registrarPago, obtenerPagosPorVenta } from '../services/pagoService';
import { useNotificaciones } from './NotificacionesProvider';
import CampoMonto from './CampoMonto';
import { MEDIOS_PAGO } from '../utils/catalogos';

const ANTICIPO_MINIMO = 50;

/**
 * Cobro de una venta: importes, medios de pago (pago mixto) y resultado. Se usa en la pantalla
 * «Registrar cobro» y como segundo paso de la ventana de nueva venta.
 * `confirmar` permite que la ventana que lo contiene controle la pregunta de confirmación.
 */
export default function CobroVenta({ venta, textoCancelar = 'Cancelar', onCancelar, onPagoCompletado, confirmar: confirmarExterno }) {
  const { confirmar: confirmarGlobal } = useNotificaciones();
  const confirmar = confirmarExterno || confirmarGlobal;

  const [pagosPrevios, setPagosPrevios] = useState([]);
  // Los montos empiezan vacíos para que se ingresen según el pago real
  const [lineasPago, setLineasPago] = useState([{ id: 1, idMedioPago: 1, monto: '' }]);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [erroresLinea, setErroresLinea] = useState({});
  const [exito, setExito] = useState('');

  useEffect(() => {
    let vigente = true;
    obtenerPagosPorVenta(venta.idVenta)
      .then((pagos) => vigente && setPagosPrevios(Array.isArray(pagos) ? pagos : []))
      .catch(() => vigente && setPagosPrevios([]));
    return () => { vigente = false; };
  }, [venta.idVenta]);

  const totalVenta = Number(venta.total ?? 0);
  const saldoPendiente = Number(venta.saldo ?? 0);
  const totalPrevio = pagosPrevios.reduce((acc, p) => acc + (parseFloat(p.montoTotal) || 0), 0);
  const esPrimerPago = totalPrevio === 0;
  const tieneLunas = Boolean(venta.tieneLunas);

  const totalAPagar = lineasPago.reduce((acc, l) => acc + (parseFloat(l.monto) || 0), 0);
  const saldoDespues = Math.max(0, saldoPendiente - totalAPagar);
  const excedeSaldo = totalAPagar > saldoPendiente;
  const anticipoInsuficiente = tieneLunas && esPrimerPago && totalAPagar < ANTICIPO_MINIMO;
  const cancelaTodo = !excedeSaldo && totalAPagar > 0 && saldoDespues === 0;
  const anticipoValido = tieneLunas && esPrimerPago && !excedeSaldo && totalAPagar >= ANTICIPO_MINIMO;

  const cambiarLinea = (id, campo, valor) => {
    setErroresLinea((actual) => ({ ...actual, [id]: '' }));
    setLineasPago((actual) => actual.map((l) => (l.id === id ? { ...l, [campo]: valor } : l)));
  };

  const agregarMedio = (valor) => {
    const idMedioPago = Number(valor);
    if (!idMedioPago || lineasPago.some((l) => Number(l.idMedioPago) === idMedioPago)) return;
    setLineasPago((actual) => [...actual, { id: Date.now(), idMedioPago, monto: '' }]);
  };

  const quitarMedio = (id) => {
    if (lineasPago.length > 1) setLineasPago((actual) => actual.filter((l) => l.id !== id));
  };

  const registrar = async () => {
    setError('');
    setExito('');
    if (totalAPagar <= 0) return setError('INGRESE UN MONTO VÁLIDO');

    const nuevos = {};
    lineasPago.forEach((l) => {
      const monto = parseFloat(l.monto) || 0;
      if (monto < 0) nuevos[l.id] = 'El monto no puede ser negativo.';
      else if (monto > 0 && !l.idMedioPago) nuevos[l.id] = 'Seleccione el medio de pago.';
    });
    setErroresLinea(nuevos);
    if (Object.keys(nuevos).length > 0) return undefined;
    if (excedeSaldo) return setError('EL MONTO NO PUEDE SER MAYOR AL SALDO PENDIENTE');
    if (anticipoInsuficiente) return setError(`ANTICIPO INSUFICIENTE. EL MONTO MÍNIMO REQUERIDO ES DE S/ ${ANTICIPO_MINIMO.toFixed(2)}`);

    if (!(await confirmar(`¿Confirma registrar el pago de S/ ${totalAPagar.toFixed(2)}?`))) return undefined;

    setGuardando(true);
    try {
      const respuesta = await registrarPago({
        idVenta: venta.idVenta,
        detalles: lineasPago
          .filter((l) => (parseFloat(l.monto) || 0) > 0)
          .map((l) => ({
            idMedioPago: Number(l.idMedioPago),
            monto: parseFloat(l.monto) || 0,
            referencia: Number(l.idMedioPago) !== 1 ? 'Pago digital / POS' : null,
          })),
      });
      setExito(respuesta.message || 'Pago registrado correctamente.');
      if (onPagoCompletado) setTimeout(() => onPagoCompletado(respuesta.data), 1200);
    } catch (err) {
      setError(err.message || 'ERROR AL REGISTRAR PAGO');
    } finally {
      setGuardando(false);
    }
    return undefined;
  };

  return (
    <div className="space-y-5">
      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-danger-line bg-danger-bg p-4 text-xs font-semibold text-danger">
          <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {exito && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-ok-line bg-ok-bg p-4 text-xs font-semibold text-ok">
          <Check aria-hidden="true" className="h-4 w-4 shrink-0" />
          <span>{exito}</span>
        </div>
      )}

      {/* Importes */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-surface p-4 shadow-sm">
          <p className="text-xs text-muted">Total de la venta</p>
          <p className="mt-1 text-2xl font-bold text-ink">S/ {totalVenta.toFixed(2)}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-surface p-4 shadow-sm">
          <p className="text-xs text-muted">Pagos anteriores</p>
          <p className="mt-1 text-2xl font-bold text-ink">S/ {totalPrevio.toFixed(2)}</p>
          <p className="mt-1 text-xs text-muted">
            {esPrimerPago ? 'Este es el primer pago (anticipo)' : `${pagosPrevios.length} pago(s) registrado(s)`}
          </p>
        </div>
        <div className="rounded-xl border-2 border-brand bg-surface p-4 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-brand">Saldo pendiente</p>
              <p className="mt-1 text-2xl font-bold text-ink">S/ {saldoPendiente.toFixed(2)}</p>
            </div>
            <BotonEscuchar
              texto={`Total de la venta S/ ${totalVenta.toFixed(2)}. Pagos anteriores S/ ${totalPrevio.toFixed(2)}. Saldo pendiente S/ ${saldoPendiente.toFixed(2)}.`}
              etiqueta="Escuchar los importes"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Medios de pago */}
        <section className="lg:col-span-8">
          <div className="rounded-xl border border-gray-200 bg-surface p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="text-base font-bold text-ink">Medios de pago (pago mixto)</h3>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-brand px-3.5 py-2 text-xs font-semibold text-brand transition hover:bg-tint">
                <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                <select
                  aria-label="Agregar medio de pago"
                  value=""
                  onChange={(e) => agregarMedio(e.target.value)}
                  disabled={lineasPago.length >= MEDIOS_PAGO.length}
                  className="cursor-pointer bg-transparent font-semibold text-brand outline-none disabled:cursor-not-allowed"
                >
                  <option value="" disabled>Agregar medio</option>
                  {MEDIOS_PAGO
                    .filter((m) => !lineasPago.some((l) => Number(l.idMedioPago) === m.id))
                    .map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
                </select>
              </label>
            </div>

            <div className="overflow-hidden rounded-lg border border-gray-200">
              <div className="flex items-center justify-between bg-page px-4 py-2.5 text-xs font-bold uppercase text-muted">
                <span>Medio de pago</span>
                <span className="pr-12">Monto (S/)</span>
              </div>
              <div className="space-y-3 bg-surface p-4">
                {lineasPago.map((linea) => (
                  <div key={linea.id}>
                    <div className="flex items-center gap-3">
                      <select
                        value={linea.idMedioPago}
                        aria-label="Medio de pago"
                        aria-invalid={erroresLinea[linea.id] ? 'true' : undefined}
                        onChange={(e) => cambiarLinea(linea.id, 'idMedioPago', e.target.value ? Number(e.target.value) : '')}
                        className="h-11 w-full flex-1 rounded-lg border border-field bg-surface px-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand"
                      >
                        <option value="" disabled>Seleccionar medio de pago</option>
                        {MEDIOS_PAGO.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
                      </select>
                      <CampoMonto
                        value={linea.monto}
                        aria-label="Monto en soles"
                        aria-invalid={erroresLinea[linea.id] ? 'true' : undefined}
                        onChange={(monto) => cambiarLinea(linea.id, 'monto', monto)}
                        className="h-11 w-40 rounded-lg border border-field px-3 text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-brand"
                        placeholder="0.00"
                      />
                      {lineasPago.length > 1 ? (
                        <button
                          type="button"
                          onClick={() => quitarMedio(linea.id)}
                          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition hover:bg-danger-bg hover:text-danger"
                          aria-label="Quitar medio de pago"
                          title="Quitar medio de pago"
                        >
                          <X aria-hidden="true" className="h-4 w-4" />
                        </button>
                      ) : <div className="w-9" />}
                    </div>
                    {erroresLinea[linea.id] && (
                      <p role="alert" className="mt-1 text-[0.6875rem] text-danger">{erroresLinea[linea.id]}</p>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-4 py-3 text-sm font-bold text-ink">
                <span>Total del pago</span>
                <span className="pr-12 text-base text-brand">S/ {totalAPagar.toFixed(2)}</span>
              </div>
            </div>
            <p className="mt-3 text-xs text-muted">
              Medios disponibles: efectivo, Yape, Plin, transferencia y tarjeta (POS). La suma no puede superar el saldo pendiente.
            </p>
          </div>
        </section>

        {/* Resultado */}
        <aside className="lg:col-span-4">
          <div className="rounded-xl border border-gray-200 bg-surface p-5 shadow-sm">
            <h3 className="mb-4 text-base font-bold text-ink">Resultado</h3>
            <div className="mb-2 flex justify-between text-sm text-muted">
              <span>Monto a pagar</span>
              <span className="font-bold text-ink">S/ {totalAPagar.toFixed(2)}</span>
            </div>
            <div className="mb-4 flex justify-between border-b border-gray-100 pb-4 text-sm text-muted">
              <span>Saldo después del pago</span>
              <span className="font-bold text-ink">S/ {saldoDespues.toFixed(2)}</span>
            </div>

            {excedeSaldo && (
              <div className="mb-5 flex items-center gap-2 rounded-lg border border-danger-line bg-danger-bg p-3 text-xs font-semibold text-danger">
                <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span>EL MONTO NO PUEDE SER MAYOR AL SALDO PENDIENTE</span>
              </div>
            )}
            {/* El aviso solo aparece si se escribió un monto menor al anticipo mínimo, no antes */}
            {!excedeSaldo && anticipoInsuficiente && totalAPagar > 0 && (
              <div role="alert" className="mb-5 space-y-1 rounded-lg border border-warn-line bg-warn-bg p-3 text-xs font-semibold text-warn">
                <div className="flex items-center gap-1.5">
                  <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />
                  <span>Anticipo insuficiente</span>
                </div>
                <p className="font-normal text-gray-700">
                  Ingresó S/ {totalAPagar.toFixed(2)}. Las ventas con lunas requieren un anticipo de al menos S/ {ANTICIPO_MINIMO.toFixed(2)}.
                </p>
              </div>
            )}
            {!excedeSaldo && cancelaTodo && (
              <div className="mb-5 rounded-lg border border-ok-line bg-ok-bg p-3 text-xs font-semibold text-ok">
                <p className="flex items-center gap-1 font-bold"><Check aria-hidden="true" className="sigeo-icono" /> PAGADO</p>
                <p className="mt-0.5 font-normal">Se cancela la totalidad del saldo pendiente de la venta.</p>
              </div>
            )}
            {!excedeSaldo && !cancelaTodo && anticipoValido && (
              <div className="mb-5 rounded-lg border border-ok-line bg-ok-bg p-3 text-xs">
                <p className="flex items-center gap-1 font-bold"><Check aria-hidden="true" className="sigeo-icono" /> Anticipo válido</p>
                <p className="mt-0.5 font-normal">Supera el mínimo de S/ {ANTICIPO_MINIMO.toFixed(2)} exigido a las ventas con lunas.</p>
              </div>
            )}

            <button
              type="button"
              onClick={registrar}
              disabled={guardando || Boolean(exito) || totalAPagar <= 0 || excedeSaldo || anticipoInsuficiente}
              className="mb-3 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-brand-solid font-semibold text-on-brand transition hover:bg-brand-solid-hover disabled:cursor-not-allowed disabled:bg-gray-300"
            >
              <CreditCard aria-hidden="true" className="h-4 w-4" />
              <span>{guardando ? 'Registrando…' : 'Registrar pago'}</span>
            </button>
            <button
              type="button"
              onClick={onCancelar}
              disabled={guardando || Boolean(exito)}
              className="h-11 w-full cursor-pointer rounded-lg border border-field bg-surface font-medium text-ink transition hover:bg-gray-50"
            >
              {textoCancelar}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
