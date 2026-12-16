import { useEffect, useState } from 'react';
import BotonEscuchar from './BotonEscuchar';
import {
  AlertTriangle, CheckCircle2, CreditCard, Glasses, Loader2, Plus, Trash2, UserPlus, UserRound, X,
} from 'lucide-react';
import { buscarClientes, registrarCliente, actualizarCliente } from '../services/clienteService';
import { listarInventarioSede } from '../services/inventarioService';
import { registrarVenta } from '../services/ventaService';
import { useNotificaciones } from './NotificacionesProvider';
import { useTeclaEscape } from '../hooks/useTeclaEscape';
import { useBorrador } from '../hooks/useBorrador';
import useValidacionFormulario from '../hooks/useValidacionFormulario';
import MensajeCampo from './MensajeCampo';
import PasosVenta from './PasosVenta';
import CobroVenta from './CobroVenta';
import LunasVenta from './LunasVenta';
import { medidasAPayload } from '../utils/medidas';
import { requerido, longitudExacta, celularObligatorio } from '../utils/validaciones';
import CampoMonto from './CampoMonto';
import CampoContingencia from './CampoContingencia';

// Límites de la venta (coinciden con las reglas del servidor, HU-04)
const MAX_CANTIDAD = 99;
const MAX_PRECIO = 20000;
const MSG_RANGO = 'VALORES FUERA DE RANGO';
const MSG_OBLIGATORIOS = 'COMPLETE LOS CAMPOS OBLIGATORIOS';
const CATEGORIA_MONTURA = 'MONTURAS';
const TIPO_LUNAS = 'LUNAS_LABORATORIO';

const soloLetras = (etiqueta) => (valor) =>
  !valor || /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/.test(valor) ? '' : `${etiqueta} solo debe contener letras.`;
const unirNombre = (...partes) => partes.join(' ').trim().replace(/\s+/g, ' ');
const nombreYApellido = (valor) =>
  !valor || unirNombre(valor).split(' ').length >= 2 ? '' : 'Escriba el nombre y al menos un apellido.';

const ESQUEMA_CLIENTE = {
  dni: [requerido('El DNI'), longitudExacta('El DNI', 8)],
  nombreCompleto: [requerido('El nombre y apellido'), soloLetras('El nombre y apellido'), nombreYApellido],
  celular: [celularObligatorio],
};

const CLIENTE_VACIO = { nombreCompleto: '', dni: '', celular: '' };
const datosDe = (c) => ({
  nombreCompleto: unirNombre(c.nombreCompleto || ''),
  dni: c.dni,
  celular: c.telefono?.replace(/\D/g, '') || '',
});

/**
 * Nueva venta en ventana emergente. En un solo lugar se ingresan: el cliente (nombre y
 * apellido, DNI y celular; si el DNI ya existe se completa solo), la montura, las lunas con su tipo
 * y medidas, el detalle y el resumen. Al guardar, el cliente nuevo se registra automáticamente
 * y la venta queda asociada a él. Luego, en la misma ventana, se registra el pago (paso 2).
 *
 * `onCerrar` se llama si se cancela antes de guardar; `onFinalizar(venta, pagada)` cuando la venta ya
 * está guardada (se pagó o se dejó el cobro para después).
 */
