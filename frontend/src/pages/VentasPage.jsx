import { useState, useEffect } from 'react';
import {
  Check,
  Search,
  Plus,
  AlertCircle,
  Clock,
  RotateCcw,
  Pencil,
  Trash2,
  X,
  Eye,
  Ban,
} from 'lucide-react';
import { actualizarVenta, anularVenta, listarProductos, obtenerVentaPorId } from '../services/ventaService';
import { buscarClientes } from '../services/clienteService';
import { useNotificaciones } from '../components/NotificacionesProvider';

import { useTeclaEscape } from '../hooks/useTeclaEscape';
import { useVentasPaginadas } from '../hooks/useVentasPaginadas';
import Paginacion from '../components/Paginacion';
import { cerrarAlPulsarFondo } from '../utils/modal';
import CampoMonto from '../components/CampoMonto';
import { listarUsuariosAdministracion } from '../services/usuarioService';
import { ROL_VENDEDORA } from '../routes/roleRoutes';
// Filtro por estado de pago: misma clasificación que la columna «Estado de pago»
const ESTADOS_PAGO = {
  TODAS: { etiqueta: 'Todas', cumple: () => true },
  CON_SALDO: { etiqueta: 'Con saldo pendiente', cumple: (v) => v.estado !== 'ANULADO' && Number(v.saldo) > 0 },
  PENDIENTE: { etiqueta: 'Pendiente de pago', cumple: (v) => v.estado !== 'ANULADO' && Number(v.saldo) > 0 && Number(v.saldo) >= Number(v.total) },
  PARCIAL: { etiqueta: 'Pago parcial', cumple: (v) => v.estado !== 'ANULADO' && Number(v.saldo) > 0 && Number(v.saldo) < Number(v.total) },
  PAGADA: { etiqueta: 'Pagada', cumple: (v) => v.estado !== 'ANULADO' && Number(v.saldo) <= 0 },
  ANULADA: { etiqueta: 'Anulada', cumple: (v) => v.estado === 'ANULADO' },
};

