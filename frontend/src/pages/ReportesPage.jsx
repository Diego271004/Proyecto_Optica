import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  FileSpreadsheet,
  FileText,
  Filter,
  Printer,
} from 'lucide-react';
import { obtenerReporteComercial } from '../services/reporteComercialService';
import { formatearSoles, formatearSolesCorto, etiquetaDia } from '../utils/formato';
import GraficoBarras from '../components/GraficoBarras';
import LogoOpticasRoma from '../components/LogoOpticasRoma';
import './ReportesImpresion.css';

const TIPOS_REPORTE = [
  { id: 'ventas-consolidadas', nombre: 'Resumen de ventas' },
  { id: 'ventas-vendedora', nombre: 'Ventas por vendedora' },
  { id: 'productos-vendidos', nombre: 'Productos más vendidos' },
  { id: 'ingresos-egresos', nombre: 'Ingresos vs. egresos (ganancia operativa referencial)' },
  { id: 'recaudacion-medios', nombre: 'Recaudación por medios de pago' },
  { id: 'pedidos-laboratorio', nombre: 'Pedidos a laboratorio y estado' },
  { id: 'saldos-pendientes', nombre: 'Saldos pendientes y cuentas por cobrar' },
];

const formatearMonto = formatearSoles;

const fechaLocal = (fecha) => {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
};

const escaparCsv = (valor) => `"${String(valor ?? '').replaceAll('"', '""')}"`;
const fechaEnPapel = (iso) => iso.slice(0, 10).split('-').reverse().join('/');
const HOY = fechaLocal(new Date());
const FECHA_DESDE_INICIAL = `${HOY.slice(0, 7)}-01`;