export default function NuevaVentaModal({ usuario, clienteInicial = null, onCerrar, onFinalizar }) {
  const { confirmar } = useNotificaciones();
  const idSede = usuario?.idSede ?? 1;
  const nombreSede = usuario?.nombreSede || 'Sede Principal';

  // Borrador: lo ingresado se conserva si la ventana se cierra sin querer o se recarga la página
  const borrador = useBorrador(`nueva-venta-${idSede}`);
  const [inicial] = useState(() => {
    const guardado = borrador.leer();
    const mismoCliente = !clienteInicial || guardado?.cliente?.dni === clienteInicial.dni;
    return guardado && mismoCliente && (guardado.items?.length || guardado.cliente?.dni) ? guardado : null;
  });
  const [borradorRecuperado, setBorradorRecuperado] = useState(Boolean(inicial));

  // Cliente: formulario + cliente ya registrado (si el DNI existe)
  const [cliente, setCliente] = useState(inicial?.cliente?.nombreCompleto !== undefined ? inicial.cliente : (clienteInicial ? datosDe(clienteInicial) : CLIENTE_VACIO));
  const [clienteExistente, setClienteExistente] = useState(inicial?.clienteExistente ?? clienteInicial);
  const [buscando, setBuscando] = useState(false);
  const [errorBusqueda, setErrorBusqueda] = useState('');
  const { errores, validarFormulario, limpiar: limpiarErrores, propsCampo } = useValidacionFormulario(ESQUEMA_CLIENTE);

  // Catálogo e ítems
  const [inventario, setInventario] = useState([]);
  const [cargandoInventario, setCargandoInventario] = useState(true);
  const [productoId, setProductoId] = useState('');
  // Cada par de lunas lleva una clave propia para poder editarlo o quitarlo
  const [items, setItems] = useState(() => (inicial?.items ?? []).map((i, n) => (
    i.tipoItem === TIPO_LUNAS && !i.clave ? { ...i, clave: `lunas-${Date.now()}-${n}` } : i
  )));

  const [alerta, setAlerta] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [preguntando, setPreguntando] = useState(false);
  // RN-15: venta anotada en el cuaderno durante un corte de internet
  const [contingencia, setContingencia] = useState({ activa: false, fecha: '' });
  // Venta ya registrada: la ventana pasa al paso 2 (pago)
  const [ventaGuardada, setVentaGuardada] = useState(null);

  const lunas = items.filter((i) => i.tipoItem === TIPO_LUNAS);
  const hayDatos = items.length > 0 || Object.values(cliente).some(Boolean);

  // Las preguntas de confirmación tienen su propia tecla Esc: mientras están abiertas, esta ventana no la escucha
  const preguntar = async (mensaje) => {
    setPreguntando(true);
    try {
      return await confirmar(mensaje);
    } finally {
      setPreguntando(false);
    }
  };

  const cerrar = async () => {
    if (guardando) return;
    if (ventaGuardada) {
      if (await preguntar('La venta ya está guardada. ¿Cerrar y registrar el pago después?')) onFinalizar(ventaGuardada, false);
      return;
    }
    if (hayDatos && !(await preguntar('¿Cancelar la venta? Se perderán los datos ingresados.'))) return;
    borrador.descartar();
    onCerrar();
  };
  useTeclaEscape(!preguntando && !guardando, cerrar);

  // Fondo fijo mientras la ventana está abierta
  useEffect(() => {
    const anterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = anterior; };
  }, []);

  useEffect(() => {
    if (hayDatos && !ventaGuardada) borrador.guardar({ cliente, clienteExistente, items });
    else borrador.descartar();
  }, [cliente, clienteExistente, items, hayDatos, ventaGuardada, borrador]);

  // Inventario de la sede: las monturas primero, luego otros productos
  useEffect(() => {
    let vigente = true;
    listarInventarioSede(idSede)
      .then((data) => {
        if (!vigente) return;
        const lista = Array.isArray(data) ? data : (data.data || []);
        setInventario(lista);
        const conStock = lista.filter((p) => Number(p.stockActual) > 0);
        const primero = conStock.find((p) => p.categoria === CATEGORIA_MONTURA) || conStock[0];
        if (primero) setProductoId(String(primero.idProducto));
      })
      .catch(() => vigente && setAlerta('No se pudo cargar el inventario de la sede.'))
      .finally(() => vigente && setCargandoInventario(false));
    return () => { vigente = false; };
  }, [idSede]);

  // Al completar los 8 dígitos del DNI se busca al cliente; si existe, sus datos se completan solos
  useEffect(() => {
    const dni = cliente.dni;
    if (dni.length !== 8 || clienteExistente?.dni === dni) return undefined;
    let vigente = true;
    setBuscando(true);
    setErrorBusqueda('');
    buscarClientes(dni)
      .then((lista) => {
        if (!vigente) return;
        const encontrado = lista.find((c) => c.dni === dni);
        if (encontrado) {
          setClienteExistente(encontrado);
          setCliente(datosDe(encontrado));
          limpiarErrores(); // los datos ya completos no deben seguir marcados como faltantes
        }
      })
      .catch(() => vigente && setErrorBusqueda('No se pudo verificar el DNI. Puede continuar: se validará al guardar.'))
      .finally(() => vigente && setBuscando(false));
    return () => { vigente = false; };
  }, [cliente.dni, clienteExistente, limpiarErrores]);

  const cambiarCampo = (campo, valor) => {
    if (campo === 'dni' && clienteExistente && valor !== clienteExistente.dni) {
      // Otro DNI: los datos completados del cliente anterior ya no aplican
      setClienteExistente(null);
      setCliente({ ...CLIENTE_VACIO, dni: valor });
      return;
    }
    setCliente((actual) => ({ ...actual, [campo]: valor }));
  };

  const estadoCliente = cliente.dni.length < 8 ? null
    : buscando ? 'buscando'
      : clienteExistente ? 'existente'
        : errorBusqueda ? 'error' : 'nuevo';

  // ---------- Ítems ----------
  const agregarProducto = () => {
    setAlerta('');
    const id = Number(productoId);
    const producto = inventario.find((p) => p.idProducto === id);
    if (!producto) return;

    const enVenta = items.find((i) => i.idProducto === id);
    if ((enVenta?.cantidad ?? 0) + 1 > producto.stockActual) {
      setAlerta(`STOCK INSUFICIENTE: «${producto.nombreProducto}» solo tiene ${producto.stockActual} unidad(es) en ${nombreSede}.`);
      return;
    }
    setItems((actuales) => (enVenta
      ? actuales.map((i) => (i.idProducto === id ? { ...i, cantidad: i.cantidad + 1 } : i))
      : [...actuales, {
        idProducto: id,
        tipoItem: 'PRODUCTO',
        categoria: producto.categoria,
        descripcion: `${producto.codigoProducto} - ${producto.nombreProducto}`,
        cantidad: 1,
        precioUnitario: Number(producto.precioVenta),
        descuentoLinea: 0,
        stockMaximo: producto.stockActual,
      }]));
  };

  // Agrega un par de lunas (clave null) o reemplaza el par con esa clave
  const guardarLunas = (datos, clave) => {
    setAlerta('');
    if (clave) {
      setItems((actuales) => actuales.map((i) => (i.clave === clave ? { ...i, ...datos } : i)));
      return;
    }
    setItems((actuales) => [...actuales, {
      idProducto: null, tipoItem: TIPO_LUNAS, cantidad: 1, descuentoLinea: 0, stockMaximo: null,
      clave: `lunas-${Date.now()}`, ...datos,
    }]);
  };

  const quitarLunas = (clave) => setItems((actuales) => actuales.filter((i) => i.clave !== clave));

  const cambiarCantidad = (indice, valor) => {
    setAlerta('');
    const cantidad = parseInt(valor, 10);
    const item = items[indice];
    if (Number.isNaN(cantidad) || cantidad < 1 || cantidad > MAX_CANTIDAD) {
      setAlerta(`${MSG_RANGO}: la cantidad debe estar entre 1 y ${MAX_CANTIDAD}.`);
      return;
    }
    if (item.stockMaximo !== null && cantidad > item.stockMaximo) {
      setAlerta(`STOCK INSUFICIENTE: solo hay ${item.stockMaximo} unidad(es) de «${item.descripcion}».`);
      return;
    }
    setItems(items.map((i, idx) => (idx === indice ? { ...i, cantidad } : i)));
  };

  const cambiarDescuento = (indice, valor) => {
    const descuento = parseFloat(valor) || 0;
    const linea = items[indice];
    const maximo = linea.cantidad * linea.precioUnitario;
    if (descuento < 0 || descuento > maximo) {
      setAlerta(`${MSG_RANGO}: el descuento no puede ser negativo ni mayor al subtotal de la línea (S/ ${maximo.toFixed(2)}).`);
      return;
    }
    setAlerta('');
    // Se guarda el texto tal como se escribe (p. ej. «5.») y el número para los cálculos
    setItems(items.map((i, idx) => (idx === indice ? { ...i, descuentoLinea: descuento, descuentoTexto: valor } : i)));
  };

  const eliminarItem = (indice) => {
    setItems(items.filter((_, idx) => idx !== indice));
    setAlerta('');
  };

  const subtotal = items.reduce((acc, i) => acc + i.cantidad * i.precioUnitario, 0);
  const descuentoTotal = items.reduce((acc, i) => acc + (i.descuentoLinea || 0), 0);
  const total = Math.max(0, subtotal - descuentoTotal);

  // ---------- Guardar ----------
  // Devuelve el cliente de la venta: registra al nuevo o actualiza los datos del existente si cambiaron
  const resolverCliente = async () => {
    // El nombre y apellido se guarda tal cual, en un solo dato (así «de la Cruz» no se parte)
    const datos = {
      dni: cliente.dni,
      nombreCompleto: unirNombre(cliente.nombreCompleto),
      telefono: cliente.celular,
      idSedeRegistro: idSede,
    };
    if (clienteExistente) {
      const cambio = unirNombre(clienteExistente.nombreCompleto || '') !== datos.nombreCompleto
        || (clienteExistente.telefono || '').replace(/\D/g, '') !== datos.telefono;
      if (cambio) await actualizarCliente(clienteExistente.idCliente, datos);
      const actualizado = { ...clienteExistente, ...datos };
      setClienteExistente(actualizado);
      return actualizado;
    }

    let creado;
    try {
      creado = (await registrarCliente(datos)).data;
    } catch (error) {
      if (error.message !== 'EL CLIENTE YA EXISTE') throw error;
      creado = (await buscarClientes(datos.dni)).find((c) => c.dni === datos.dni);
    }
    if (!creado?.idCliente) throw new Error('No se pudo registrar al cliente. Intente nuevamente.');
    setClienteExistente(creado);
    return creado;
  };

  const guardarYCobrar = async () => {
    setAlerta('');
    if (!validarFormulario(cliente)) {
      setAlerta(`${MSG_OBLIGATORIOS}: revise los datos del cliente.`);
      return;
    }
    if (items.length === 0) {
      setAlerta(`${MSG_OBLIGATORIOS}: agregue una montura o lunas a la venta.`);
      return;
    }
    const lineaInvalida = items.find((i) => i.cantidad < 1 || i.cantidad > MAX_CANTIDAD || i.precioUnitario <= 0 || i.precioUnitario > MAX_PRECIO);
    if (lineaInvalida) {
      setAlerta(`${MSG_RANGO}: revise la línea «${lineaInvalida.descripcion}».`);
      return;
    }

    if (contingencia.activa && !contingencia.fecha) {
      setAlerta(`${MSG_OBLIGATORIOS}: indique la fecha y hora anotadas en el cuaderno de contingencia.`);
      return;
    }

    const avisoCliente = clienteExistente
      ? `Cliente: ${unirNombre(cliente.nombreCompleto)}.`
      : `Se registrará al cliente nuevo ${unirNombre(cliente.nombreCompleto)} (DNI ${cliente.dni}).`;
    if (!(await preguntar(`${avisoCliente} ¿Guardar la venta por S/ ${total.toFixed(2)} y continuar al cobro?`))) return;

    setGuardando(true);
    try {
      const clienteVenta = await resolverCliente();

      // Cada par usa su receta guardada del cliente o envía sus medidas: la API guarda la receta
      // nueva junto con la venta, así que si la venta falla no queda una receta suelta
      const recetaDe = (luna) => (luna.idPrescripcion && luna.idClienteReceta === clienteVenta.idCliente
        ? { idPrescripcion: luna.idPrescripcion }
        : { medidas: medidasAPayload(luna.medidas || luna.medidasGuardadas, clienteVenta.idCliente) });

      const respuesta = await registrarVenta({
        idCliente: clienteVenta.idCliente,
        descuento: descuentoTotal,
        detalles: items.map((i) => ({
          idProducto: i.idProducto,
          tipoItem: i.tipoItem,
          descripcion: i.descripcion,
          cantidad: i.cantidad,
          precioUnitario: i.precioUnitario,
          ...(i.tipoItem === TIPO_LUNAS ? { tipoLuna: i.tipoLuna, ...recetaDe(i) } : {}),
        })),
        ...(contingencia.activa ? { origen: 'CONTINGENCIA', fechaOperacion: contingencia.fecha } : {}),
      });

      borrador.descartar();
      setVentaGuardada(respuesta.data);
    } catch (error) {
      const mensaje = error.message || 'ERROR AL REGISTRAR LA VENTA';
      if (mensaje.includes('VALORES FUERA DE RANGO')) setAlerta(`${MSG_RANGO}: revise cantidades, precios y descuento.`);
      else if (mensaje.includes('CLIENTE NO ENCONTRADO')) setAlerta('CLIENTE NO ENCONTRADO: vuelva a ingresar el DNI.');
      else setAlerta(mensaje);
    } finally {
      setGuardando(false);
    }
  };

  // ---------- Vista ----------
  const monturas = inventario.filter((p) => p.categoria === CATEGORIA_MONTURA);
  const otros = inventario.filter((p) => p.categoria !== CATEGORIA_MONTURA);
  const opcion = (p) => (
    <option key={p.idProducto} value={p.idProducto} disabled={Number(p.stockActual) <= 0}>
      {p.codigoProducto} - {p.nombreProducto} · S/ {Number(p.precioVenta).toFixed(2)} (stock {p.stockActual})
    </option>
  );
  const campoCliente = 'mt-1 h-10 w-full rounded-lg border border-field bg-surface px-3 text-sm font-normal text-ink outline-none focus:border-brand disabled:bg-page';

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-brand-fixed/55 p-2 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-nueva-venta"
        className="my-2 flex w-full max-w-6xl flex-col rounded-2xl border border-gray-200 bg-page shadow-2xl"
      >
        {/* Cabecera */}
        <header className="flex items-start justify-between gap-4 rounded-t-2xl border-b border-gray-200 bg-surface px-5 py-4">
          <div>
            <h2 id="titulo-nueva-venta" className="text-xl font-bold text-ink">
              {ventaGuardada ? `Pago de la venta ${ventaGuardada.numeroVenta || ''}` : 'Nueva venta'}
            </h2>
            <p className="mb-3 text-xs text-muted">
              {ventaGuardada
                ? `${unirNombre(cliente.nombreCompleto)} · DNI ${cliente.dni} · ${nombreSede}`
                : `El número de venta se asigna al guardar · ${nombreSede}`}
            </p>
            <div className="-mb-5">
              <PasosVenta
                actual={ventaGuardada ? 2 : 1}
                hechos={ventaGuardada ? [1] : []}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={cerrar}
            aria-label="Cerrar ventana de venta"
            title="Cerrar (Esc)"
            className="cursor-pointer rounded-lg p-2 text-muted transition hover:bg-page hover:text-ink"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </header>

        {ventaGuardada ? (
          <div className="p-4 sm:p-5">
            <CobroVenta
              venta={ventaGuardada}
              textoCancelar="Registrar el pago después"
              onCancelar={() => onFinalizar(ventaGuardada, false)}
              onPagoCompletado={() => onFinalizar(ventaGuardada, true)}
              confirmar={preguntar}
            />
          </div>
        ) : (
        <div className="space-y-4 p-4 sm:p-5">
          {borradorRecuperado && (
            <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-tint-line bg-tint p-3 text-xs text-brand">
              <span className="font-semibold">Se recuperó la venta que tenía en curso.</span>
              <button
                type="button"
                onClick={() => {
                  borrador.descartar();
                  setCliente(clienteInicial ? datosDe(clienteInicial) : CLIENTE_VACIO);
                  setClienteExistente(clienteInicial);
                  setItems([]);
                  setBorradorRecuperado(false);
                }}
                className="cursor-pointer rounded-md border border-brand px-3 py-1.5 font-semibold transition hover:bg-surface"
              >
                Empezar de nuevo
              </button>
            </div>
          )}

          {alerta && (
            <div role="alert" className="flex items-start justify-between gap-3 rounded-xl border border-danger-line bg-danger-bg p-3 text-xs font-medium text-danger">
              <span><AlertTriangle aria-hidden="true" className="sigeo-icono" /> {alerta}</span>
              <button type="button" aria-label="Cerrar aviso" onClick={() => setAlerta('')} className="cursor-pointer">
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Columna izquierda: cliente, montura, lunas y detalle */}
            <div className="space-y-4 lg:col-span-7">
              {/* 1. Cliente */}
              <section aria-labelledby="sec-cliente" className="rounded-xl border border-gray-200 bg-surface p-4 shadow-sm">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 id="sec-cliente" className="flex items-center gap-2 text-sm font-bold text-ink">
                    <UserRound aria-hidden="true" className="h-4 w-4 text-brand" /> 1. Datos del cliente
                  </h3>
                  <EstadoCliente estado={estadoCliente} mensajeError={errorBusqueda} />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <label className="block text-xs font-semibold text-ink sm:col-span-2">
                    Nombre y apellido <span className="text-danger">*</span>
                    <input
                      type="text"
                      autoFocus={!clienteInicial}
                      autoComplete="off"
                      value={cliente.nombreCompleto}
                      onChange={(e) => cambiarCampo('nombreCompleto', e.target.value)}
                      placeholder="Ej. Pedro Gómez Salazar"
                      className={campoCliente}
                      {...propsCampo('nombreCompleto', cliente.nombreCompleto)}
                    />
                    <MensajeCampo campo="nombreCompleto" errores={errores} />
                  </label>
                  <label className="block text-xs font-semibold text-ink">
                    DNI <span className="text-danger">*</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={8}
                      value={cliente.dni}
                      onChange={(e) => cambiarCampo('dni', e.target.value.replace(/\D/g, ''))}
                      placeholder="8 dígitos"
                      className={campoCliente}
                      {...propsCampo('dni', cliente.dni)}
                    />
                    <MensajeCampo campo="dni" errores={errores} />
                  </label>
                  <label className="block text-xs font-semibold text-ink">
                    Celular <span className="text-danger">*</span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={9}
                      value={cliente.celular}
                      onChange={(e) => cambiarCampo('celular', e.target.value.replace(/\D/g, ''))}
                      placeholder="9XX XXX XXX"
                      className={campoCliente}
                      {...propsCampo('celular', cliente.celular)}
                    />
                    <MensajeCampo campo="celular" errores={errores} />
                  </label>
                </div>
              </section>

              {/* 2. Montura */}
              <section aria-labelledby="sec-montura" className="rounded-xl border border-gray-200 bg-surface p-4 shadow-sm">
                <h3 id="sec-montura" className="mb-3 text-sm font-bold text-ink">2. Agregar montura</h3>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <label className="sr-only" htmlFor="select-montura">Montura</label>
                  <select
                    id="select-montura"
                    value={productoId}
                    onChange={(e) => setProductoId(e.target.value)}
                    disabled={cargandoInventario || inventario.length === 0}
                    className="h-10 w-full flex-1 rounded-lg border border-field bg-surface px-3 text-xs text-ink outline-none focus:border-brand"
                  >
                    {cargandoInventario && <option value="">Cargando monturas de la sede…</option>}
                    {!cargandoInventario && inventario.length === 0 && <option value="">No hay productos en el inventario</option>}
                    {monturas.length > 0 && <optgroup label="Monturas">{monturas.map(opcion)}</optgroup>}
                    {otros.length > 0 && <optgroup label="Otros productos">{otros.map(opcion)}</optgroup>}
                  </select>
                  <button
                    type="button"
                    onClick={agregarProducto}
                    disabled={!productoId}
                    className="flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-brand px-4 text-xs font-semibold text-brand transition hover:bg-tint disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Plus aria-hidden="true" className="h-4 w-4" /> Agregar montura
                  </button>
                </div>
                <p className="mt-2 text-xs text-muted">Las monturas sin stock aparecen deshabilitadas.</p>
              </section>

              {/* 3. Lunas */}
              <section aria-labelledby="sec-lunas" className="rounded-xl border border-gray-200 bg-surface p-4 shadow-sm">
                <h3 id="sec-lunas" className="flex items-center gap-2 text-sm font-bold text-ink">
                  <Glasses aria-hidden="true" className="h-4 w-4 text-brand" /> 3. Lunas
                </h3>
                <p className="mb-3 mt-1 text-xs text-muted">
                  Tipo de luna y medidas. Se envían tal cual en el pedido al laboratorio.
                </p>
                <LunasVenta lunas={lunas} onGuardar={guardarLunas} onQuitar={quitarLunas} />
              </section>

            </div>

            {/* Columna derecha: resumen */}
            <aside className="space-y-4 lg:col-span-5">
              {/* Detalle de la venta (arriba del resumen) */}
              <section aria-labelledby="sec-detalle" className="overflow-hidden rounded-xl border border-gray-200 bg-surface shadow-sm">
                <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
                  <h3 id="sec-detalle" className="text-sm font-bold text-ink">Detalle de la venta</h3>
                  <span className="text-xs text-muted">{items.length} ítem(s)</span>
                </div>
                {items.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs italic text-muted">Aún no hay ítems. Agregue una montura o las lunas.</p>
                ) : (
                  <table className="w-full text-xs">
                    <thead className="bg-page text-left font-semibold text-muted">
                      <tr>
                        <th className="px-3 py-2">Ítem</th>
                        <th className="px-2 py-2 text-center">Cant.</th>
                        <th className="px-2 py-2 text-right">Desc. S/</th>
                        <th className="px-2 py-2 text-right">Subtotal</th>
                        <th className="w-8 px-2 py-2"><span className="sr-only">Quitar</span></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {items.map((item, idx) => (
                        <tr key={item.clave ?? `producto-${item.idProducto}`} className="align-top">
                          <td className="px-3 py-2.5">
                            <EtiquetaTipo item={item} />
                            <span className="mt-1 block font-medium leading-snug text-ink">{item.descripcion}</span>
                            {item.resumenMedidas && <span className="block leading-snug text-muted">{item.resumenMedidas}</span>}
                            <span className="block text-muted">P. unit. S/ {item.precioUnitario.toFixed(2)}</span>
                          </td>
                          <td className="px-2 py-2.5 text-center">
                            {item.tipoItem === 'PRODUCTO' ? (
                              <input
                                type="number"
                                min={1}
                                max={item.stockMaximo || MAX_CANTIDAD}
                                value={item.cantidad}
                                aria-label={`Cantidad de ${item.descripcion}`}
                                onChange={(e) => cambiarCantidad(idx, e.target.value)}
                                className="h-8 w-12 rounded border border-field text-center text-xs outline-none focus:border-brand"
                              />
                            ) : <span className="inline-block pt-2 font-semibold text-ink">{item.cantidad}</span>}
                          </td>
                          <td className="px-2 py-2.5 text-right">
                            <CampoMonto
                              maxLength={8}
                              value={item.descuentoTexto ?? (item.descuentoLinea || '')}
                              placeholder="0.00"
                              aria-label={`Descuento de ${item.descripcion}`}
                              onChange={(descuento) => cambiarDescuento(idx, descuento)}
                              className="h-8 w-16 rounded border border-field px-1 text-xs outline-none focus:border-brand"
                            />
                          </td>
                          <td className="whitespace-nowrap px-2 py-2.5 pt-4 text-right font-bold text-ink">
                            S/ {Math.max(0, item.cantidad * item.precioUnitario - (item.descuentoLinea || 0)).toFixed(2)}
                          </td>
                          <td className="px-2 py-2.5 pt-3.5 text-center">
                            <button
                              type="button"
                              onClick={() => eliminarItem(idx)}
                              className="cursor-pointer text-danger"
                              aria-label={`Quitar ${item.descripcion}`}
                              title="Quitar de la venta"
                            >
                              <Trash2 aria-hidden="true" className="sigeo-icono" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </section>

              <div className="rounded-xl border border-gray-200 bg-surface p-5 shadow-sm">
                <h3 className="mb-4 text-lg font-bold text-ink">Resumen de la venta</h3>
                {cliente.nombreCompleto.trim() && (
                  <p className="mb-3 rounded-lg bg-page px-3 py-2 text-xs text-ink">
                    <span className="text-muted">Cliente: </span>
                    <strong>{unirNombre(cliente.nombreCompleto)}</strong>
                    {cliente.dni && <span className="text-muted"> · DNI {cliente.dni}</span>}
                  </p>
                )}
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between text-muted">
                    <span>Subtotal:</span>
                    <span className="font-medium text-ink">S/ {subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-muted">
                    <span>Descuento total:</span>
                    <span className="font-medium text-ok">- S/ {descuentoTotal.toFixed(2)}</span>
                  </div>
                  <div className="my-4 border-t border-gray-200" />
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-bold text-ink">Total a pagar:</span>
                    <span className="flex items-center gap-1">
                      <BotonEscuchar texto={`Total a pagar: S/ ${total.toFixed(2)}`} etiqueta="Escuchar el total" />
                      <span className="text-3xl font-bold text-brand">S/ {total.toFixed(2)}</span>
                    </span>
                  </div>
                </div>

                <CampoContingencia valor={contingencia} onCambiar={setContingencia} deshabilitado={guardando} />

                <button
                  type="button"
                  disabled={guardando || items.length === 0}
                  onClick={guardarYCobrar}
                  className="mt-6 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-brand-solid text-base font-semibold text-on-brand shadow-sm transition hover:bg-brand-solid-hover disabled:cursor-not-allowed disabled:bg-gray-300"
                >
                  {guardando
                    ? <><Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> Guardando venta…</>
                    : <><CreditCard aria-hidden="true" className="sigeo-icono" /> Guardar y cobrar</>}
                </button>
                {items.length === 0 && (
                  <p className="mt-2 text-center text-[0.6875rem] text-muted">Agregue al menos una montura o lunas.</p>
                )}
                <button
                  type="button"
                  onClick={cerrar}
                  disabled={guardando}
                  className="mt-2 h-10 w-full cursor-pointer rounded-lg border border-field text-sm text-muted transition hover:bg-gray-50"
                >
                  Cancelar venta
                </button>
              </div>
            </aside>
          </div>
        </div>
        )}
      </div>
    </div>
  );
}

/** Indica si el DNI pertenece a un cliente registrado o si se registrará uno nuevo al guardar. */
function EstadoCliente({ estado, mensajeError }) {
  if (!estado) return <span className="text-xs text-muted">Ingrese el DNI: si ya es cliente, sus datos se completan solos.</span>;
  const estilos = {
    buscando: ['text-muted', <Loader2 key="i" aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />, 'Buscando cliente…'],
    existente: ['text-ok', <CheckCircle2 key="i" aria-hidden="true" className="h-3.5 w-3.5" />, 'Cliente registrado'],
    nuevo: ['text-brand', <UserPlus key="i" aria-hidden="true" className="h-3.5 w-3.5" />, 'Cliente nuevo: se registrará al guardar la venta'],
    error: ['text-warn', <AlertTriangle key="i" aria-hidden="true" className="h-3.5 w-3.5" />, mensajeError],
  };
  const [color, icono, texto] = estilos[estado];
  return (
    <span role="status" aria-live="polite" className={`flex items-center gap-1.5 text-xs font-semibold ${color}`}>
      {icono} {texto}
    </span>
  );
}

function EtiquetaTipo({ item }) {
  if (item.tipoItem === TIPO_LUNAS) {
    return <span className="rounded bg-violet-bg px-2 py-0.5 text-xs font-semibold text-violet-ink">Lunas</span>;
  }
  return (
    <span className="rounded bg-tint-2 px-2 py-0.5 text-xs font-semibold text-brand">
      {item.categoria === CATEGORIA_MONTURA ? 'Montura' : 'Producto'}
    </span>
  );
}
