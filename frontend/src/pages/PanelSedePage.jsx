import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock3,
  CreditCard,
  PackageCheck,
  ShieldAlert,
  ShoppingBag,
  Wallet,
} from 'lucide-react';
import { obtenerPanelSede } from '../services/panelService';
import { formatearSoles, formatearSolesCorto, formatearFechaLarga, etiquetaDia } from '../utils/formato';
import GraficoBarras from '../components/GraficoBarras';
import vitrinaLentes from '../assets/vitrina-lentes.webp';

/**
 * Inicio: lo de hoy y las tareas pendientes, con el gráfico de ventas de los últimos 7 días.
 * La administradora (`esAdministradora`) ve además las ventas de hoy por vendedora.
 */
export default function PanelSedePage({
  usuario,
  esAdministradora = false,
  onIrAPedidos,
  onIrAEntregas,
  onVerSaldosPendientes,
  onIrAInventario,
  onVerVenta,
  alertasSeguridad = 0,
  onIrASeguridad,
}) {
  const primerNombre = usuario?.nombreCompleto?.split(' ')[0] || '';
  const idSede = usuario?.idSede;

  const [panel, setPanel] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    if (!idSede) {
      setError('SU USUARIO NO TIENE UNA SEDE ASIGNADA');
      setCargando(false);
      return;
    }
    setCargando(true);
    setError('');
    try {
      setPanel(await obtenerPanelSede(idSede));
    } catch (err) {
      setError(err.message || 'ERROR DE CONEXIÓN. INTENTE MÁS TARDE');
    } finally {
      setCargando(false);
    }
  }, [idSede]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const obtenerSaludo = () => {
    const hora = Number(
      new Date().toLocaleString('es-PE', { hour: '2-digit', hour12: false, timeZone: 'America/Lima' })
    );
    if (hora < 12) return 'Buenos días';
    if (hora <= 18) return 'Buenas tardes';
    return 'Buenas noches';
  };

  const saludo = obtenerSaludo();
  const pedidosListos = panel?.pedidosListosLista ?? [];
  const ventasPendientesPedido = panel?.ventasPendientesPedidoLista ?? [];
  const productosStockBajo = panel?.stockBajoLista ?? [];
  const cobradoPorMedio = panel?.cobradoPorMedio ?? [];
  const ventasDias = panel?.ventasUltimosDias ?? [];
  const hoyClave = ventasDias.at(-1)?.fecha;
  const ventasPorVendedora = panel?.ventasHoyPorVendedora ?? [];
  const totalSemana = ventasDias.reduce((suma, d) => suma + Number(d.monto || 0), 0);

  return (
    <div className="p-6 font-sans text-ink max-w-7xl mx-auto">
      {/* 1. Ruta superior */}
      <nav className="text-xs text-muted mb-1">
        <span className="font-semibold text-ink">Inicio</span>
      </nav>

      {/* 2. Cabecera con saludo y la vitrina de lentes como fondo decorativo */}
      <div className="sigeo-bienvenida relative flex items-center overflow-hidden rounded-2xl text-white mb-6">
        <img src={vitrinaLentes} alt="" aria-hidden="true" className="sigeo-bienvenida-foto" />
        <div className="relative z-10 max-w-2xl p-6 sm:p-8">
          <h1 className="text-2xl sm:text-3xl font-bold">
            {saludo}{primerNombre && `, ${primerNombre}`}
          </h1>
          <p className="mt-2 text-sm text-sky-200">
            Aquí tienes el resumen operativo de hoy · {formatearFechaLarga()}
          </p>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-lg p-4 mb-5 bg-danger-bg border border-danger-line text-danger text-sm">
          <p className="font-bold"><AlertTriangle aria-hidden="true" className="sigeo-icono" /> {error}</p>
          <button type="button" onClick={cargar} className="underline text-xs mt-1 cursor-pointer">Reintentar</button>
        </div>
      )}
      {/* HU-18 CA-03: la Administradora ve en el inicio las alertas de seguridad sin revisar */}
      {esAdministradora && alertasSeguridad > 0 && (
        <div role="status" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger-line bg-danger-bg p-4 text-danger">
          <p className="flex items-center gap-2 text-sm font-bold">
            <ShieldAlert aria-hidden="true" className="h-5 w-5 shrink-0" />
            {alertasSeguridad === 1
              ? 'Hay 1 alerta de seguridad sin revisar.'
              : `Hay ${alertasSeguridad} alertas de seguridad sin revisar.`}
          </p>
          <button
            type="button"
            onClick={onIrASeguridad}
            className="h-10 rounded-lg bg-danger-solid px-4 text-sm font-semibold text-white hover:opacity-90"
          >
            Revisar alertas
          </button>
        </div>
      )}
      {cargando && !panel && !error && (
        <p className="text-sm text-muted mb-4" aria-live="polite">Cargando los indicadores de su sede…</p>
      )}

      {/* 3. Fila de 4 tarjetas de indicadores del día */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 mb-6">
        <Indicador
          titulo="Ventas del día"
          valor={formatearSoles(panel?.ventasHoyMonto)}
          detalle={`${panel?.ventasHoyCantidad ?? 0} ventas registradas`}
          Icono={ShoppingBag}
          tono="azul"
        />
        <Indicador
          titulo="Cobrado hoy"
          valor={formatearSoles(panel?.cobradoHoy)}
          detalle={cobradoPorMedio.length > 0
            ? cobradoPorMedio.map((m) => `${m.medio} ${formatearSoles(m.monto)}`).join(' · ')
            : 'Sin cobros hoy'}
          Icono={Wallet}
          tono="turquesa"
        />
        <Indicador
          titulo="Saldos pendientes"
          valor={formatearSoles(panel?.saldosPendientes)}
          detalle={`${panel?.saldosPendientesVentas ?? 0} ventas con saldo`}
          Icono={CreditCard}
          tono="coral"
          onClick={onVerSaldosPendientes}
        />
        <Indicador
          titulo="Pendientes de pedido"
          valor={panel?.ventasPendientesPedido ?? 0}
          detalle="Ventas con lunas sin enviar al laboratorio"
          Icono={Clock3}
          tono="violeta"
          onClick={onIrAPedidos}
        />
        <Indicador
          titulo="Listos para entregar"
          valor={panel?.pedidosListos ?? 0}
          detalle={`${panel?.pedidosListosConSaldo ?? 0} con saldo pendiente`}
          Icono={PackageCheck}
          tono="cielo"
          onClick={onIrAEntregas}
        />
      </div>

      {/* 3b. Estadísticas: ventas de cada día y, para la administradora, ventas de hoy por vendedora */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <section className={`bg-surface border border-gray-200 rounded-xl p-5 shadow-sm ${esAdministradora ? 'lg:col-span-8' : 'lg:col-span-12'}`}>
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-ink">Ventas de los últimos 7 días</h2>
              <p className="mt-1 text-xs text-muted">Monto vendido por día. Pase el mouse sobre una barra para ver el detalle.</p>
            </div>
            <p className="text-xs text-muted">
              Total de la semana: <strong className="text-ink">{formatearSoles(totalSemana)}</strong>
            </p>
          </div>
          <GraficoBarras
            titulo="Ventas de los últimos 7 días"
            datos={ventasDias.map((d) => ({
              clave: d.fecha,
              etiqueta: d.fecha === hoyClave ? 'Hoy' : etiquetaDia(d.fecha),
              valor: Number(d.monto || 0),
              detalle: `${d.cantidad} venta(s)`,
            }))}
            formatear={formatearSoles}
            formatearEje={formatearSolesCorto}
            resaltar={hoyClave}
          />
        </section>

        {esAdministradora && (
          <section className="lg:col-span-4 bg-surface border border-gray-200 rounded-xl p-5 shadow-sm">
            <h2 className="text-base font-bold text-ink">Ventas de hoy por vendedora</h2>
            <p className="mt-1 mb-4 text-xs text-muted">Monto vendido hoy por cada una.</p>
            {ventasPorVendedora.length === 0 ? (
              <p className="py-4 text-sm text-muted">Todavía no hay ventas hoy.</p>
            ) : (
              <GraficoBarras
                titulo="Ventas de hoy por vendedora"
                orientacion="horizontal"
                datos={ventasPorVendedora.map((v) => ({
                  clave: v.vendedora,
                  etiqueta: v.vendedora,
                  valor: Number(v.monto || 0),
                  detalle: `${v.cantidad} venta(s)`,
                }))}
                formatear={formatearSoles}
              />
            )}
          </section>
        )}
      </div>

      <section className="bg-surface border border-gray-200 rounded-xl p-5 shadow-sm mb-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-bold text-ink">Ventas pendientes de enviar al laboratorio</h2>
            <p className="text-xs text-muted mt-1">Las ventas con lunas aparecen aquí hasta que se genere su pedido.</p>
          </div>
          <button
            type="button"
            onClick={onIrAPedidos}
            className="text-xs border border-field px-3 py-2 rounded-lg font-semibold hover:bg-gray-50 text-ink"
          >
            Gestionar pedidos
          </button>
        </div>
        {ventasPendientesPedido.length === 0 ? (
          <p className="py-4 text-sm text-muted">No hay ventas pendientes de solicitud al laboratorio.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {ventasPendientesPedido.map((venta) => (
              <button
                type="button"
                key={venta.idVenta}
                onClick={() => onVerVenta?.(venta)}
                title="Abrir la venta para continuar con el pedido"
                className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-warn-line bg-warn-bg/40 p-4 text-left transition hover:bg-warn-bg"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-ink">{venta.numeroVenta} · {venta.clienteNombre}</p>
                  <p className="text-xs text-muted mt-1">
                    Adelanto {formatearSoles(venta.anticipo)} · {new Date(venta.fechaVenta).toLocaleDateString('es-PE')}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-warn-bg px-2.5 py-1 text-[0.6875rem] font-bold text-warn">
                  PENDIENTE
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 4. Sección inferior en 2 columnas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Columna Izquierda (7 columnas): Pedidos listos para entregar */}
        <section className="lg:col-span-7 bg-surface border border-gray-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-ink">
              Pedidos listos para entregar
            </h2>
            <button
              type="button"
              onClick={onIrAEntregas}
              className="text-xs border border-field px-3 py-1.5 rounded-lg font-medium hover:bg-gray-50 transition cursor-pointer text-ink"
            >
              Ver todos
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left">
              <thead>
                <tr className="border-b border-gray-100 text-muted font-semibold">
                  <th className="py-2.5 px-3">PEDIDO</th>
                  <th className="py-2.5 px-3">CLIENTE</th>
                  <th className="py-2.5 px-3">LABORATORIO</th>
                  <th className="py-2.5 px-3 text-right">SALDO</th>
                  <th className="py-2.5 px-3 text-center">ESTADO</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {pedidosListos.length === 0 && (
                  <tr><td colSpan={5} className="py-4 px-3 text-muted">No hay pedidos listos para entregar.</td></tr>
                )}
                {pedidosListos.map((p) => (
                  <tr key={p.idPedido} className="hover:bg-gray-50/80 transition">
                    <td className="py-3 px-3 font-bold text-brand">{p.numeroPedido}</td>
                    <td className="py-3 px-3 font-medium text-ink">{p.cliente}</td>
                    <td className="py-3 px-3 text-muted">{p.laboratorio}</td>
                    <td className="py-3 px-3 text-right font-semibold text-ink">
                      {formatearSoles(p.saldo)}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${
                          p.saldo <= 0
                            ? 'bg-ok-bg text-ok'
                            : 'bg-warn-bg text-warn'
                        }`}
                      >
                        {p.saldo <= 0 ? <><Check aria-hidden="true" className="sigeo-icono" /> Listo · sin saldo</> : <><AlertTriangle aria-hidden="true" className="sigeo-icono" /> Listo · con saldo</>}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Columna Derecha (5 columnas): Stock bajo en la sede */}
        <section className="lg:col-span-5 bg-surface border border-gray-200 rounded-xl p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-base font-bold text-ink">Stock bajo en la sede</h2>
            <button
              type="button"
              onClick={onIrAInventario}
              className="cursor-pointer rounded-lg border border-field px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-gray-50"
            >
              Ver productos
            </button>
          </div>

          {/* Caja de advertencia ámbar: solo cuando hay productos en o bajo el mínimo */}
          {panel?.productosStockBajo > 0 && (
            <div className="bg-warn-bg border border-warn-line rounded-lg p-3 mb-4 text-xs text-warn">
              <p className="font-bold"><AlertTriangle aria-hidden="true" className="sigeo-icono" /> {panel.productosStockBajo} producto(s) llegaron al stock mínimo</p>
              <p className="mt-0.5">{esAdministradora ? 'Use «Agregar stock» en Productos cuando llegue mercadería.' : 'La administradora ya fue notificada.'}</p>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left">
              <thead>
                <tr className="border-b border-gray-100 text-muted font-semibold">
                  <th className="py-2.5 px-3">PRODUCTO</th>
                  <th className="py-2.5 px-3 text-center">ACTUAL</th>
                  <th className="py-2.5 px-3 text-center">MÍN.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {productosStockBajo.length === 0 && (
                  <tr><td colSpan={3} className="py-4 px-3 text-muted">Ningún producto en stock mínimo.</td></tr>
                )}
                {productosStockBajo.map((prod) => (
                  <tr key={prod.producto} className="hover:bg-gray-50/80 transition">
                    <td className="py-3 px-3 font-medium text-ink">{prod.producto}</td>
                    <td
                      className={`py-3 px-3 text-center font-bold ${
                        prod.stockActual < prod.stockMinimo ? 'text-danger' : 'text-warn'
                      }`}
                    >
                      {prod.stockActual}
                    </td>
                    <td className="py-3 px-3 text-center text-muted font-medium">
                      {prod.stockMinimo}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

// Cada indicador tiene su propio tono para distinguirlos de un vistazo (el texto sigue en tinta neutra).
const TONOS_INDICADOR = {
  azul: { chip: 'bg-tint text-brand', barra: 'bg-brand-solid' },
  turquesa: { chip: 'bg-accent-bg text-accent-ink', barra: 'bg-accent' },
  coral: { chip: 'bg-coral-bg text-coral-ink', barra: 'bg-coral' },
  violeta: { chip: 'bg-violet-bg text-violet-ink', barra: 'bg-violet-ink' },
  cielo: { chip: 'bg-sky-bg text-sky-ink', barra: 'bg-sky-ink' },
};

function Indicador({ titulo, valor, detalle, Icono, onClick, tono = 'azul' }) {
  const colores = TONOS_INDICADOR[tono] ?? TONOS_INDICADOR.azul;
  const contenido = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-muted">{titulo}</p>
          <p className="text-2xl font-bold text-ink my-2">{valor}</p>
        </div>
        <span className={`rounded-xl p-2.5 ${colores.chip}`}>
          <Icono className="h-5 w-5" />
        </span>
      </div>
      <p className="min-h-8 text-xs leading-4 text-muted">{detalle}</p>
      <div className={`absolute inset-x-0 bottom-0 h-1 ${colores.barra}`} />
    </>
  );
  const clases = 'group relative overflow-hidden rounded-xl border border-gray-200 bg-surface p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md';
  return onClick ? (
    <button type="button" onClick={onClick} className={`${clases} cursor-pointer`}>{contenido}</button>
  ) : (
    <article className={clases}>{contenido}</article>
  );
}
