import { useState, useEffect, useCallback } from 'react';
import { Check, CircleCheck, FlaskConical, Package, RefreshCw, Wallet, X } from 'lucide-react';
import Button from '../components/Button';
import FormMessage from '../components/FormMessage';
import GenerarPedidoModal from '../components/GenerarPedidoModal';
import CobroVenta from '../components/CobroVenta';
import { listarPedidosParaEntrega, registrarEntrega } from '../services/entregaService';
import { actualizarEstadoPedido, listarVentasPendientesDePedido } from '../services/pedidoService';
import { obtenerVentaPorId } from '../services/ventaService';
import { useNotificaciones } from '../components/NotificacionesProvider';
import { useTeclaEscape } from '../hooks/useTeclaEscape';
import { usePaginacion } from '../hooks/usePaginacion';
import Paginacion from '../components/Paginacion';
import { cerrarAlPulsarFondo } from '../utils/modal';

const ANTICIPO_MINIMO = 50;
const fecha = (valor) => (valor ? new Date(valor).toLocaleDateString('es-PE', { timeZone: 'America/Lima' }) : '—');
const soles = (valor) => `S/ ${Number(valor || 0).toFixed(2)}`;

const MODULOS = {
  pedidos: {
    titulo: 'Pedidos al laboratorio',
    detalle: 'Las lunas de cada venta llegan aquí solas para enviarlas al laboratorio.',
  },
  entregas: {
    titulo: 'Entregas',
    detalle: 'Lentes que volvieron del laboratorio, listos para entregar al cliente.',
  },
};

/**
 * Dos módulos del menú que comparten datos y acciones:
 * - `modulo="pedidos"`: ventas con lunas por enviar (llegan solas al registrar la venta) y pedidos enviados a los laboratorios externos.
 * - `modulo="entregas"`: pedidos listos para entregar al cliente (exigen saldo cero) y entregas realizadas.
 * Los cobros (adelanto o saldo) se registran aquí mismo en una ventana; el saldo y el estado de
 * pago de la venta se actualizan solos en Ventas.
 */
