import { useState, useEffect } from 'react';
import { Search, Plus, Edit2, Trash2, AlertTriangle, Check, X, PackagePlus } from 'lucide-react';
import {
  listarProductos,
  crearProducto,
  actualizarProducto,
  darDeBajaProducto,
} from '../services/productoService';
import { listarInventarioSede, agregarStock, actualizarStockMinimo } from '../services/inventarioService';
import { useNotificaciones } from '../components/NotificacionesProvider';

import { useTeclaEscape } from '../hooks/useTeclaEscape';
import { cerrarAlPulsarFondo } from '../utils/modal';
import useValidacionFormulario from '../hooks/useValidacionFormulario';
import MensajeCampo from '../components/MensajeCampo';
import { requerido, numeroMayorQueCero, numeroNoNegativo, longitudMaxima } from '../utils/validaciones';
import CampoMonto from '../components/CampoMonto';

const ESQUEMA_PRODUCTO = {
  codigo: [requerido('El código'), longitudMaxima('El código', 50)],
  nombre: [requerido('El nombre'), longitudMaxima('El nombre', 200)],
  precioVenta: [numeroMayorQueCero('El precio de venta')],
  costoAdquisicion: [numeroNoNegativo('El costo')],
};
/**
 * Catálogo y existencias de la tienda. La administradora (`supervisa`) crea, edita y elimina
 * productos, agrega stock y ve el costo; la vendedora solo consulta.
 */
