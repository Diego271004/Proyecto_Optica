import { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, CreditCard, FlaskConical, Truck, User, ShoppingCart, RefreshCw } from 'lucide-react';
import PasosVenta from '../components/PasosVenta';
import { obtenerClientePorId } from '../services/clienteService';
import { formatearSoles } from '../utils/formato';
import LineaTiempoVenta from '../components/LineaTiempoVenta';
import { cargarHistorialVenta } from '../services/ventaService';
import { obtenerPrescripcionesPorCliente } from '../services/prescripcionService';
import { etiquetaTipoLuna, resumirMedidas } from '../utils/medidas';
import GenerarPedidoModal from '../components/GenerarPedidoModal';
import { useNotificaciones } from '../components/NotificacionesProvider';
import { nombreEstadoPedido } from '../utils/catalogos';

const ANTICIPO_MINIMO = 50;

const fecha = (iso) => (iso ? new Date(iso).toLocaleDateString('es-PE', { timeZone: 'America/Lima' }) : '—');

/**
 * Pantalla de una venta: reúne los datos que antes había que buscar en tres módulos
 * (productos y total, pagos y saldo, pedido de laboratorio) y ofrece el paso siguiente
 * (cobrar el saldo, generar el pedido, seguir la entrega) sin volver a ingresar nada.
 * El pedido se genera en la misma ventana emergente que usa Pedidos y entregas.
 */