export default function PedidosEntregasPage({ modulo = 'pedidos', onVerVenta }) {
  const { confirmar, notificar } = useNotificaciones();
  const [pedidos, setPedidos] = useState([]);
  const [porGenerar, setPorGenerar] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState({ tipo: '', texto: '' });

  const [ventaParaPedido, setVentaParaPedido] = useState(null);
  const [ventaParaCobro, setVentaParaCobro] = useState(null);
  const [pedidoParaEntrega, setPedidoParaEntrega] = useState(null);
  const [observaciones, setObservaciones] = useState('');
  useTeclaEscape(Boolean(pedidoParaEntrega), () => setPedidoParaEntrega(null));
  // Mientras la pregunta de confirmación del cobro está abierta, Esc la cierra a ella y no a la ventana
  const [preguntando, setPreguntando] = useState(false);
  const preguntar = async (texto) => {
    setPreguntando(true);
    try { return await confirmar(texto); } finally { setPreguntando(false); }
  };
  useTeclaEscape(Boolean(ventaParaCobro) && !preguntando, () => setVentaParaCobro(null));

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const [lista, pendientes] = await Promise.all([
        listarPedidosParaEntrega(null, 'TODOS'), // el backend limita a la sede de la sesión
        listarVentasPendientesDePedido(),
      ]);
      setPedidos(Array.isArray(lista) ? lista : []);
      setPorGenerar(Array.isArray(pendientes) ? pendientes : []);
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message || 'ERROR DE CONEXIÓN. INTENTE MÁS TARDE' });
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const enLaboratorio = pedidos.filter((p) => p.estado === 'PENDIENTE' || p.estado === 'EN_LABORATORIO');
  const listos = pedidos.filter((p) => p.estado === 'LISTO');
  const entregados = pedidos.filter((p) => p.estado === 'ENTREGADO');

  // ---------- Acciones ----------
  // El cobro se hace en una ventana sobre esta misma pantalla
  const cobrar = async (idVenta) => {
    try {
      setVentaParaCobro(await obtenerVentaPorId(idVenta));
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message || 'No se pudo cargar la venta para cobrar.' });
    }
  };

  const avanzarEstado = async (pedido, estado) => {
    const pregunta = estado === 'EN_LABORATORIO'
      ? '¿Confirma que el pedido fue enviado al laboratorio?'
      : '¿Confirma que las lunas regresaron del laboratorio y ya están en la tienda?';
    if (ocupado || !(await confirmar(pregunta))) return;
    setOcupado(true);
    try {
      const resultado = await actualizarEstadoPedido(pedido.idPedido, estado);
      notificar(estado === 'LISTO'
        ? `Pedido ${pedido.numeroPedido} recibido en tienda: ahora figura en el módulo Entregas.`
        : (resultado.message || 'Pedido actualizado.'));
      await cargar();
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message || 'NO SE PUDO ACTUALIZAR EL ESTADO DEL PEDIDO' });
    } finally {
      setOcupado(false);
    }
  };

  const pagoRegistrado = async () => {
    const venta = ventaParaCobro;
    setVentaParaCobro(null);
    notificar(`Pago registrado en la venta ${venta.numeroVenta}. Su saldo ya se actualizó en Ventas.`);
    await cargar();
  };

  const pedidoGenerado = async (pedido, laboratorio) => {
    setVentaParaPedido(null);
    const numero = pedido?.numeroPedido ? ` ${pedido.numeroPedido}` : '';
    notificar(`Pedido${numero} enviado a ${laboratorio.nombre}. Queda en «Enviados, esperando que regresen».`);
    await cargar();
  };

  const confirmarEntrega = async (evento) => {
    evento.preventDefault();
    if (!(await confirmar('¿Confirma registrar la entrega de este pedido al cliente?'))) return;
    setOcupado(true);
    try {
      await registrarEntrega({
        idPedido: pedidoParaEntrega.idPedido,
        observaciones: observaciones.trim() || 'Entrega realizada en óptica conforme al cliente.',
      });
      notificar(`Pedido ${pedidoParaEntrega.numeroPedido} entregado.`);
      setPedidoParaEntrega(null);
      await cargar();
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message || 'NO SE PUDO REGISTRAR LA ENTREGA' });
    } finally {
      setOcupado(false);
    }
  };

  // ---------- Vista ----------
  const enlaceVenta = (idVenta, numero) => (onVerVenta ? (
    <button type="button" onClick={() => onVerVenta({ idVenta })} className="cursor-pointer font-mono font-semibold text-brand hover:underline">
      {numero}
    </button>
  ) : <span className="font-mono font-semibold">{numero}</span>);

  const celdaCliente = (nombre, dni) => (
    <td className="px-4 py-3">
      <span className="block font-medium text-ink">{nombre}</span>
      <span className="text-[0.6875rem] text-muted">DNI {dni}</span>
    </td>
  );

  const saldoCelda = (saldo) => (
    <td className="px-4 py-3 text-right">
      {Number(saldo) > 0
        ? <span className="font-bold text-danger">{soles(saldo)}</span>
        : <span className="font-bold text-ok">Pagado</span>}
    </td>
  );

  const { titulo, detalle } = MODULOS[modulo] || MODULOS.pedidos;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 text-ink">
      <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-ink">{titulo}</h1>
          <p className="text-sm text-muted">{detalle}</p>
        </div>
        <Button type="button" variant="secondary" onClick={cargar} className="px-3 py-1.5 text-xs">
          <RefreshCw aria-hidden="true" className="sigeo-icono" /> Actualizar
        </Button>
      </div>

      <FormMessage type={mensaje.tipo} message={mensaje.texto} />

      {cargando ? (
        <p className="py-10 text-center text-sm italic text-muted">Cargando…</p>
      ) : modulo === 'pedidos' ? (
        <>
          {/* Por enviar al laboratorio */}
          <Seccion titulo="Por enviar al laboratorio" detalle="Ventas con lunas sin pedido. Para enviarlas se necesita un adelanto mínimo de S/ 50.00." cantidad={porGenerar.length} color="warn">
            {porGenerar.length === 0 ? <Vacio texto="No hay lunas pendientes de enviar." /> : (
              <Tabla cabeceras={['Venta', 'Cliente', 'Total', 'Adelanto', '']} nombre="ventas por enviar" filas={porGenerar} fila={(v) => {
                  const adelantoOk = Number(v.anticipo) >= ANTICIPO_MINIMO;
                  return (
                    <tr key={v.idVenta}>
                      <td className="px-4 py-3">{enlaceVenta(v.idVenta, v.numeroVenta)}<span className="block text-[0.6875rem] text-muted">{fecha(v.fechaVenta)}</span></td>
                      {celdaCliente(v.clienteNombre, v.clienteDni)}
                      <td className="px-4 py-3 text-right">{soles(v.total)}</td>
                      <td className="px-4 py-3 text-right font-semibold">
                        {soles(v.anticipo)}
                        {!adelantoOk && <span className="block text-[0.6875rem] font-normal text-danger">Mínimo S/ 50.00</span>}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {adelantoOk ? (
                            <button type="button" onClick={() => setVentaParaPedido(v.idVenta)} className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-brand-solid px-3 text-xs font-semibold text-on-brand hover:bg-brand-solid-hover">
                              <FlaskConical aria-hidden="true" className="h-3.5 w-3.5" /> Generar pedido
                            </button>
                          ) : (
                            <button type="button" onClick={() => cobrar(v.idVenta)} className="h-9 cursor-pointer rounded-lg border border-brand px-3 text-xs font-semibold text-brand hover:bg-tint">
                              Registrar adelanto
                            </button>
                          )}
                      </td>
                    </tr>
                  );
                }}
              />
            )}
          </Seccion>

          {/* Enviados a laboratorios externos */}
          <Seccion titulo="Enviados, esperando que regresen" detalle="Lunas que se mandaron a fabricar a un laboratorio externo. Cuando lleguen a la tienda, márquelas como recibidas y pasan al módulo Entregas." cantidad={enLaboratorio.length} color="violet">
            {enLaboratorio.length === 0 ? <Vacio texto="No hay pedidos enviados pendientes de regresar." /> : (
              <Tabla cabeceras={['Pedido', 'Venta', 'Cliente', 'Descripción', 'Laboratorio', '']} nombre="pedidos enviados" filas={enLaboratorio} fila={(p) => (
                  <tr key={p.idPedido}>
                    <td className="px-4 py-3 font-mono font-bold text-brand">{p.numeroPedido}</td>
                    <td className="px-4 py-3">{enlaceVenta(p.idVenta, p.numeroVenta)}</td>
                    {celdaCliente(p.clienteNombre, p.clienteDni)}
                    <td className="max-w-xs px-4 py-3 text-xs text-ink">{p.descripcion || '—'}</td>
                    <td className="px-4 py-3 text-xs">{p.laboratorioNombre}</td>
                    <td className="px-4 py-3 text-right">
                      {p.estado === 'PENDIENTE' ? (
                        <button type="button" disabled={ocupado} onClick={() => avanzarEstado(p, 'EN_LABORATORIO')} className="h-9 cursor-pointer rounded-lg bg-brand-solid px-3 text-xs font-semibold text-on-brand hover:bg-brand-solid-hover disabled:opacity-50">
                          Enviar a laboratorio
                        </button>
                      ) : (
                        <button type="button" disabled={ocupado} onClick={() => avanzarEstado(p, 'LISTO')} className="h-9 cursor-pointer rounded-lg bg-violet-600 px-3 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-50">
                          Marcar como recibido
                        </button>
                      )}
                    </td>
                  </tr>
                )}
              />
            )}
          </Seccion>
        </>
      ) : (
        <>
          {/* Listos para entregar */}
          <Seccion titulo="Listos para entregar" detalle="Solo se entrega si el saldo de la venta es S/ 0.00; si hay saldo, cóbrelo desde la misma fila." cantidad={listos.length} color="ok">
            {listos.length === 0 ? <Vacio texto="No hay pedidos listos para entregar." /> : (
              <Tabla cabeceras={['Pedido', 'Venta', 'Cliente', 'Total', 'Saldo', '']} nombre="pedidos listos" filas={listos} fila={(p) => {
                  const debe = Number(p.saldo) > 0;
                  return (
                    <tr key={p.idPedido} className={debe ? 'bg-danger-bg/20' : ''}>
                      <td className="px-4 py-3 font-mono font-bold text-brand">{p.numeroPedido}</td>
                      <td className="px-4 py-3">{enlaceVenta(p.idVenta, p.numeroVenta)}</td>
                      {celdaCliente(p.clienteNombre, p.clienteDni)}
                      <td className="px-4 py-3 text-right">{soles(p.total)}</td>
                      {saldoCelda(p.saldo)}
                      <td className="px-4 py-3 text-right">
                        {debe ? (
                          <button type="button" onClick={() => cobrar(p.idVenta)} className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-ok-solid px-3 text-xs font-bold text-white hover:bg-ok-solid-hover">
                            <Wallet aria-hidden="true" className="h-3.5 w-3.5" /> Cobrar {soles(p.saldo)}
                          </button>
                        ) : (
                          <button type="button" onClick={() => { setPedidoParaEntrega(p); setObservaciones(''); }} className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-brand-solid px-3 text-xs font-semibold text-on-brand hover:bg-brand-solid-hover">
                            <Package aria-hidden="true" className="h-3.5 w-3.5" /> Entregar
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                }}
              />
            )}
          </Seccion>

          {/* Entregados */}
          <Seccion titulo="Entregados" detalle="Historial de lentes entregados a los clientes." cantidad={entregados.length} color="muted">
            {entregados.length === 0 ? <Vacio texto="Aún no hay entregas registradas." /> : (
              <Tabla cabeceras={['Pedido', 'Venta', 'Cliente', 'Laboratorio', 'Entregado']} nombre="pedidos entregados" filas={entregados} fila={(p) => (
                  <tr key={p.idPedido}>
                    <td className="px-4 py-3 font-mono font-bold text-brand">{p.numeroPedido}</td>
                    <td className="px-4 py-3">{enlaceVenta(p.idVenta, p.numeroVenta)}</td>
                    {celdaCliente(p.clienteNombre, p.clienteDni)}
                    <td className="px-4 py-3 text-xs">{p.laboratorioNombre}</td>
                    <td className="px-4 py-3 text-right text-xs font-semibold text-ok">
                      <Check aria-hidden="true" className="sigeo-icono" /> {fecha(p.fechaEntrega)}
                    </td>
                  </tr>
                )}
              />
            )}
          </Seccion>
        </>
      )}

      {ventaParaPedido && (
        <GenerarPedidoModal
          idVenta={ventaParaPedido}
          onCerrar={() => setVentaParaPedido(null)}
          onGenerado={pedidoGenerado}
        />
      )}

      {ventaParaCobro && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-brand-fixed/55 p-2 sm:p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="titulo-cobro" className="my-2 w-full max-w-5xl rounded-2xl border border-gray-200 bg-page shadow-2xl">
            <header className="flex items-start justify-between gap-4 rounded-t-2xl border-b border-gray-200 bg-surface px-5 py-4">
              <div>
                <h2 id="titulo-cobro" className="text-lg font-bold text-ink">Cobrar venta {ventaParaCobro.numeroVenta}</h2>
                <p className="text-xs text-muted">
                  {Number(ventaParaCobro.total) - Number(ventaParaCobro.saldo) > 0 ? 'Cobro del saldo pendiente' : 'Adelanto para enviar las lunas al laboratorio'}
                </p>
              </div>
              <button type="button" onClick={() => setVentaParaCobro(null)} aria-label="Cerrar" title="Cerrar (Esc)" className="cursor-pointer rounded-lg p-2 text-muted hover:bg-page hover:text-ink">
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </header>
            <div className="p-4 sm:p-5">
              <CobroVenta
                venta={ventaParaCobro}
                textoCancelar="Cancelar"
                onCancelar={() => setVentaParaCobro(null)}
                onPagoCompletado={pagoRegistrado}
                confirmar={preguntar}
              />
            </div>
          </div>
        </div>
      )}

      {pedidoParaEntrega && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-fixed/55 p-4" onMouseDown={cerrarAlPulsarFondo(() => setPedidoParaEntrega(null), ocupado)}>
          <div role="dialog" aria-modal="true" aria-labelledby="titulo-entrega" className="w-full max-w-md rounded-xl border border-line bg-surface p-6 shadow-2xl">
            <h3 id="titulo-entrega" className="mb-1 text-lg font-bold text-ink">Entregar pedido</h3>
            <p className="mb-4 text-xs text-muted">
              Pedido <strong>{pedidoParaEntrega.numeroPedido}</strong> · Venta <strong>{pedidoParaEntrega.numeroVenta}</strong>
            </p>
            <p className="mb-4 flex items-center gap-2 rounded-lg border border-ok-line bg-ok-bg p-3 text-xs text-ok">
              <CircleCheck aria-hidden="true" className="sigeo-icono" /> Venta pagada: la entrega está autorizada.
            </p>
            <form onSubmit={confirmarEntrega} className="space-y-4 text-xs">
              <div>
                <span className="mb-1 block font-medium text-muted">Recibe</span>
                <p className="rounded border border-gray-200 bg-page p-2 font-semibold text-ink">
                  {pedidoParaEntrega.clienteNombre} (DNI {pedidoParaEntrega.clienteDni})
                </p>
              </div>
              <label className="block font-medium text-muted">
                Observaciones de la entrega
                <textarea
                  rows="3"
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  placeholder="Ej. Lentes probados, adaptación conforme."
                  className="mt-1 w-full rounded border border-field px-3 py-2 text-ink outline-none focus:border-brand"
                />
              </label>
              <div className="flex justify-end gap-3 border-t border-gray-100 pt-3">
                <Button type="button" variant="secondary" onClick={() => setPedidoParaEntrega(null)} className="px-4 py-2">Cancelar</Button>
                <Button type="submit" disabled={ocupado} className="px-5 py-2">{ocupado ? 'Registrando…' : 'Confirmar entrega'}</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

const COLORES = {
  warn: 'bg-warn-bg text-warn',
  violet: 'bg-violet-bg text-violet-ink',
  ok: 'bg-ok-bg text-ok',
  muted: 'bg-page text-muted',
};

function Seccion({ titulo, detalle, cantidad, color, children }) {
  return (
    <section className="mb-6 rounded-xl border border-line bg-surface p-5 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-ink">{titulo}</h2>
          <p className="mt-0.5 text-xs text-muted">{detalle}</p>
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${COLORES[color]}`}>{cantidad}</span>
      </div>
      {children}
    </section>
  );
}

/** Tabla de una sección: dibuja solo la página visible de `filas`, con `fila` para cada registro. */
function Tabla({ cabeceras, filas, fila, nombre }) {
  const paginacion = usePaginacion(filas);
  return (
    <>
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-page text-xs font-semibold uppercase text-muted">
            <tr>
              {cabeceras.map((c, i) => (
                <th key={c || i} className={`px-4 py-2.5 ${['Total', 'Adelanto', 'Saldo', 'Entregado', ''].includes(c) ? 'text-right' : ''}`}>
                  {c || <span className="sr-only">Acción</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">{paginacion.visibles.map(fila)}</tbody>
        </table>
      </div>
      <Paginacion paginacion={paginacion} nombre={nombre} />
    </>
  );
}

function Vacio({ texto }) {
  return <p className="py-5 text-center text-sm text-muted">{texto}</p>;
}