export default function ProductosPage({ usuario, supervisa = false }) {
  const { confirmar } = useNotificaciones();
  const esAdministradora = supervisa;
  const soloLectura = !supervisa;
  // La administradora ve además Costo y Acciones; la vendedora solo consulta
  const columnas = esAdministradora ? 9 : 7;

  // Datos del catálogo
  const [productos, setProductos] = useState([]);
  const [loadingProductos, setLoadingProductos] = useState(true);
  const [errorProductos, setErrorProductos] = useState('');

  // Existencias de la Sede Principal (vista de la tienda)
  const [inventarios, setInventarios] = useState([]);
  const [loadingInventario, setLoadingInventario] = useState(false);
  const [errorInventario, setErrorInventario] = useState('');

  // Búsqueda por código o nombre
  const [criterio, setCriterio] = useState('');

  // Ingreso de mercadería (agregar unidades a un producto)
  const [itemParaStock, setItemParaStock] = useState(null);
  const [cantidadStock, setCantidadStock] = useState('');
  const [minimoStock, setMinimoStock] = useState('');
  const [errorStock, setErrorStock] = useState('');
  const [guardandoStock, setGuardandoStock] = useState(false);
  useTeclaEscape(Boolean(itemParaStock) && !guardandoStock, () => setItemParaStock(null));

  // Banner de confirmación de eliminación (Catálogo)
  const [productoAEliminar, setProductoAEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  // Modal para Crear / Editar Producto
  const [modalAbierto, setModalAbierto] = useState(false);
  useTeclaEscape(modalAbierto, () => setModalAbierto(false));
  const [productoEnEdicion, setProductoEnEdicion] = useState(null);
  const { errores, validarFormulario, limpiar: limpiarErrores, propsCampo } = useValidacionFormulario(ESQUEMA_PRODUCTO);
  const [formDatos, setFormDatos] = useState({
    codigo: '',
    nombre: '',
    categoria: 'MONTURAS',
    precioVenta: '',
    costoAdquisicion: '',
    stockInicial: 10,
    stockMinimo: 3,
  });
  const [guardandoProducto, setGuardandoProducto] = useState(false);

  // Mensajes de éxito / error global
  const [mensajeGlobal, setMensajeGlobal] = useState({ tipo: '', texto: '' });

  // 1. Cargar catálogo de productos
  useEffect(() => {
    cargarCatalogo();
  }, [criterio]);

  const cargarCatalogo = async () => {
    setLoadingProductos(true);
    setErrorProductos('');
    try {
      const data = await listarProductos(criterio);
      const prods = Array.isArray(data) ? data : [];

      setProductos(prods);
    } catch (err) {
      console.error('Error al cargar catálogo de productos:', err);
      setErrorProductos('ERROR AL CARGAR PRODUCTOS');
    } finally {
      setLoadingProductos(false);
    }
  };

  // 2. Existencias de la sede (stock actual, mínimo y estado de cada producto)
  useEffect(() => {
    cargarExistenciasSede(usuario?.idSede ?? 1);
  }, [usuario?.idSede]);

  const cargarExistenciasSede = async (idSede) => {
    setLoadingInventario(true);
    setErrorInventario('');
    try {
      const data = await listarInventarioSede(idSede, criterio);
      const items = Array.isArray(data) ? data : [];

      setInventarios(items);

    } catch (err) {
      console.error('Error al cargar existencias de la sede:', err);
      setErrorInventario('ERROR AL CARGAR INVENTARIO');
    } finally {
      setLoadingInventario(false);
    }
  };

  const abrirAgregarStock = (item) => {
    setItemParaStock(item);
    setCantidadStock('');
    setMinimoStock(String(item.stockMinimo));
    setErrorStock('');
  };

  // CUS-05 paso 3: agregar unidades y/o cambiar el stock mínimo, y confirmar
  const guardarStock = async (evento) => {
    evento.preventDefault();
    const cantidad = cantidadStock === '' ? 0 : Number(cantidadStock);
    const minimo = Number(minimoStock);
    const cambiaMinimo = minimoStock !== '' && minimo !== Number(itemParaStock.stockMinimo);
    if (!Number.isInteger(cantidad) || cantidad < 0 || cantidad > 10000) {
      setErrorStock('Ingrese una cantidad entera entre 1 y 10000.');
      return;
    }
    if (minimoStock === '' || !Number.isInteger(minimo) || minimo < 0 || minimo > 10000) {
      setErrorStock('EL VALOR DEL STOCK MÍNIMO DEBE SER POSITIVO');
      return;
    }
    if (cantidad === 0 && !cambiaMinimo) {
      setErrorStock('Ingrese las unidades que llegaron o cambie el stock mínimo.');
      return;
    }
    setGuardandoStock(true);
    try {
      const avisos = [];
      if (cantidad > 0) avisos.push((await agregarStock(itemParaStock.idInventario, cantidad)).message);
      if (cambiaMinimo) avisos.push((await actualizarStockMinimo(itemParaStock.idInventario, minimo)).message);
      setMensajeGlobal({ tipo: 'exito', texto: `«${itemParaStock.nombreProducto}»: ${avisos.join(' ')}` });
      setItemParaStock(null);
      await cargarExistenciasSede(usuario?.idSede ?? 1);
    } catch (err) {
      setErrorStock(err.message);
    } finally {
      setGuardandoStock(false);
    }
  };

  const handleConfirmarEliminar = async () => {
    if (!productoAEliminar) return;

    setEliminando(true);
    try {
      await darDeBajaProducto(productoAEliminar.idProducto);
      setMensajeGlobal({
        tipo: 'exito',
        texto: `El producto «${productoAEliminar.nombre}» fue retirado del catálogo exitosamente.`,
      });
      setProductoAEliminar(null);
      await cargarCatalogo();
    } catch (err) {
      console.error('Error al dar de baja producto:', err);
      setMensajeGlobal({
        tipo: 'error',
        texto: err.message || 'ERROR AL ELIMINAR PRODUCTO',
      });
    } finally {
      setEliminando(false);
    }
  };

  // Abrir modal de creación / edición
  const handleAbrirCrear = () => {
    setProductoEnEdicion(null);
    setFormDatos({
      codigo: '',
      nombre: '',
      categoria: 'MONTURAS',
      precioVenta: '',
      costoAdquisicion: '',
      stockInicial: 10,
      stockMinimo: 3,
    });
    limpiarErrores();
    setModalAbierto(true);
  };

  const handleAbrirEditar = (prod) => {
    setProductoEnEdicion(prod);
    setFormDatos({
      codigo: prod.codigo,
      nombre: prod.nombre,
      categoria: prod.categoria,
      precioVenta: String(prod.precioVenta),
      costoAdquisicion: prod.costoAdquisicion ? String(prod.costoAdquisicion) : '',
      stockInicial: prod.stock || 10,
      stockMinimo: 3,
    });
    limpiarErrores();
    setModalAbierto(true);
  };

  const handleGuardarProducto = async (e) => {
    e.preventDefault();
    if (!validarFormulario(formDatos)) return;

    const accion = productoEnEdicion ? 'actualizar este producto' : 'registrar este producto';
    if (!(await confirmar(`¿Confirma ${accion}?`))) return;

    setGuardandoProducto(true);
    try {
      if (productoEnEdicion) {
        await actualizarProducto(productoEnEdicion.idProducto, {
          nombre: formDatos.nombre.trim(),
          categoria: formDatos.categoria,
          precioVenta: parseFloat(formDatos.precioVenta),
          costoAdquisicion: formDatos.costoAdquisicion
            ? parseFloat(formDatos.costoAdquisicion)
            : null,
        });
        setMensajeGlobal({
          tipo: 'exito',
          texto: 'Producto actualizado correctamente.',
        });
      } else {
        await crearProducto({
          codigo: formDatos.codigo.trim().toUpperCase(),
          nombre: formDatos.nombre.trim(),
          categoria: formDatos.categoria,
          precioVenta: parseFloat(formDatos.precioVenta),
          costoAdquisicion: formDatos.costoAdquisicion
            ? parseFloat(formDatos.costoAdquisicion)
            : null,
          stockInicial: parseInt(formDatos.stockInicial, 10) || 0,
          idSede: 1,
          stockMinimo: parseInt(formDatos.stockMinimo, 10) || 3,
        });
        setMensajeGlobal({
          tipo: 'exito',
          texto: 'Producto registrado en el catálogo.',
        });
      }
      setModalAbierto(false);
      await cargarCatalogo();
    } catch (err) {
      console.error('Error al guardar producto:', err);
      setMensajeGlobal({
        tipo: 'error',
        texto: err.message || 'ERROR AL REGISTRAR PRODUCTO',
      });
    } finally {
      setGuardandoProducto(false);
    }
  };

  return (
    <div className="p-6 font-sans text-ink max-w-7xl mx-auto">
      {/* 1. Cabecera */}
      <nav className="text-xs text-muted mb-1">
        <span>Inicio</span>
        <span className="mx-1.5">/</span>
        <span>Productos e inventario</span>
        <span className="mx-1.5">/</span>
        <span className="font-semibold text-ink">Catálogo</span>
      </nav>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Catálogo de productos</h1>
          <p className="text-sm text-muted mt-0.5">
            {soloLectura
              ? 'Catálogo y existencias de la Sede Principal, para consulta. Los cambios de catálogo y stock los hace la administradora.'
              : 'Catálogo y existencias de la Sede Principal. Use «Agregar stock» cuando llegue mercadería.'}
          </p>
        </div>

        {!soloLectura && (
          <button
            type="button"
            onClick={handleAbrirCrear}
            className="h-11 px-5 bg-brand-solid hover:bg-brand-solid-hover text-on-brand font-semibold rounded-lg flex items-center gap-2 text-sm shadow-sm transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nuevo producto</span>
          </button>
        )}
      </div>

      {/* Alertas Globales de Notificación */}
      {mensajeGlobal.texto && (
        <div
          className={`mb-4 p-4 rounded-xl text-xs font-semibold flex items-center justify-between ${
            mensajeGlobal.tipo === 'error'
              ? 'bg-danger-bg border border-danger-line text-danger'
              : mensajeGlobal.tipo === 'exito'
              ? 'bg-ok-bg border border-ok-line text-ok'
              : 'bg-tint border border-tint-line text-brand'
          }`}
        >
          <div className="flex items-center gap-2">
            {mensajeGlobal.tipo === 'error' ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <Check className="w-4 h-4 shrink-0" />
            )}
            <span>{mensajeGlobal.texto}</span>
          </div>
          <button
            type="button"
            onClick={() => setMensajeGlobal({ tipo: '', texto: '' })}
            className="text-gray-400 hover:text-gray-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {(errorProductos || errorInventario) && (
        <p role="alert" className="mb-4 rounded-xl border border-danger-line bg-danger-bg p-3 text-xs font-semibold text-danger">
          {errorProductos || errorInventario}
        </p>
      )}

      {/* Catálogo con existencias de la sede */}
      <div>
        {/* Banner de confirmación de eliminación */}
        {productoAEliminar && (
          <div className="bg-warn-bg border border-warn-line rounded-xl p-4 mb-4 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-start gap-2.5 text-xs text-warn">
              <span className="text-base leading-none"><AlertTriangle aria-hidden="true" className="sigeo-icono" /></span>
              <div>
                <p className="font-bold text-sm">
                  ¿Eliminar «{productoAEliminar.nombre}» ({productoAEliminar.codigo})?
                </p>
                <p className="mt-0.5">
                  Tiene ventas registradas: se quitará del catálogo y se conservará en el historial de ventas.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end md:self-auto">
              <button
                type="button"
                onClick={() => setProductoAEliminar(null)}
                disabled={eliminando}
                className="h-9 px-4 bg-surface border border-field text-ink text-xs font-medium rounded-lg hover:bg-gray-50 transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmarEliminar}
                disabled={eliminando}
                className="h-9 px-4 bg-danger-solid hover:bg-danger-solid-hover text-white text-xs font-semibold rounded-lg transition cursor-pointer"
              >
                {eliminando ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </div>
        )}

        {/* Búsqueda */}
        <div className="bg-surface border border-gray-200 rounded-xl p-4 shadow-sm mb-5 flex flex-col sm:flex-row items-center gap-4">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-muted absolute left-3 top-3.5" />
            <input
              type="text"
              placeholder="Buscar por código o nombre del producto..."
              value={criterio}
              onChange={(e) => setCriterio(e.target.value)}
              className="h-11 w-full pl-9 pr-3 border border-field rounded-lg text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => cargarExistenciasSede(usuario?.idSede ?? 1)}
              className="h-11 px-4 bg-brand-solid hover:bg-brand-solid-hover text-on-brand font-semibold rounded-lg text-xs transition cursor-pointer"
            >
              Buscar
            </button>
          </div>
        </div>

        {/* Tabla de productos y stock */}
        <div className="bg-surface border border-gray-200 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left">
              <thead>
                <tr className="bg-page text-muted font-bold uppercase border-b border-gray-100">
                  <th className="py-3 px-4">CÓDIGO</th>
                  <th className="py-3 px-4">PRODUCTO</th>
                  <th className="py-3 px-4">CATEGORÍA</th>
                  {esAdministradora && <th className="py-3 px-4 text-right">COSTO</th>}
                  <th className="py-3 px-4 text-right">PRECIO VENTA</th>
                  <th className="py-3 px-4 text-center">STOCK ACTUAL</th>
                  <th className="py-3 px-4 text-center">STOCK MÍNIMO</th>
                  <th className="py-3 px-4 text-center">ESTADO</th>
                  {!soloLectura && <th className="py-3 px-4 text-center">ACCIONES</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loadingInventario ? (
                  <tr>
                    <td colSpan={columnas} className="py-8 text-center text-muted italic">
                      Cargando productos de la sede...
                    </td>
                  </tr>
                ) : inventarios.length === 0 ? (
                  <tr>
                    <td colSpan={columnas} className="py-8 text-center text-muted font-semibold">
                      NO HAY PRODUCTOS DISPONIBLES EN ESTA SEDE
                    </td>
                  </tr>
                ) : (
                  inventarios.map((item) => {
                    const productoCatalogo = productos.find((p) => p.idProducto === item.idProducto);
                    const stockAct = Number(item.stockActual);
                    const stockMin = Number(item.stockMinimo);

                    let insignia = (
                      <span className="bg-ok-bg text-ok text-xs font-semibold px-2.5 py-1 rounded-full inline-block">
                        Normal
                      </span>
                    );

                    if (stockAct < stockMin) {
                      insignia = (
                        <span className="bg-danger-bg text-danger text-xs font-semibold px-2.5 py-1 rounded-full inline-block">
                          <AlertTriangle aria-hidden="true" className="sigeo-icono" /> Stock bajo
                        </span>
                      );
                    } else if (stockAct === stockMin) {
                      insignia = (
                        <span className="bg-warn-bg text-warn text-xs font-semibold px-2.5 py-1 rounded-full inline-block">
                          <AlertTriangle aria-hidden="true" className="sigeo-icono" /> En el mínimo
                        </span>
                      );
                    }

                    return (
                      <tr key={item.idInventario} className="hover:bg-gray-50 transition">
                        <td className="py-3.5 px-4 font-bold text-brand font-mono">
                          {item.codigoProducto}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-ink">
                          {item.nombreProducto}
                        </td>
                        <td className="py-3.5 px-4 text-muted">{item.categoria}</td>
                        {esAdministradora && (
                          <td className="py-3.5 px-4 text-right text-muted">
                            S/ {Number(productoCatalogo?.costoAdquisicion || 0).toFixed(2)}
                          </td>
                        )}
                        <td className="py-3.5 px-4 text-right font-bold text-ink">
                          S/ {Number(item.precioVenta || 0).toFixed(2)}
                        </td>
                        <td className="py-3.5 px-4 text-center font-bold text-ink">
                          {item.stockActual}
                        </td>
                        <td className="py-3.5 px-4 text-center text-muted font-medium">
                          {item.stockMinimo}
                        </td>
                        <td className="py-3.5 px-4 text-center">{insignia}</td>
                        {!soloLectura && (
                        <td className="py-3.5 px-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => abrirAgregarStock(item)}
                            className="inline-flex items-center gap-1 rounded border border-brand px-2.5 py-1 text-xs font-semibold text-brand transition hover:bg-tint cursor-pointer"
                            title="Agregar unidades que llegaron o cambiar el stock mínimo"
                          >
                            <PackagePlus aria-hidden="true" className="h-3.5 w-3.5" /> Stock
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const prod = productoCatalogo || {
                                idProducto: item.idProducto,
                                codigo: item.codigoProducto,
                                nombre: item.nombreProducto,
                                categoria: item.categoria,
                                precioVenta: item.precioVenta,
                                stock: item.stockActual,
                              };
                              handleAbrirEditar(prod);
                            }}
                            className="px-2.5 py-1 border border-field hover:border-brand text-ink hover:text-brand rounded text-xs transition cursor-pointer"
                            aria-label="Editar datos básicos" title="Editar datos básicos"
                          >
                            <Edit2 aria-hidden="true" className="sigeo-icono" />
                          </button>
                          {productoCatalogo && (
                            <button
                              type="button"
                              onClick={() => setProductoAEliminar(productoCatalogo)}
                              className="px-2.5 py-1 border border-danger-line text-danger hover:bg-danger-bg rounded text-xs transition cursor-pointer"
                              aria-label={`Eliminar ${item.nombreProducto}`} title="Eliminar del catálogo"
                            >
                              <Trash2 aria-hidden="true" className="sigeo-icono" />
                            </button>
                          )}
                          </div>
                        </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Nota al pie */}
          <div className="p-4 bg-gray-50 border-t border-gray-100 text-xs text-muted">
            {soloLectura
              ? 'Stock de la Sede Principal. Si un producto se está agotando, avise a la administradora.'
              : 'Stock de la Sede Principal. Para ingresar mercadería o cambiar el stock mínimo, use «Stock» en la fila del producto. El costo solo lo ve la administradora.'}
          </div>
        </div>
      </div>

      {/* Ventana para agregar stock */}
      {itemParaStock && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-fixed/55 p-4" onMouseDown={cerrarAlPulsarFondo(() => setItemParaStock(null), guardandoStock)}>
          <form onSubmit={guardarStock} role="dialog" aria-modal="true" aria-labelledby="titulo-stock" className="w-full max-w-sm rounded-xl border border-gray-200 bg-surface p-6 text-left shadow-xl">
            <h3 id="titulo-stock" className="text-base font-bold text-ink">Actualizar stock</h3>
            <p className="mt-1 text-xs text-muted">
              <span className="font-mono font-semibold text-brand">{itemParaStock.codigoProducto}</span> · {itemParaStock.nombreProducto}
            </p>
            <label className="mt-4 block text-xs font-semibold text-ink">
              Cantidad que llegó <span className="font-normal text-muted">(deje vacío si solo cambia el mínimo)</span>
              <input
                type="text"
                inputMode="numeric"
                autoFocus
                maxLength={5}
                value={cantidadStock}
                onChange={(e) => { setErrorStock(''); setCantidadStock(e.target.value.replace(/\D/g, '')); }}
                placeholder="Ej. 10"
                className="mt-1 h-11 w-full rounded-lg border border-field px-3 text-right text-sm text-ink outline-none focus:border-brand"
              />
            </label>
            <p className="mt-3 flex justify-between rounded-lg bg-page px-3 py-2 text-xs text-muted">
              <span>Stock actual: <strong className="text-ink">{itemParaStock.stockActual}</strong></span>
              <span>Quedará en: <strong className="text-brand">{Number(itemParaStock.stockActual) + (Number(cantidadStock) || 0)}</strong></span>
            </p>
            <label className="mt-4 block text-xs font-semibold text-ink">
              Stock mínimo <span className="font-normal text-muted">(avisa cuando el stock llega a este número)</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={5}
                value={minimoStock}
                onChange={(e) => { setErrorStock(''); setMinimoStock(e.target.value.replace(/\D/g, '')); }}
                className="mt-1 h-11 w-full rounded-lg border border-field px-3 text-right text-sm text-ink outline-none focus:border-brand"
              />
            </label>
            {errorStock && <p role="alert" className="mt-3 text-xs font-semibold text-danger">{errorStock}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setItemParaStock(null)} className="h-10 cursor-pointer rounded-lg border border-field px-4 text-xs text-muted hover:bg-gray-50">
                Cancelar
              </button>
              <button type="submit" disabled={guardandoStock} className="h-10 cursor-pointer rounded-lg bg-brand-solid px-4 text-xs font-semibold text-on-brand hover:bg-brand-solid-hover disabled:opacity-60">
                {guardandoStock ? 'Guardando…' : 'Confirmar'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal para Crear / Editar Producto */}
      {modalAbierto && (
        <div className="fixed inset-0 z-50 bg-brand-fixed/55 flex items-center justify-center p-4" onMouseDown={cerrarAlPulsarFondo(() => setModalAbierto(false))}>
          <div className="bg-surface rounded-xl shadow-xl border border-gray-200 max-w-md w-full p-6 text-left">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-100">
              <h3 className="text-base font-bold text-ink">
                {productoEnEdicion ? 'Editar Producto' : 'Nuevo Producto'}
              </h3>
              <button
                type="button"
                onClick={() => setModalAbierto(false)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGuardarProducto} noValidate className="space-y-3.5 text-xs">
              <div>
                <label className="block text-ink font-semibold mb-1">
                  Código del producto <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  disabled={Boolean(productoEnEdicion)}
                  value={formDatos.codigo}
                  {...propsCampo('codigo', formDatos.codigo)}
                  onChange={(e) =>
                    setFormDatos({ ...formDatos, codigo: e.target.value })
                  }
                  placeholder="Ej. MO-2045"
                  className="h-10 w-full border border-field rounded-lg px-3 uppercase text-sm text-ink bg-surface disabled:bg-gray-100"
                  required
                />
                <MensajeCampo campo="codigo" errores={errores} />
              </div>

              <div>
                <label className="block text-ink font-semibold mb-1">
                  Nombre descriptivo <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  value={formDatos.nombre}
                  {...propsCampo('nombre', formDatos.nombre)}
                  onChange={(e) =>
                    setFormDatos({ ...formDatos, nombre: e.target.value })
                  }
                  placeholder="Ej. Montura acetato M-2045"
                  className="h-10 w-full border border-field rounded-lg px-3 text-sm text-ink bg-surface"
                  required
                />
                <MensajeCampo campo="nombre" errores={errores} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink font-semibold mb-1">Categoría</label>
                  <select
                    value={formDatos.categoria}
                    onChange={(e) =>
                      setFormDatos({ ...formDatos, categoria: e.target.value })
                    }
                    className="h-10 w-full border border-field rounded-lg px-3 text-sm text-ink bg-surface"
                  >
                    {/* El valor es el que guarda el sistema (las monturas salen primero al vender) */}
                    <option value="MONTURAS">Montura</option>
                    <option value="LENTES DE SOL">Lente de sol</option>
                    <option value="ACCESORIOS">Accesorio</option>
                    <option value="GOTAS O SOLUCIONES">Gotas o soluciones</option>
                  </select>
                </div>

                <div>
                  <label className="block text-ink font-semibold mb-1">
                    Precio Venta (S/) <span className="text-danger">*</span>
                  </label>
                  <CampoMonto
                    value={formDatos.precioVenta}
                    {...propsCampo('precioVenta', formDatos.precioVenta)}
                    onChange={(precioVenta) => setFormDatos({ ...formDatos, precioVenta })}
                    placeholder="Ej. 150"
                    className="h-10 w-full border border-field rounded-lg px-3 text-sm text-ink bg-surface"
                    required
                  />
                <MensajeCampo campo="precioVenta" errores={errores} />
                </div>
              </div>

              {/* Costo de adquisición: SOLO visible si es Administradora */}
              {esAdministradora && (
                <div>
                  <label className="block text-ink font-semibold mb-1">
                    Costo de adquisición (S/)
                  </label>
                  <CampoMonto
                    value={formDatos.costoAdquisicion}
                    {...propsCampo('costoAdquisicion', formDatos.costoAdquisicion)}
                    onChange={(costoAdquisicion) => setFormDatos({ ...formDatos, costoAdquisicion })}
                    placeholder="Ej. 80"
                    className="h-10 w-full border border-field rounded-lg px-3 text-sm text-ink bg-surface"
                  />
                <MensajeCampo campo="costoAdquisicion" errores={errores} />
                  <span className="text-[0.625rem] text-muted">
                    Confidencial: solo visible para la Administradora general.
                  </span>
                </div>
              )}

              {!productoEnEdicion && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-ink font-semibold mb-1">
                      Stock Inicial
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formDatos.stockInicial}
                      onChange={(e) =>
                        setFormDatos({ ...formDatos, stockInicial: e.target.value })
                      }
                      className="h-10 w-full border border-field rounded-lg px-3 text-sm text-ink bg-surface"
                    />
                  </div>
                  <div>
                    <label className="block text-ink font-semibold mb-1">
                      Stock Mínimo
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formDatos.stockMinimo}
                      onChange={(e) =>
                        setFormDatos({ ...formDatos, stockMinimo: e.target.value })
                      }
                      className="h-10 w-full border border-field rounded-lg px-3 text-sm text-ink bg-surface"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setModalAbierto(false)}
                  className="h-10 px-4 bg-surface border border-field text-ink text-xs font-semibold rounded-lg hover:bg-gray-50 transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoProducto}
                  className="h-10 px-5 bg-brand-solid hover:bg-brand-solid-hover text-on-brand text-xs font-semibold rounded-lg transition cursor-pointer"
                >
                  {guardandoProducto ? 'Guardando...' : 'Guardar producto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