export default function VentasPage({ usuario = null, puedeCorregir = false, soloConSaldoInicial = false, onNuevaVenta, onVerVenta }) {
  const { confirmar, notificar } = useNotificaciones();
  const [clientes, setClientes] = useState([]);
  const [productosCatalogo, setProductosCatalogo] = useState([]);
  const [message, setMessage] = useState('');
  const [ventaEditando, setVentaEditando] = useState(null);
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);
  useTeclaEscape(Boolean(ventaEditando) && !guardandoEdicion, () => setVentaEditando(null));
  const [anulandoVentaId, setAnulandoVentaId] = useState(null);

  // Filtros
  const [criterio, setCriterio] = useState('');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [errorFiltro, setErrorFiltro] = useState('');
  // «Saldos pendientes» del Inicio abre la lista ya filtrada por ventas con saldo
  const [estadoPago, setEstadoPago] = useState(soloConSaldoInicial ? 'CON_SALDO' : 'TODAS');
  const [vendedora, setVendedora] = useState('TODAS'); // TODAS | MIAS | usuario de una vendedora
  // Cuentas de vendedoras (solo la administradora las consulta) para el filtro por vendedora
  const [equipo, setEquipo] = useState([]);

  useEffect(() => {
    if (!puedeCorregir) return;
    listarUsuariosAdministracion()
      .then((datos) => setEquipo((datos?.usuarios || []).filter((u) => u.rol === ROL_VENDEDORA)))
      .catch(() => setEquipo([]));
  }, [puedeCorregir]);

  // El servidor filtra y pagina; un rango de fechas al revés no se consulta (se avisa al pulsar Buscar)
  const rangoValido = !(fechaDesde && fechaHasta && fechaDesde > fechaHasta);
  const { ventas, cargando, error: errorListado, recargar, paginacion } = useVentasPaginadas({
    texto: criterio.trim(),
    estadoPago,
    vendedora: vendedora === 'MIAS' ? usuario?.usuario || '' : vendedora === 'TODAS' ? '' : vendedora,
    desde: fechaDesde,
    hasta: fechaHasta,
  }, { activo: rangoValido });

  // Vendedoras para el filtro de la administradora: las cuentas del equipo (aunque aún no hayan
  // vendido) y cualquier otra que figure en la página de ventas
  const vendedoras = [...new Map([
    ...equipo.map((u) => [u.usuario, `${u.nombres} ${u.apellidos}`.trim() + (u.estado === 'ACTIVO' ? '' : ' (inactiva)')]),
    ...ventas
      .filter((v) => v.vendedoraUsuario && v.vendedoraUsuario !== usuario?.usuario)
      .map((v) => [v.vendedoraUsuario, v.vendedoraNombre || v.vendedoraUsuario]),
  ].reverse()).entries()].sort((a, b) => a[1].localeCompare(b[1]));

  const getNombreCliente = (v) => v.nombreCliente || `Cliente #${v.idCliente}`;

  const handleBuscar = (e) => {
    if (e) e.preventDefault();
    setErrorFiltro('');

    if (fechaDesde && fechaHasta && new Date(fechaDesde) > new Date(fechaHasta)) {
      setErrorFiltro('EL RANGO DE FECHAS INGRESADO NO ES VÁLIDO');
      return;
    }
  };

  const handleLimpiarFiltros = () => {
    setEstadoPago('TODAS');
    setVendedora('TODAS');
    setCriterio('');
    setFechaDesde('');
    setFechaHasta('');
    setErrorFiltro('');
  };

  const abrirEdicion = async (venta) => {
    setMessage('');
    try {
      // Catálogo y clientes solo se piden al editar (la tabla ya trae nombre y DNI)
      const [detalle, productos, listaClientes] = await Promise.all([
        obtenerVentaPorId(venta.idVenta),
        productosCatalogo.length > 0 ? Promise.resolve(productosCatalogo) : listarProductos(),
        clientes.length > 0 ? Promise.resolve(clientes) : buscarClientes(),
      ]);
      setProductosCatalogo(productos);
      setClientes(Array.isArray(listaClientes) ? listaClientes : []);
      setVentaEditando({
        idVenta: detalle.idVenta,
        numeroVenta: detalle.numeroVenta,
        idCliente: String(detalle.idCliente),
        descuento: String(detalle.descuento ?? 0),
        detalles: (detalle.detalles || []).map((item) => ({
          idDetalleVenta: item.idDetalleVenta,
          idProducto: item.idProducto,
          tipoItem: item.tipoItem,
          descripcion: item.descripcion,
          cantidad: String(item.cantidad),
          precioUnitario: String(item.precioUnitario),
        })),
      });
    } catch (err) {
      console.error('Error al cargar venta para edición:', err);
      setMessage(err.message || 'NO SE PUDO CARGAR LA VENTA PARA EDITAR');
    }
  };

  const actualizarDetalleEdicion = (index, campo, valor) => {
    setVentaEditando((actual) => ({
      ...actual,
      detalles: actual.detalles.map((detalle, i) => (
        i === index ? { ...detalle, [campo]: valor } : detalle
      )),
    }));
  };

  const agregarProductoEdicion = (idProducto) => {
    const producto = productosCatalogo.find((p) => String(p.idProducto) === idProducto);
    if (!producto || !ventaEditando) return;

    setVentaEditando((actual) => ({
      ...actual,
      detalles: [
        ...actual.detalles,
        {
          idDetalleVenta: null,
          idProducto: producto.idProducto,
          tipoItem: 'PRODUCTO',
          descripcion: producto.nombre,
          cantidad: '1',
          precioUnitario: String(producto.precioVenta),
        },
      ],
    }));
  };

  const agregarLunasEdicion = () => {
    setVentaEditando((actual) => ({
      ...actual,
      detalles: [
        ...actual.detalles,
        {
          idDetalleVenta: null,
          idProducto: null,
          tipoItem: 'LUNAS_LABORATORIO',
          descripcion: '',
          cantidad: '1',
          precioUnitario: '',
        },
      ],
    }));
  };

  const guardarEdicion = async (event) => {
    event.preventDefault();
    if (!ventaEditando || ventaEditando.detalles.length === 0) {
      setMessage('La venta debe tener al menos un detalle.');
      return;
    }
    const descuento = Number(ventaEditando.descuento);
    const detalles = ventaEditando.detalles.map((item) => ({
      ...item,
      cantidad: Number(item.cantidad),
      precioUnitario: Number(item.precioUnitario),
    }));
    if (
      !ventaEditando.idCliente ||
      detalles.some((item) =>
        !item.descripcion.trim() ||
        !Number.isInteger(item.cantidad) ||
        item.cantidad < 1 ||
        item.cantidad > 99 ||
        !Number.isFinite(item.precioUnitario) ||
        item.precioUnitario <= 0
      ) ||
      !Number.isFinite(descuento) ||
      descuento < 0
    ) {
      setMessage('Revise el cliente, las cantidades, los precios y el descuento.');
      return;
    }

    const subtotal = detalles.reduce((sum, item) => sum + item.cantidad * item.precioUnitario, 0);
    if (descuento > subtotal) {
      setMessage('El descuento no puede superar el subtotal.');
      return;
    }
    const total = subtotal - descuento;
    if (!(await confirmar(`¿Confirma guardar los cambios de ${ventaEditando.numeroVenta}?`))) return;

    setGuardandoEdicion(true);
    setMessage('');
    try {
      const response = await actualizarVenta(ventaEditando.idVenta, {
        idCliente: Number(ventaEditando.idCliente),
        descuento,
        detalles: detalles.map((item) => ({
          idDetalleVenta: item.idDetalleVenta,
          idProducto: item.idProducto,
          tipoItem: item.tipoItem,
          descripcion: item.descripcion.trim(),
          cantidad: item.cantidad,
          precioUnitario: item.precioUnitario,
        })),
      });
      setVentaEditando(null);
      recargar();
      notificar(response.message || `Venta actualizada. Nuevo total: S/ ${total.toFixed(2)}.`);
    } catch (err) {
      console.error('Error al actualizar venta:', err);
      setMessage(err.message || 'ERROR AL ACTUALIZAR VENTA');
    } finally {
      setGuardandoEdicion(false);
    }
  };

  const handleAnularVenta = async (venta) => {
    if (!(await confirmar(`¿Confirma anular la venta ${venta.numeroVenta}? Se conservará el historial de pagos y del pedido, pero dejarán de contar como actividad vigente.`))) return;

    setAnulandoVentaId(venta.idVenta);
    setMessage('');
    try {
      const response = await anularVenta(venta.idVenta);
      recargar();
      notificar(response.message || 'Venta anulada. El historial se conservó.');
    } catch (err) {
      console.error('Error al anular venta:', err);
      setMessage(err.message || 'ERROR AL ANULAR VENTA');
    } finally {
      setAnulandoVentaId(null);
    }
  };

  const subtotalEdicion = ventaEditando?.detalles.reduce(
    (sum, item) => sum + Number(item.cantidad || 0) * Number(item.precioUnitario || 0),
    0
  ) ?? 0;
  const totalEdicion = Math.max(0, subtotalEdicion - Number(ventaEditando?.descuento || 0));

  return (
    <main className="max-w-7xl mx-auto py-8 px-4 font-sans text-ink">
      {/* Cabecera (Wireframe Figura 19 del SDD) */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <nav className="text-xs text-subtle mb-1">
            <span>Inicio</span>
            <span className="mx-1.5">/</span>
            <span className="font-semibold text-ink">Ventas</span>
          </nav>
          <h1 className="text-3xl font-bold text-ink">Ventas</h1>
          <p className="text-sm text-muted">
            Ventas de {usuario?.nombreSede || 'la sede'}. El saldo y el estado de pago se actualizan solos cuando se cobra en Entregas.
          </p>
        </div>

        <button
          type="button"
          onClick={onNuevaVenta}
          className="h-11 px-5 bg-brand-solid hover:bg-brand-solid-hover text-on-brand font-semibold rounded-lg text-sm flex items-center gap-2 shadow-sm transition cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Nueva venta</span>
        </button>
      </div>

      {(message || errorListado) && (
        <div className="mb-6 p-4 bg-danger-bg border border-danger-line text-danger rounded-xl text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{message || errorListado}</span>
        </div>
      )}

      {errorFiltro && (
        <div className="mb-6 p-4 bg-danger-bg border border-danger-line text-danger rounded-xl text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorFiltro}</span>
        </div>
      )}

      {/* Filtros de Búsqueda (Wireframe Figura 19) */}
      <section className="bg-surface rounded-2xl shadow-sm border border-line p-4 mb-6">
        <form onSubmit={handleBuscar} className="flex flex-col lg:flex-row items-center gap-3">
          {/* Buscador de texto */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle" />
            <input
              type="text"
              placeholder="Buscar por cliente, DNI o N.º de venta"
              value={criterio}
              onChange={(e) => setCriterio(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-line rounded-lg text-xs text-ink placeholder:text-subtle focus:border-brand focus:ring-1 focus:ring-brand outline-none transition"
            />
          </div>

          {/* Estado de pago */}
          <label className="flex w-full shrink-0 items-center gap-2 text-xs font-semibold text-muted lg:w-auto">
            <span className="shrink-0">Estado:</span>
            <select
              value={estadoPago}
              onChange={(e) => setEstadoPago(e.target.value)}
              className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs font-normal text-ink outline-none focus:border-brand lg:w-auto"
            >
              {Object.entries(ESTADOS_PAGO).map(([valor, { etiqueta }]) => (
                <option key={valor} value={valor}>{etiqueta}</option>
              ))}
            </select>
          </label>

          {/* RF-18: la vendedora solo consulta sus ventas (el servidor ya las limita); la administradora elige */}
          {!puedeCorregir ? (
            <p className="shrink-0 rounded-lg border border-tint-line bg-tint px-3 py-2 text-xs font-semibold text-brand">
              Mis ventas
            </p>
          ) : (
          <label className="flex w-full shrink-0 items-center gap-2 text-xs font-semibold text-muted lg:w-auto">
            <span className="shrink-0">Vendedora:</span>
            <select
              value={vendedora}
              onChange={(e) => setVendedora(e.target.value)}
              className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs font-normal text-ink outline-none focus:border-brand lg:w-auto"
            >
              <option value="TODAS">Todas</option>
              <option value="MIAS">Mis ventas</option>
              {vendedoras.map(([usuarioVendedora, nombre]) => (
                <option key={usuarioVendedora} value={usuarioVendedora}>{nombre}</option>
              ))}
            </select>
          </label>
          )}

          {/* Rango de fechas: Desde */}
          <div className="flex items-center gap-2 w-full lg:w-auto">
            <span className="text-xs font-semibold text-muted shrink-0">Desde:</span>
            <input
              type="date"
              value={fechaDesde}
              onChange={(e) => setFechaDesde(e.target.value)}
              className="px-3 py-2 border border-line rounded-lg text-xs text-ink focus:border-brand outline-none"
            />
          </div>

          {/* Rango de fechas: Hasta */}
          <div className="flex items-center gap-2 w-full lg:w-auto">
            <span className="text-xs font-semibold text-muted shrink-0">Hasta:</span>
            <input
              type="date"
              value={fechaHasta}
              onChange={(e) => setFechaHasta(e.target.value)}
              className="px-3 py-2 border border-line rounded-lg text-xs text-ink focus:border-brand outline-none"
            />
          </div>

          {/* Botones de acción del filtro */}
          <div className="flex items-center gap-2 w-full lg:w-auto shrink-0">
            <button
              type="submit"
              className="flex-1 lg:flex-none px-5 py-2.5 bg-brand-solid hover:bg-brand-solid-hover text-on-brand font-semibold rounded-lg text-xs shadow-xs transition cursor-pointer"
            >
              Buscar
            </button>
            {(criterio || fechaDesde || fechaHasta || estadoPago !== 'TODAS' || vendedora !== 'TODAS') && (
              <button
                type="button"
                onClick={handleLimpiarFiltros}
                className="px-3 py-2.5 border border-line hover:bg-gray-50 text-muted rounded-lg text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                title="Limpiar filtros"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Limpiar</span>
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Tabla de Historial de Ventas */}
      <section aria-busy={cargando} className="bg-surface rounded-2xl shadow-sm border border-line overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-line text-xs text-left">
            <thead className="bg-page text-muted font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4">N.º VENTA</th>
                <th className="py-3.5 px-4">FECHA</th>
                <th className="py-3.5 px-4">CLIENTE</th>
                <th className="py-3.5 px-4">VENDEDORA</th>
                <th className="py-3.5 px-4 text-right">TOTAL</th>
                <th className="py-3.5 px-4 text-right">SALDO</th>
                <th className="py-3.5 px-4 text-center">ESTADO DE PAGO</th>
                <th className="py-3.5 px-4 text-center">PEDIDO</th>
                <th className="py-3.5 px-4 text-center">ACCIÓN</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-surface">
              {cargando && ventas.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center text-subtle italic">
                    Cargando ventas registradas...
                  </td>
                </tr>
              ) : ventas.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center text-subtle italic">
                    NO SE ENCONTRARON REGISTROS PARA ESTOS FILTROS
                  </td>
                </tr>
              ) : (
                ventas.map((v) => {
                  const tienePedido = v.tienePedido;
                  const saldoNum = Number(v.saldo);
                  const totalNum = Number(v.total);
                  const estaAnulada = v.estado === 'ANULADO';
                  const estaPagada = !estaAnulada && saldoNum <= 0;
                  const pagoParcial = !estaAnulada && saldoNum > 0 && saldoNum < totalNum;

                  return (
                    <tr key={v.idVenta} className="hover:bg-page transition">
                      {/* N.º VENTA */}
                      <td className="py-3.5 px-4 font-bold text-brand">
                        {v.numeroVenta}
                        {v.origen === 'CONTINGENCIA' && (
                          <span className="ml-2 rounded-full bg-warn-bg px-2 py-0.5 text-[0.6875rem] font-bold text-warn">Contingencia</span>
                        )}
                      </td>

                      {/* FECHA: en las del cuaderno de contingencia, la fecha anotada en el cuaderno */}
                      <td className="py-3.5 px-4 text-muted">
                        {new Date(v.fechaOperacion || v.fechaVenta).toLocaleDateString('es-PE')}
                      </td>

                      {/* CLIENTE */}
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-ink block">
                          {getNombreCliente(v)}
                        </span>
                        <span className="text-[0.625rem] text-subtle">
                          DNI: {v.dniCliente}
                        </span>
                      </td>

                      {/* VENDEDORA: quién registró la venta */}
                      <td className="py-3.5 px-4 text-ink">
                        {v.vendedoraNombre || v.vendedoraUsuario || <span className="text-subtle">—</span>}
                      </td>

                      {/* TOTAL */}
                      <td className="py-3.5 px-4 text-right font-medium text-ink">
                        S/ {Number(v.total).toFixed(2)}
                      </td>

                      {/* SALDO */}
                      <td className={`py-3.5 px-4 text-right font-bold ${estaAnulada || estaPagada ? 'text-muted' : 'text-danger'}`}>
                        S/ {(estaAnulada ? 0 : saldoNum).toFixed(2)}
                      </td>

                      {/* ESTADO (Insignias de colores: Pago parcial / Pagada) */}
                      <td className="py-3.5 px-4 text-center">
                        {estaAnulada ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[0.6875rem] font-bold bg-gray-100 text-gray-600 border border-gray-200">
                            Anulada
                          </span>
                        ) : estaPagada ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[0.6875rem] font-bold bg-ok-bg text-ok border border-ok-line">
                            Pagada
                          </span>
                        ) : !pagoParcial ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[0.6875rem] font-bold bg-danger-bg text-danger border border-danger-line">
                            Pendiente de pago
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[0.6875rem] font-bold bg-warn-bg text-warn border border-warn-line">
                            Pago parcial
                          </span>
                        )}
                      </td>

                      {/* PEDIDO (No aplica, Pendiente o Enviado) */}
                      <td className="py-3.5 px-4 text-center">
                        {!v.tieneLunas ? (
                          <span className="text-subtle text-[0.6875rem]">No aplica</span>
                        ) : tienePedido ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[0.6875rem] font-bold bg-ok-bg text-ok border border-ok-line inline-flex items-center gap-1">
                            <Check aria-hidden="true" className="sigeo-icono" />
                            <span>Enviado</span>
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[0.6875rem] font-bold bg-warn-bg text-warn border border-warn-line inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            <span>Pendiente</span>
                          </span>
                        )}
                      </td>

                      {/* ACCIÓN (Botones dinámicos según el estado) */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex justify-center items-center gap-1.5">
                          <BotonIcono etiqueta={`Ver venta ${v.numeroVenta}`} onClick={() => onVerVenta?.(v)} Icono={Eye} />
                          {/* Editar y anular son tareas de supervisión (administradora) */}
                          {!estaAnulada && puedeCorregir && (
                            <>
                              <BotonIcono etiqueta={`Editar venta ${v.numeroVenta}`} onClick={() => abrirEdicion(v)} Icono={Pencil} tono="brand" />
                              <BotonIcono
                                etiqueta={`Anular venta ${v.numeroVenta}`}
                                onClick={() => handleAnularVenta(v)}
                                disabled={anulandoVentaId === v.idVenta}
                                Icono={Ban}
                                tono="danger"
                              />
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <Paginacion paginacion={paginacion} nombre="ventas" />
      </section>

      {ventaEditando && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-brand-fixed/55 p-4" onMouseDown={cerrarAlPulsarFondo(() => setVentaEditando(null), guardandoEdicion)}>
          <section className="flex max-h-[92vh] w-full max-w-[min(96vw,1150px)] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
            <header className="flex items-center justify-between border-b border-line px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-ink">Editar {ventaEditando.numeroVenta}</h2>
                <p className="mt-1 text-xs text-muted">
                  Los pagos registrados se conservan; el saldo se recalcula al guardar.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVentaEditando(null)}
                className="rounded-lg p-2 text-muted transition hover:bg-surface2 hover:text-ink"
                aria-label="Cerrar edición"
              >
                <X className="h-5 w-5" />
              </button>
            </header>

            {message && (
              <div className="mx-6 mt-4 rounded-lg border border-danger-line bg-danger-bg px-4 py-3 text-sm text-danger">
                {message}
              </div>
            )}

            <form onSubmit={guardarEdicion} className="flex min-h-0 flex-1 flex-col">
              <div className="space-y-5 overflow-y-auto p-6">
                <div>
                  <label htmlFor="editar-cliente-venta" className="mb-1.5 block text-sm font-semibold text-ink">
                    Cliente
                  </label>
                  <select
                    id="editar-cliente-venta"
                    value={ventaEditando.idCliente}
                    onChange={(event) => setVentaEditando((actual) => ({ ...actual, idCliente: event.target.value }))}
                    className="h-11 w-full rounded-lg border border-field bg-surface px-3 text-sm text-ink"
                  >
                    {clientes.map((cliente) => (
                      <option key={cliente.idCliente} value={cliente.idCliente}>
                        {cliente.nombreCompleto} · DNI {cliente.dni}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <select
                    aria-label="Agregar producto del catálogo"
                    defaultValue=""
                    onChange={(event) => {
                      if (event.target.value) agregarProductoEdicion(event.target.value);
                      event.target.value = '';
                    }}
                    className="h-10 flex-1 rounded-lg border border-field bg-surface px-3 text-sm text-ink"
                  >
                    <option value="">Agregar producto del catálogo…</option>
                    {productosCatalogo.map((producto) => (
                      <option key={producto.idProducto} value={producto.idProducto}>
                        {producto.codigo} · {producto.nombre} · S/ {Number(producto.precioVenta).toFixed(2)}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={agregarLunasEdicion}
                    className="h-10 rounded-lg border border-brand px-4 text-sm font-semibold text-brand transition hover:bg-tint"
                  >
                    Agregar lunas
                  </button>
                </div>

                <div className="overflow-x-auto rounded-lg border border-line">
                  <table className="min-w-full text-left text-xs">
                    <thead className="bg-page font-semibold uppercase text-muted">
                      <tr>
                        <th className="px-3 py-3">Detalle</th>
                        <th className="w-24 px-3 py-3">Cantidad</th>
                        <th className="w-36 px-3 py-3 text-right">Precio unitario</th>
                        <th className="w-16 px-3 py-3" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {ventaEditando.detalles.map((item, index) => (
                        <tr key={item.idDetalleVenta || `nuevo-${index}`}>
                          <td className="min-w-64 px-3 py-2.5">
                            <input
                              type="text"
                              value={item.descripcion}
                              onChange={(event) => actualizarDetalleEdicion(index, 'descripcion', event.target.value)}
                              maxLength={200}
                              className="h-10 w-full rounded-lg border border-field bg-surface px-3 text-sm text-ink"
                              aria-label="Descripción del detalle"
                            />
                            <span className="mt-1 block text-[0.625rem] text-muted">
                              {item.tipoItem === 'PRODUCTO' ? 'Producto de catálogo' : 'Lunas de laboratorio'}
                            </span>
                          </td>
                          <td className="px-3 py-2.5">
                            <input
                              type="number"
                              min="1"
                              max="99"
                              value={item.cantidad}
                              onChange={(event) => actualizarDetalleEdicion(index, 'cantidad', event.target.value)}
                              className="h-10 w-20 rounded-lg border border-field bg-surface px-2 text-right text-sm text-ink"
                              aria-label="Cantidad"
                            />
                          </td>
                          <td className="px-3 py-2.5">
                            <CampoMonto
                              value={item.precioUnitario}
                              disabled={item.tipoItem === 'PRODUCTO'}
                              onChange={(precio) => actualizarDetalleEdicion(index, 'precioUnitario', precio)}
                              className="h-10 w-32 rounded-lg border border-field bg-surface px-2 text-sm text-ink disabled:bg-surface2 disabled:text-muted"
                              aria-label="Precio unitario"
                            />
                          </td>
                          <td className="px-3 py-2.5">
                            <button
                              type="button"
                              onClick={() => setVentaEditando((actual) => ({
                                ...actual,
                                detalles: actual.detalles.filter((_, i) => i !== index),
                              }))}
                              className="rounded-lg p-2 text-muted transition hover:bg-danger-bg hover:text-danger"
                              aria-label="Quitar detalle"
                              title="Quitar detalle"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="ml-auto grid max-w-sm grid-cols-2 gap-x-6 gap-y-3 text-sm">
                  <span className="text-muted">Subtotal</span>
                  <span className="text-right font-semibold text-ink">S/ {subtotalEdicion.toFixed(2)}</span>
                  <label htmlFor="editar-descuento-venta" className="self-center text-muted">Descuento</label>
                  <CampoMonto
                    id="editar-descuento-venta"
                    value={ventaEditando.descuento}
                    onChange={(descuento) => setVentaEditando((actual) => ({ ...actual, descuento }))}
                    className="h-10 rounded-lg border border-field bg-surface px-3 text-sm text-ink"
                  />
                  <span className="font-bold text-ink">Nuevo total</span>
                  <span className="text-right text-lg font-bold text-brand">S/ {totalEdicion.toFixed(2)}</span>
                </div>
              </div>

              <footer className="flex justify-end gap-3 border-t border-line bg-surface2/60 px-6 py-4">
                <button
                  type="button"
                  onClick={() => setVentaEditando(null)}
                  className="rounded-lg border border-field bg-surface px-4 py-2 text-sm font-semibold text-ink transition hover:bg-surface2"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoEdicion}
                  className="rounded-lg bg-brand-solid px-4 py-2 text-sm font-semibold text-on-brand transition hover:bg-brand-solid-hover disabled:opacity-60"
                >
                  {guardandoEdicion ? 'Guardando…' : 'Guardar cambios'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

const TONOS_ICONO = {
  neutro: 'border-line text-muted hover:bg-gray-50 hover:text-ink',
  brand: 'border-tint-line text-brand hover:bg-tint',
  danger: 'border-danger-line text-danger hover:bg-danger-bg',
};

/** Botón de acción solo con ícono: su nombre aparece al pasar el mouse y lo leen los lectores de pantalla. */
function BotonIcono({ etiqueta, onClick, Icono, tono = 'neutro', disabled = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={etiqueta}
      title={etiqueta}
      className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border transition disabled:cursor-not-allowed disabled:opacity-50 ${TONOS_ICONO[tono]}`}
    >
      <Icono aria-hidden="true" className="h-4 w-4" />
    </button>
  );
}