export default function VentaDetallePage({
  venta: ventaInicial,
  onVolver,
  onCobrar,
  onSeguirEntrega,
  onVerFicha,
  onNuevaVenta,
}) {
  const { notificar } = useNotificaciones();
  const [venta, setVenta] = useState(null);
  const [pedidoAbierto, setPedidoAbierto] = useState(false);
  const [cliente, setCliente] = useState(null);
  const [pedido, setPedido] = useState(null);
  const [entrega, setEntrega] = useState(null);
  const [recetas, setRecetas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const idVenta = ventaInicial?.idVenta;

  const cargar = useCallback(async () => {
    if (!idVenta) return;
    setCargando(true);
    setError('');
    try {
      const historial = await cargarHistorialVenta(idVenta);
      const datos = historial.venta;
      const [clienteVenta, recetasCliente] = await Promise.all([
        obtenerClientePorId(datos.idCliente).catch(() => null),
        datos.tieneLunas ? obtenerPrescripcionesPorCliente(datos.idCliente).catch(() => []) : Promise.resolve([]),
      ]);
      setVenta(datos);
      setCliente(clienteVenta);
      setPedido(historial.pedido);
      setEntrega(historial.entrega);
      setRecetas(Array.isArray(recetasCliente) ? recetasCliente : []);
    } catch (err) {
      setError(err.message || 'ERROR DE CONEXIÓN. INTENTE MÁS TARDE');
    } finally {
      setCargando(false);
    }
  }, [idVenta]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  if (!idVenta) return null;

  if (cargando && !venta) {
    return <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-muted">Cargando la venta…</div>;
  }

  if (!venta) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8">
        <p role="alert" className="mb-4 rounded-xl border border-danger-line bg-danger-bg p-4 text-sm font-semibold text-danger">
          {error || 'VENTA NO ENCONTRADA'}
        </p>
        <button type="button" onClick={onVolver} className="h-10 rounded-lg border border-field px-4 text-sm text-ink hover:bg-page">
          Volver a ventas
        </button>
      </div>
    );
  }

  const pagos = Array.isArray(venta.pagos) ? venta.pagos : [];
  const pagado = pagos.reduce((suma, pago) => suma + (Number(pago.montoTotal) || 0), 0);
  const saldo = Number(venta.saldo) || 0;
  const anulada = venta.estado === 'ANULADO';
  const tieneLunas = Boolean(venta.tieneLunas);
  const anticipoSuficiente = pagado >= ANTICIPO_MINIMO;
  const nombreCliente = cliente?.nombreCompleto || `Cliente #${venta.idCliente}`;

  const hechos = [1];
  if (pagado > 0 || saldo <= 0) hechos.push(2);
  const siguiente = [1, 2].find((paso) => !hechos.includes(paso));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 text-ink">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onVolver}
          className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-brand transition hover:text-brand-hover"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          <span>Volver a ventas</span>
        </button>
        <nav className="text-xs text-subtle">
          <span>Inicio</span>
          <span className="mx-1.5">/</span>
          <span>Ventas</span>
          <span className="mx-1.5">/</span>
          <span className="font-semibold text-ink">{venta.numeroVenta}</span>
        </nav>
      </div>

      <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-ink">Venta {venta.numeroVenta}</h1>
          <p className="mt-1 text-sm text-muted">
            {fecha(venta.fechaVenta)} · {nombreCliente}
            {cliente?.dni ? ` · DNI ${cliente.dni}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full border px-3 py-1 text-xs font-bold ${
              anulada
                ? 'border-line bg-surface2 text-muted'
                : saldo <= 0
                  ? 'border-ok-line bg-ok-bg text-ok'
                  : 'border-warn-line bg-warn-bg text-warn'
            }`}
          >
            {anulada ? 'Anulada' : saldo <= 0 ? 'Pagada' : 'Saldo pendiente'}
          </span>
          <button
            type="button"
            onClick={cargar}
            aria-label="Actualizar la venta"
            title="Actualizar"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-line text-muted hover:bg-page"
          >
            <RefreshCw aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      </header>

      {!anulada && <PasosVenta actual={siguiente} hechos={hechos} />}

      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-danger-line bg-danger-bg p-3 text-xs font-semibold text-danger">
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-line bg-surface p-6 shadow-sm lg:col-span-7">
          <h2 className="mb-3 border-b border-line pb-2 text-base font-bold">Productos y lunas</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs">
              <thead className="text-left font-semibold uppercase text-muted">
                <tr>
                  <th className="py-2 pr-3">Descripción</th>
                  <th className="py-2 px-3 text-center">Cant.</th>
                  <th className="py-2 px-3 text-right">P. unit.</th>
                  <th className="py-2 pl-3 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {(venta.detalles || []).map((detalle) => (
                  <tr key={detalle.idDetalleVenta}>
                    <td className="py-2.5 pr-3">
                      {detalle.descripcion}
                      {detalle.tipoItem === 'LUNAS_LABORATORIO' && (
                        <>
                          <span className="ml-2 rounded-full bg-tint px-2 py-0.5 text-[0.625rem] font-bold text-brand">
                            {detalle.tipoLuna ? etiquetaTipoLuna(detalle.tipoLuna) : 'Laboratorio'}
                          </span>
                          <span className="mt-0.5 block text-[0.6875rem] text-muted">
                            {detalle.idPrescripcion
                              ? `Medidas: ${resumirMedidas(recetas.find((r) => r.idPrescripcion === detalle.idPrescripcion)) || 'cargando…'}`
                              : 'Sin medidas asociadas (venta anterior): se indican al generar el pedido.'}
                          </span>
                        </>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center">{detalle.cantidad}</td>
                    <td className="py-2.5 px-3 text-right">{formatearSoles(detalle.precioUnitario)}</td>
                    <td className="py-2.5 pl-3 text-right font-semibold">{formatearSoles(detalle.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <dl className="mt-4 space-y-1 border-t border-line pt-3 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatearSoles(venta.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Descuento</dt><dd>- {formatearSoles(venta.descuento)}</dd></div>
            <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd>{formatearSoles(venta.total)}</dd></div>
          </dl>

          <h2 className="mb-3 mt-8 border-b border-line pb-2 text-base font-bold">Historial de movimientos</h2>
          <LineaTiempoVenta venta={venta} pedido={pedido} entrega={entrega} />
        </section>

        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-2xl border border-line bg-surface p-6 shadow-sm">
            <h2 className="mb-3 border-b border-line pb-2 text-base font-bold">Pagos y saldo</h2>
            <dl className="space-y-1 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Total</dt><dd>{formatearSoles(venta.total)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Pagado</dt><dd>{formatearSoles(pagado)}</dd></div>
              <div className={`flex justify-between text-base font-bold ${saldo > 0 && !anulada ? 'text-danger' : ''}`}>
                <dt>Saldo pendiente</dt><dd>{formatearSoles(saldo)}</dd>
              </div>
            </dl>
            {!anulada && saldo > 0 && (
              <button
                type="button"
                onClick={() => onCobrar(venta)}
                className="mt-4 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-brand-solid font-semibold text-on-brand transition hover:bg-brand-solid-hover"
              >
                <CreditCard aria-hidden="true" className="h-4 w-4" />
                <span>{pagado > 0 ? 'Registrar cobro del saldo' : 'Registrar pago'}</span>
              </button>
            )}
          </section>

          <section className="rounded-2xl border border-line bg-surface p-6 shadow-sm">
            <h2 className="mb-3 flex items-center gap-2 border-b border-line pb-2 text-base font-bold">
              <FlaskConical aria-hidden="true" className="h-4 w-4 text-brand" />
              Pedido de laboratorio
            </h2>
            {!tieneLunas ? (
              <p className="text-xs text-muted">Esta venta no incluye lunas de laboratorio, así que no requiere pedido.</p>
            ) : pedido ? (
              <>
                <dl className="space-y-1 text-xs">
                  <div className="flex justify-between"><dt className="text-muted">N.º de pedido</dt><dd className="font-semibold">{pedido.numeroPedido}</dd></div>
                  <div className="flex justify-between"><dt className="text-muted">Estado</dt><dd className="font-semibold">{nombreEstadoPedido(pedido.estado)}</dd></div>
                  <div className="flex justify-between"><dt className="text-muted">Entrega estimada</dt><dd>{fecha(pedido.fechaEstimada)}</dd></div>
                </dl>
                {saldo > 0 && pedido.estado !== 'ENTREGADO' && (
                  <p className="mt-3 rounded-lg border border-warn-line bg-warn-bg p-2.5 text-xs text-warn">
                    La entrega se habilita cuando el saldo sea S/ 0.00.
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => onSeguirEntrega(pedido?.estado)}
                  className="mt-4 flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-brand text-sm font-semibold text-brand transition hover:bg-tint"
                >
                  <Truck aria-hidden="true" className="h-4 w-4" />
                  <span>Seguir la entrega</span>
                </button>
              </>
            ) : anulada ? (
              <p className="text-xs text-muted">La venta está anulada; no admite pedido.</p>
            ) : anticipoSuficiente ? (
              <>
                <p className="text-xs text-muted">El anticipo mínimo ya está cubierto. Falta generar el pedido para el laboratorio.</p>
                <button
                  type="button"
                  onClick={() => setPedidoAbierto(true)}
                  className="mt-4 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-brand-solid font-semibold text-on-brand transition hover:bg-brand-solid-hover"
                >
                  <FlaskConical aria-hidden="true" className="h-4 w-4" />
                  <span>Generar pedido de laboratorio</span>
                </button>
              </>
            ) : (
              <>
                <p className="text-xs text-muted">
                  Para generar el pedido se necesita un anticipo mínimo de {formatearSoles(ANTICIPO_MINIMO)}. Hoy hay {formatearSoles(pagado)}.
                </p>
                <button
                  type="button"
                  onClick={() => onCobrar(venta)}
                  className="mt-4 flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-brand text-sm font-semibold text-brand transition hover:bg-tint"
                >
                  <CreditCard aria-hidden="true" className="h-4 w-4" />
                  <span>Registrar anticipo</span>
                </button>
              </>
            )}
          </section>

          <section className="flex flex-wrap gap-2">
            {cliente && (
              <button
                type="button"
                onClick={() => onVerFicha(cliente)}
                className="flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-ink transition hover:bg-page"
              >
                <User aria-hidden="true" className="h-4 w-4" />
                <span>Ver ficha del cliente</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNuevaVenta(cliente)}
              className="flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-ink transition hover:bg-page"
            >
              <ShoppingCart aria-hidden="true" className="h-4 w-4" />
              <span>Nueva venta{cliente ? ' para este cliente' : ''}</span>
            </button>
          </section>
        </div>
      </div>
      {pedidoAbierto && (
        <GenerarPedidoModal
          idVenta={venta.idVenta}
          onCerrar={() => setPedidoAbierto(false)}
          onGenerado={(_, laboratorio) => {
            setPedidoAbierto(false);
            notificar(`Pedido enviado a ${laboratorio.nombre}.`);
            cargar();
          }}
        />
      )}
    </div>
  );
}