export default function ReportesPage({ onVolver }) {
  const [tipoReporte, setTipoReporte] = useState(TIPOS_REPORTE[0].id);
  const [fechaDesde, setFechaDesde] = useState(FECHA_DESDE_INICIAL);
  const [fechaHasta, setFechaHasta] = useState(HOY);
  const [reporte, setReporte] = useState(null);
  const [generando, setGenerando] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const nombreTipo = TIPOS_REPORTE.find((tipo) => tipo.id === tipoReporte)?.nombre || 'Reporte comercial';
  const tituloTipoGenerado = TIPOS_REPORTE.find((tipo) => tipo.id === reporte?.tipo)?.nombre || nombreTipo;

  useEffect(() => {
    let activo = true;
    obtenerReporteComercial({
      tipo: TIPOS_REPORTE[0].id,
      desde: FECHA_DESDE_INICIAL,
      hasta: HOY,
    })
      .then((resultado) => {
        if (!activo) return;
        setReporte(resultado);
      })
      .catch((err) => {
        if (activo) setErrorMessage(err.message || 'NO SE PUDO GENERAR EL REPORTE');
      })
      .finally(() => {
        if (activo) setGenerando(false);
      });

    return () => { activo = false; };
  }, []);

  const generarReporte = async (e) => {
    e.preventDefault();
    setGenerando(true);
    setErrorMessage('');
    try {
      const resultado = await obtenerReporteComercial({
        tipo: tipoReporte,
        desde: fechaDesde,
        hasta: fechaHasta,
      });
      setReporte(resultado);
    } catch (err) {
      setReporte(null);
      setErrorMessage(err.message || 'NO SE PUDO GENERAR EL REPORTE');
    } finally {
      setGenerando(false);
    }
  };

  const obtenerFilasExportacion = () => {
    if (!reporte) return { columnas: [], filas: [] };
    if (reporte.tipo === 'ventas-consolidadas') {
      return {
        columnas: ['Venta', 'Fecha', 'Cliente', 'Vendedora', 'Total', 'Saldo'],
        filas: (reporte.ventas || []).map((v) => [
          v.numeroVenta, new Date(v.fechaVenta).toLocaleDateString('es-PE'), v.cliente, v.vendedora, v.total, v.saldo,
        ]),
      };
    }
    if (reporte.tipo === 'ventas-vendedora') {
      return {
        columnas: ['Vendedora', 'Ventas', 'Vendido', 'Cobrado', 'Ticket promedio'],
        filas: (reporte.ventasPorVendedora || []).map((v) => [v.vendedora, v.cantidad, v.monto, v.cobrado, v.ticketPromedio]),
      };
    }
    if (reporte.tipo === 'productos-vendidos') {
      return {
        columnas: ['Producto', 'Tipo', 'Cantidad', 'Monto'],
        filas: (reporte.productosVendidos || []).map((p) => [p.descripcion, p.tipo, p.cantidad, p.monto]),
      };
    }
    if (reporte.tipo === 'ingresos-egresos') {
      return {
        columnas: ['Concepto', 'Cantidad', 'Monto'],
        filas: [
          ['Ingresos cobrados', '', reporte.totalCobrado],
          ...(reporte.egresosPorCategoria || []).map((e) => [`Egreso: ${e.categoria}`, e.cantidad, -e.monto]),
          ['Ganancia operativa referencial (no reemplaza la utilidad contable)', '', reporte.ganancia],
        ],
      };
    }
    if (reporte.tipo === 'recaudacion-medios') {
      return {
        columnas: ['Medio de pago', 'Cantidad de pagos', 'Monto recaudado'],
        filas: reporte.recaudacionPorMedio.map((fila) => [fila.medio, fila.cantidadPagos, fila.monto]),
      };
    }
    if (reporte.tipo === 'pedidos-laboratorio') {
      return {
        columnas: ['Estado del pedido', 'Cantidad'],
        filas: reporte.pedidosPorEstado.map((fila) => [fila.estado, fila.cantidad]),
      };
    }
    return {
      columnas: ['Venta', 'Cliente', 'DNI', 'Fecha', 'Total', 'Saldo pendiente'],
      filas: reporte.saldosPendientes.map((fila) => [
        fila.numeroVenta,
        fila.cliente,
        fila.dni,
        new Date(fila.fechaVenta).toLocaleDateString('es-PE'),
        fila.total,
        fila.saldo,
      ]),
    };
  };

  const exportarCsv = () => {
    const { columnas, filas } = obtenerFilasExportacion();
    const contenido = [columnas, ...filas].map((fila) => fila.map(escaparCsv).join(';')).join('\r\n');
    const archivo = new Blob([`\uFEFF${contenido}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(archivo);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `reporte-${tipoReporte}-${fechaDesde}-${fechaHasta}.csv`;
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const imprimirReporte = () => window.print();

  const alcance = 'Sede Principal';

  return (
    <div className="reportes-pagina p-4 sm:p-6 font-sans text-ink max-w-7xl mx-auto" data-tipo={reporte?.tipo}>
      <div className="flex items-center justify-between gap-2 mb-2 print:hidden">
        <nav className="text-xs text-muted">
          <span>Inicio</span>
          <span className="mx-1.5">/</span>
          <span className="font-semibold text-ink">Reportes comerciales</span>
        </nav>
        {onVolver && (
          <button
            type="button"
            onClick={onVolver}
            className="text-xs font-semibold text-brand hover:text-brand-hover flex items-center gap-1 min-h-[44px] px-2 py-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver al panel</span>
          </button>
        )}
      </div>

      <header className="mb-6">
        <h1 className="text-2xl font-bold text-ink">Reportes de Gestión Comercial</h1>
        <p className="text-sm text-muted mt-0.5">
          Consulta información registrada de la Sede Principal, filtrada por período.
        </p>
      </header>

      <form onSubmit={generarReporte} className="bg-surface border border-gray-200 rounded-xl p-4 sm:p-6 shadow-sm mb-6 print:hidden">
        <div className="flex items-center gap-2 mb-4 pb-2 border-b border-gray-100">
          <Filter className="w-4 h-4 text-brand" />
          <h2 className="text-sm font-bold text-ink uppercase tracking-wider">Criterios del reporte</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
          <label className="block text-xs font-bold text-muted uppercase">
            Tipo de reporte
            <select
              value={tipoReporte}
              disabled={generando}
              onChange={(e) => {
                setTipoReporte(e.target.value);
                setReporte(null);
              }}
              className="mt-1.5 w-full h-11 px-3 border border-field rounded-lg text-xs font-medium text-ink bg-surface"
            >
              {TIPOS_REPORTE.map((tipo) => <option key={tipo.id} value={tipo.id}>{tipo.nombre}</option>)}
            </select>
          </label>
          <label className="block text-xs font-bold text-muted uppercase">
            Desde
            <input
              type="date"
              required
              disabled={generando}
              value={fechaDesde}
              onChange={(e) => {
                setFechaDesde(e.target.value);
                setReporte(null);
              }}
              className="mt-1.5 w-full h-11 px-3 border border-field rounded-lg text-xs font-medium text-ink bg-surface"
            />
          </label>
          <label className="block text-xs font-bold text-muted uppercase">
            Hasta
            <input
              type="date"
              required
              disabled={generando}
              value={fechaHasta}
              onChange={(e) => {
                setFechaHasta(e.target.value);
                setReporte(null);
              }}
              className="mt-1.5 w-full h-11 px-3 border border-field rounded-lg text-xs font-medium text-ink bg-surface"
            />
          </label>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={generando}
            className="w-full lg:w-auto h-11 px-6 bg-brand-solid hover:bg-brand-solid-hover text-on-brand font-semibold rounded-lg disabled:opacity-50"
          >
            {generando ? 'Consultando datos...' : 'Generar reporte'}
          </button>
        </div>
      </form>

      {errorMessage && (
        <div role="alert" className="mb-5 bg-danger-bg border border-danger-line text-danger rounded-xl p-4 text-sm font-semibold">
          {errorMessage}
        </div>
      )}

      {!reporte && <p className="reporte-aviso-papel">Genere un reporte antes de imprimir.</p>}
      {reporte && (
        <section className="reporte-documento bg-surface border border-gray-200 rounded-xl p-4 sm:p-6 shadow-sm">
          <header className="reporte-encabezado flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-100 mb-6">
            <div className="reporte-marca-papel">
              <LogoOpticasRoma />
              <span>Ópticas Roma <small>Gestión comercial</small></span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <FileText className="reporte-solo-pantalla w-5 h-5 text-brand" />
                <h2 className="text-base sm:text-lg font-bold text-ink"><span className="reporte-solo-pantalla">Vista previa: </span>{tituloTipoGenerado}</h2>
              </div>
              <p className="reporte-periodo text-xs text-muted mt-1">
                Período: <strong>{fechaEnPapel(reporte.desde || fechaDesde)}</strong> al <strong>{fechaEnPapel(reporte.hasta || fechaHasta)}</strong>
                {' · '}Alcance: <strong>{alcance}</strong>
              </p>
            </div>
            <div className="reporte-solo-pantalla flex gap-2 print:hidden">
              <button type="button" onClick={imprimirReporte} className="h-10 px-4 bg-danger-solid text-white rounded-lg inline-flex items-center gap-2">
                <Printer className="w-4 h-4" /> Imprimir / PDF
              </button>
              <button type="button" onClick={exportarCsv} className="h-10 px-4 bg-ok-solid text-white rounded-lg inline-flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4" /> Descargar CSV
              </button>
            </div>
          </header>

          {reporte.tipo === 'ventas-consolidadas' && (
            <>
              <div className="reporte-indicadores grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
                <Resumen titulo="Total de ventas" valor={formatearMonto(reporte.totalVentas)} detalle={`${reporte.cantidadVentas} transacciones`} />
                <Resumen titulo="Cobrado" valor={formatearMonto(reporte.totalCobrado)} detalle="De ventas del período" />
                <Resumen titulo="Saldo pendiente" valor={formatearMonto(reporte.saldoPendiente)} detalle="De ventas del período" />
                <Resumen
                  titulo="Venta promedio"
                  valor={formatearMonto(reporte.cantidadVentas ? reporte.totalVentas / reporte.cantidadVentas : 0)}
                  detalle="Total entre cantidad de ventas"
                />
              </div>
              <h3 className="mb-3 text-sm font-bold text-ink">
                {reporte.agrupadoPorMes ? 'Ventas por mes' : 'Ventas por día'}
              </h3>
              <GraficoBarras
                titulo={reporte.agrupadoPorMes ? 'Ventas por mes' : 'Ventas por día'}
                datos={(reporte.ventasPorDia || []).map((d) => ({
                  clave: d.fecha,
                  etiqueta: etiquetaDia(d.fecha, true),
                  valor: Number(d.monto || 0),
                  detalle: `${d.cantidad} venta(s)`,
                }))}
                formatear={formatearMonto}
                formatearEje={formatearSolesCorto}
                alto={200}
              />
              <Tabla
                columnas={['Venta', 'Fecha', 'Cliente', 'Vendedora', 'Total', 'Saldo']}
                filas={(reporte.ventas || []).map((v) => [
                  v.numeroVenta, new Date(v.fechaVenta).toLocaleDateString('es-PE'), v.cliente, v.vendedora,
                  formatearMonto(v.total), formatearMonto(v.saldo),
                ])}
                vacio="No hay ventas en este período."
              />
            </>
          )}

          {reporte.tipo === 'ventas-vendedora' && (
            <>
              <div className="reporte-indicadores grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
                <Resumen titulo="Total vendido" valor={formatearMonto(reporte.totalVentas)} detalle={`${reporte.cantidadVentas} ventas`} />
                <Resumen titulo="Cobrado" valor={formatearMonto(reporte.totalCobrado)} detalle="De esas ventas" />
                <Resumen titulo="Vendedoras con ventas" valor={(reporte.ventasPorVendedora || []).length} detalle="En el período" />
              </div>
              {(reporte.ventasPorVendedora || []).length > 0 && (
                <GraficoBarras
                  titulo="Monto vendido por vendedora"
                  orientacion="horizontal"
                  datos={reporte.ventasPorVendedora.map((v) => ({
                    clave: v.vendedora, etiqueta: v.vendedora, valor: Number(v.monto || 0), detalle: `${v.cantidad} venta(s)`,
                  }))}
                  formatear={formatearMonto}
                />
              )}
              <Tabla
                columnas={['Vendedora', 'Ventas', 'Vendido', 'Cobrado', 'Ticket promedio']}
                filas={(reporte.ventasPorVendedora || []).map((v) => [
                  v.vendedora, v.cantidad, formatearMonto(v.monto), formatearMonto(v.cobrado), formatearMonto(v.ticketPromedio),
                ])}
                vacio="No hay ventas en este período."
              />
            </>
          )}

          {reporte.tipo === 'productos-vendidos' && (
            <>
              <Resumen titulo="Vendido en productos y lunas" valor={formatearMonto(reporte.totalVentas)} detalle="Suma de las líneas de venta del período" />
              {(reporte.productosVendidos || []).length > 0 && (
                <GraficoBarras
                  titulo="Unidades vendidas por producto (los 10 primeros)"
                  orientacion="horizontal"
                  datos={reporte.productosVendidos.slice(0, 10).map((p) => ({
                    clave: `${p.tipo}-${p.descripcion}`, etiqueta: p.descripcion, valor: p.cantidad, detalle: formatearMonto(p.monto),
                  }))}
                  formatear={(n) => `${n} und.`}
                />
              )}
              <Tabla
                columnas={['Producto', 'Tipo', 'Cantidad', 'Monto']}
                filas={(reporte.productosVendidos || []).map((p) => [p.descripcion, p.tipo, p.cantidad, formatearMonto(p.monto)])}
                vacio="No hay productos vendidos en este período."
              />
            </>
          )}

          {reporte.tipo === 'ingresos-egresos' && (
            <>
              <div className="reporte-indicadores grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
                <Resumen titulo="Ingresos cobrados" valor={formatearMonto(reporte.totalCobrado)} detalle="Pagos recibidos en el período" />
                <Resumen titulo="Egresos" valor={formatearMonto(reporte.totalEgresos)} detalle="Gastos registrados en el período" />
                <Resumen
                  titulo={Number(reporte.ganancia) >= 0 ? 'Ganancia operativa referencial' : 'Pérdida operativa referencial'}
                  valor={formatearMonto(reporte.ganancia)}
                  detalle="Ingresos cobrados menos egresos. Es referencial: no reemplaza la utilidad contable."
                />
              </div>
              <Tabla
                columnas={['Categoría de egreso', 'Registros', 'Monto']}
                filas={(reporte.egresosPorCategoria || []).map((e) => [e.categoria, e.cantidad, formatearMonto(e.monto)])}
                vacio="No hay egresos registrados en este período."
              />
            </>
          )}

          {reporte.tipo === 'recaudacion-medios' && (
            <>
              <Resumen titulo="Recaudación en el período" valor={formatearMonto(reporte.totalCobrado)} detalle="Importe registrado en pagos" />
              <Tabla
                columnas={['Medio de pago', 'Pagos', 'Monto recaudado']}
                filas={reporte.recaudacionPorMedio.map((fila) => [fila.medio, fila.cantidadPagos, formatearMonto(fila.monto)])}
                vacio="No hay pagos registrados con estos filtros."
              />
            </>
          )}

          {reporte.tipo === 'pedidos-laboratorio' && (
            <>
              <Resumen titulo="Pedidos en el período" valor={reporte.totalPedidos} detalle="Agrupados por estado actual" />
              <Tabla
                columnas={['Estado del pedido', 'Cantidad']}
                filas={reporte.pedidosPorEstado.map((fila) => [fila.estado, fila.cantidad])}
                vacio="No hay pedidos registrados con estos filtros."
              />
            </>
          )}

          {reporte.tipo === 'saldos-pendientes' && (
            <>
              <div className="reporte-indicadores grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                <Resumen titulo="Ventas pendientes" valor={reporte.cantidadSaldosPendientes} detalle="Ventas del período con saldo pendiente" />
                <Resumen titulo="Total por cobrar" valor={formatearMonto(reporte.saldoPendiente)} detalle="Saldo pendiente acumulado" />
              </div>
              <Tabla
                columnas={['Venta', 'Cliente', 'DNI', 'Fecha', 'Total', 'Saldo']}
                filas={reporte.saldosPendientes.map((fila) => [
                  fila.numeroVenta, fila.cliente, fila.dni,
                  new Date(fila.fechaVenta).toLocaleDateString('es-PE'),
                  formatearMonto(fila.total), formatearMonto(fila.saldo),
                ])}
                vacio="No hay ventas con saldo pendiente en este período."
              />
            </>
          )}
        </section>
      )}
    </div>
  );
}

function Resumen({ titulo, valor, detalle }) {
  return (
    <div className="reporte-resumen bg-page border border-tint-line rounded-xl p-3 sm:p-4 mb-4">
      <span className="text-[0.6875rem] font-semibold text-muted uppercase block">{titulo}</span>
      <span className="text-lg sm:text-xl font-bold text-brand block mt-1">{valor}</span>
      <span className="text-[0.6875rem] text-muted">{detalle}</span>
    </div>
  );
}

function Tabla({ columnas, filas, vacio }) {
  return (
    <div className="reporte-tabla overflow-x-auto border border-gray-200 rounded-xl mt-4">
      <table className="min-w-full text-xs text-left">
        <thead className="bg-page text-muted font-bold uppercase">
          <tr>{columnas.map((columna) => <th key={columna} className="p-3">{columna}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {filas.length ? filas.map((fila, index) => (
            <tr key={`${index}-${fila[0]}`}>{fila.map((celda, celdaIndex) => <td key={celdaIndex} className="p-3">{celda}</td>)}</tr>
          )) : (
            <tr><td className="p-6 text-center text-muted" colSpan={columnas.length}>{vacio}</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
