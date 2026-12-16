import { CreditCard, FlaskConical, PackageCheck, ShoppingCart, Ban } from 'lucide-react';
import { formatearSoles } from '../utils/formato';
import { nombreMedioPago, nombreEstadoPedido } from '../utils/catalogos';


const fechaHora = (iso) =>
  iso
    ? new Date(iso).toLocaleString('es-PE', {
        day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
        hour12: false, timeZone: 'America/Lima',
      })
    : '';

/**
 * Movimientos de una venta en orden cronológico, solo con datos registrados: la venta, cada
 * pago (con sus medios), el pedido al laboratorio con su estado y la entrega. No se inventan
 * fechas: si el sistema no guarda la fecha de un cambio de estado, se muestra el estado actual.
 */
export function movimientosDeVenta(venta, pedido, entrega) {
  if (!venta) return [];
  const eventos = [
    {
      clave: 'venta',
      fecha: venta.fechaVenta,
      Icono: ShoppingCart,
      titulo: 'Venta registrada',
      detalle: `Total ${formatearSoles(venta.total)}${Number(venta.descuento) > 0 ? ` (descuento ${formatearSoles(venta.descuento)})` : ''}`,
    },
  ];

  (venta.pagos || []).forEach((pago) => {
    eventos.push({
      clave: `pago-${pago.idPago}`,
      fecha: pago.fechaPago,
      Icono: CreditCard,
      titulo: `${pago.esAnticipo ? 'Anticipo' : 'Pago'} de ${formatearSoles(pago.montoTotal)}`,
      detalle: (pago.detalles || [])
        .map((d) => `${nombreMedioPago(d.idMedioPago)} ${formatearSoles(d.monto)}`)
        .join(' · '),
      tono: 'ok',
    });
  });

  if (pedido) {
    eventos.push({
      clave: 'pedido',
      fecha: pedido.fechaPedido,
      Icono: FlaskConical,
      titulo: `Pedido ${pedido.numeroPedido} enviado al laboratorio`,
      detalle: `Estado actual: ${nombreEstadoPedido(pedido.estado)}${pedido.fechaEstimada && pedido.estado !== 'ENTREGADO' ? ` · entrega estimada ${new Date(pedido.fechaEstimada).toLocaleDateString('es-PE', { timeZone: 'America/Lima' })}` : ''}`,
    });
  }

  if (entrega) {
    eventos.push({
      clave: 'entrega',
      fecha: entrega.fechaHora,
      Icono: PackageCheck,
      titulo: 'Lentes entregados al cliente',
      detalle: entrega.observaciones || '',
      tono: 'ok',
    });
  }

  eventos.sort((a, b) => new Date(a.fecha) - new Date(b.fecha));

  if (venta.estado === 'ANULADO') {
    eventos.push({ clave: 'anulada', fecha: null, Icono: Ban, titulo: 'Venta anulada', detalle: '', tono: 'muted' });
  }
  return eventos;
}

export default function LineaTiempoVenta({ venta, pedido, entrega }) {
  const eventos = movimientosDeVenta(venta, pedido, entrega);
  return (
    <ol className="relative space-y-4 border-l border-line pl-5">
      {eventos.map(({ clave, fecha, Icono, titulo, detalle, tono }) => (
        <li key={clave} className="relative">
          <span
            className={`absolute -left-[1.95rem] flex h-6 w-6 items-center justify-center rounded-full border ${
              tono === 'ok' ? 'border-ok-line bg-ok-bg text-ok' : tono === 'muted' ? 'border-line bg-surface2 text-muted' : 'border-tint-line bg-tint text-brand'
            }`}
          >
            <Icono aria-hidden="true" className="h-3.5 w-3.5" />
          </span>
          <p className="text-sm font-semibold text-ink">{titulo}</p>
          {fecha && <p className="text-[0.6875rem] text-muted">{fechaHora(fecha)}</p>}
          {detalle && <p className="mt-0.5 text-xs text-muted">{detalle}</p>}
        </li>
      ))}
    </ol>
  );
}
