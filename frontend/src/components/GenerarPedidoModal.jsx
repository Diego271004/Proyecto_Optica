import { useEffect, useState } from 'react';
import { AlertTriangle, Check, FlaskConical, Loader2, Plus, Send, Trash2, X } from 'lucide-react';
import {
  listarLaboratorios, registrarLaboratorio, eliminarLaboratorio, generarPedido,
} from '../services/pedidoService';
import { obtenerVentaPorId } from '../services/ventaService';
import { obtenerPrescripcionesPorCliente, registrarPrescripcion } from '../services/prescripcionService';
import { obtenerClientePorId } from '../services/clienteService';
import { useNotificaciones } from './NotificacionesProvider';
import { useTeclaEscape } from '../hooks/useTeclaEscape';
import FormularioMedidas from './FormularioMedidas';
import {
  MEDIDAS_VACIAS, etiquetaTipoLuna, medidasAPayload, resumirMedidas, validarMedidas,
} from '../utils/medidas';

const TIPO_LUNAS = 'LUNAS_LABORATORIO';

/**
 * Ventana para generar el pedido de las lunas de una venta. Se elige el laboratorio externo
 * (y desde aquí mismo se agregan o quitan laboratorios) y se envía. Las
 * medidas son las que se registraron al vender; solo las ventas antiguas sin medidas las piden.
 */
export default function GenerarPedidoModal({ idVenta, onCerrar, onGenerado }) {
  const { confirmar } = useNotificaciones();
  const [venta, setVenta] = useState(null);
  const [cliente, setCliente] = useState(null);
  const [recetas, setRecetas] = useState([]);
  const [laboratorios, setLaboratorios] = useState([]);
  const [idLaboratorio, setIdLaboratorio] = useState('');
  const [medidas, setMedidas] = useState({ ...MEDIDAS_VACIAS });

  const [agregandoLab, setAgregandoLab] = useState(false);
  const [nuevoLab, setNuevoLab] = useState('');
  const [guardandoLab, setGuardandoLab] = useState(false);

  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [preguntando, setPreguntando] = useState(false);
  const [error, setError] = useState('');

  const preguntar = async (mensaje) => {
    setPreguntando(true);
    try { return await confirmar(mensaje); } finally { setPreguntando(false); }
  };
  useTeclaEscape(!preguntando && !enviando, onCerrar);

  useEffect(() => {
    let vigente = true;
    (async () => {
      try {
        const [datosVenta, labs] = await Promise.all([obtenerVentaPorId(idVenta), listarLaboratorios()]);
        const [datosCliente, recetasCliente] = await Promise.all([
          obtenerClientePorId(datosVenta.idCliente).catch(() => null),
          obtenerPrescripcionesPorCliente(datosVenta.idCliente).catch(() => []),
        ]);
        if (!vigente) return;
        const activos = labs.filter((l) => l.activo !== false);
        setVenta(datosVenta);
        setCliente(datosCliente);
        setRecetas(recetasCliente);
        setLaboratorios(activos);
        if (activos.length === 1) setIdLaboratorio(String(activos[0].idLaboratorio));
      } catch (err) {
        if (vigente) setError(err.message || 'NO SE PUDO CARGAR LA VENTA');
      } finally {
        if (vigente) setCargando(false);
      }
    })();
    return () => { vigente = false; };
  }, [idVenta]);

  const lunas = (venta?.detalles || []).filter((d) => d.tipoItem === TIPO_LUNAS);
  const conMedidas = lunas.some((l) => l.idPrescripcion);
  const recetaDe = (linea) => recetas.find((r) => r.idPrescripcion === linea.idPrescripcion);

  // ---------- Laboratorios ----------
  const guardarLaboratorio = async () => {
    setError('');
    if (!nuevoLab.trim()) return setError('Escriba el nombre del laboratorio.');
    setGuardandoLab(true);
    try {
      const creado = await registrarLaboratorio({ nombre: nuevoLab.trim() });
      setLaboratorios((actuales) => [...actuales, creado].sort((a, b) => a.nombre.localeCompare(b.nombre)));
      setIdLaboratorio(String(creado.idLaboratorio));
      setNuevoLab('');
      setAgregandoLab(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardandoLab(false);
    }
    return undefined;
  };

  const quitarLaboratorio = async (lab) => {
    if (!(await preguntar(`¿Eliminar «${lab.nombre}» de la lista de laboratorios? Los pedidos ya enviados no cambian.`))) return;
    setError('');
    try {
      await eliminarLaboratorio(lab.idLaboratorio);
      setLaboratorios((actuales) => actuales.filter((l) => l.idLaboratorio !== lab.idLaboratorio));
      if (String(lab.idLaboratorio) === idLaboratorio) setIdLaboratorio('');
    } catch (err) {
      setError(err.message);
    }
  };

  // ---------- Enviar ----------
  const enviar = async () => {
    setError('');
    const laboratorio = laboratorios.find((l) => String(l.idLaboratorio) === idLaboratorio);
    if (!laboratorio) return setError('Seleccione el laboratorio que fabricará las lunas.');
    if (!conMedidas) {
      const problema = validarMedidas(medidas, lunas[0]?.tipoLuna);
      if (problema) return setError(problema);
    }
    if (!(await preguntar(`¿Enviar el pedido de la venta ${venta.numeroVenta} a «${laboratorio.nombre}»?`))) return undefined;

    setEnviando(true);
    try {
      let idPrescripcion = 0; // 0 = usar las medidas registradas con las lunas de la venta
      if (!conMedidas) {
        const respuesta = await registrarPrescripcion(medidasAPayload(medidas, venta.idCliente));
        idPrescripcion = respuesta?.data?.idPrescripcion;
        if (!idPrescripcion) throw new Error('NO SE PUDIERON GUARDAR LAS MEDIDAS');
      }
      const respuesta = await generarPedido({
        idVenta: venta.idVenta,
        idLaboratorio: Number(idLaboratorio),
        idPrescripcion, // la fecha estimada la fija el servidor (3 días)
      });
      onGenerado(respuesta.data, laboratorio);
    } catch (err) {
      setError(err.message || 'ERROR AL GENERAR PEDIDO');
    } finally {
      setEnviando(false);
    }
    return undefined;
  };

  const campo = 'mt-1 h-10 w-full rounded-lg border border-field bg-surface px-3 text-sm font-normal text-ink outline-none focus:border-brand';

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-brand-fixed/55 p-2 sm:p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="titulo-pedido" className="my-2 w-full max-w-2xl rounded-2xl border border-gray-200 bg-page shadow-2xl">
        <header className="flex items-start justify-between gap-4 rounded-t-2xl border-b border-gray-200 bg-surface px-5 py-4">
          <div>
            <h2 id="titulo-pedido" className="flex items-center gap-2 text-lg font-bold text-ink">
              <FlaskConical aria-hidden="true" className="h-5 w-5 text-brand" /> Generar pedido al laboratorio
            </h2>
            {venta && (
              <p className="mt-0.5 text-xs text-muted">
                Venta {venta.numeroVenta}
                {cliente && ` · ${cliente.nombreCompleto} · DNI ${cliente.dni}`}
              </p>
            )}
          </div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" title="Cerrar (Esc)" className="cursor-pointer rounded-lg p-2 text-muted hover:bg-page hover:text-ink">
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </header>

        {cargando ? (
          <p className="flex items-center justify-center gap-2 p-10 text-sm text-muted">
            <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> Cargando la venta…
          </p>
        ) : (
          <div className="space-y-4 p-4 sm:p-5">
            {error && (
              <p role="alert" className="flex items-start gap-2 rounded-xl border border-danger-line bg-danger-bg p-3 text-xs font-semibold text-danger">
                <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" /> {error}
              </p>
            )}

            {/* 1. Lunas a fabricar */}
            {venta && (
              <section className="rounded-xl border border-gray-200 bg-surface p-4">
                <h3 className="mb-2 text-sm font-bold text-ink">1. Lunas a fabricar</h3>
                <ul className="space-y-2 text-xs">
                  {lunas.map((linea) => (
                    <li key={linea.idDetalleVenta ?? linea.descripcion} className="rounded-lg bg-page p-2.5">
                      <p className="font-semibold text-ink">
                        {linea.descripcion}
                        {linea.tipoLuna && <span className="ml-2 rounded bg-tint px-1.5 py-0.5 text-[0.6875rem] text-brand">{etiquetaTipoLuna(linea.tipoLuna)}</span>}
                      </p>
                      {recetaDe(linea) && <p className="mt-0.5 text-muted">Medidas: {resumirMedidas(recetaDe(linea))}</p>}
                    </li>
                  ))}
                </ul>
                {!conMedidas && (
                  <div className="mt-3 rounded-lg border border-warn-line bg-warn-bg/40 p-3">
                    <p className="mb-2 text-xs font-semibold text-warn">Esta venta no tiene medidas registradas. Ingréselas para el laboratorio:</p>
                    <FormularioMedidas
                      idPrefijo="pedido"
                      medidas={medidas}
                      onCambiar={(c, v) => setMedidas((actual) => ({ ...actual, [c]: v }))}
                    />
                  </div>
                )}
              </section>
            )}

            {/* 2. Laboratorio */}
            <section className="rounded-xl border border-gray-200 bg-surface p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-ink">2. Laboratorio <span className="text-danger">*</span></h3>
                {!agregandoLab && (
                  <button
                    type="button"
                    onClick={() => { setAgregandoLab(true); setError(''); }}
                    className="flex cursor-pointer items-center gap-1 rounded-lg border border-brand px-3 py-1.5 text-xs font-semibold text-brand hover:bg-tint"
                  >
                    <Plus aria-hidden="true" className="h-3.5 w-3.5" /> Agregar laboratorio
                  </button>
                )}
              </div>

              {laboratorios.length === 0 && !agregandoLab && (
                <p className="rounded-lg bg-page p-3 text-center text-xs text-muted">
                  No hay laboratorios registrados. Agregue el primero.
                </p>
              )}

              <div role="radiogroup" aria-label="Laboratorio" className="space-y-2">
                {laboratorios.map((lab) => {
                  const elegido = String(lab.idLaboratorio) === idLaboratorio;
                  return (
                    <div
                      key={lab.idLaboratorio}
                      className={`flex items-center gap-3 rounded-lg border p-3 transition ${elegido ? 'border-brand bg-tint' : 'border-gray-200 hover:bg-page'}`}
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={elegido}
                        onClick={() => setIdLaboratorio(String(lab.idLaboratorio))}
                        className="flex flex-1 cursor-pointer items-center gap-3 text-left"
                      >
                        <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${elegido ? 'border-brand bg-brand-solid text-on-brand' : 'border-field bg-surface'}`}>
                          {elegido && <Check aria-hidden="true" className="h-3 w-3" />}
                        </span>
                        <span className="text-sm font-semibold text-ink">{lab.nombre}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => quitarLaboratorio(lab)}
                        aria-label={`Eliminar ${lab.nombre}`}
                        title="Eliminar de la lista"
                        className="cursor-pointer rounded-lg p-2 text-muted transition hover:bg-danger-bg hover:text-danger"
                      >
                        <Trash2 aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {agregandoLab && (
                <div className="mt-3 space-y-3 rounded-lg border border-dashed border-brand p-3">
                  <p className="text-xs font-bold text-ink">Nuevo laboratorio</p>
                  <label className="block text-xs font-semibold text-ink">
                    Nombre <span className="text-danger">*</span>
                    <input
                      type="text"
                      autoFocus
                      maxLength={150}
                      value={nuevoLab}
                      onChange={(e) => setNuevoLab(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); guardarLaboratorio(); } }}
                      placeholder="Ej. Laboratorio Óptico Vision Lab"
                      className={campo}
                    />
                  </label>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => { setAgregandoLab(false); setNuevoLab(''); }}
                      className="h-9 cursor-pointer rounded-lg border border-field px-3 text-xs text-muted hover:bg-page"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={guardarLaboratorio}
                      disabled={guardandoLab}
                      className="h-9 cursor-pointer rounded-lg bg-brand-solid px-3 text-xs font-semibold text-on-brand hover:bg-brand-solid-hover disabled:opacity-60"
                    >
                      {guardandoLab ? 'Guardando…' : 'Guardar laboratorio'}
                    </button>
                  </div>
                </div>
              )}
            </section>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={onCerrar} className="h-11 cursor-pointer rounded-lg border border-field bg-surface px-4 text-sm text-muted hover:bg-gray-50">
                Cancelar
              </button>
              <button
                type="button"
                onClick={enviar}
                disabled={enviando || !venta}
                className="flex h-11 cursor-pointer items-center gap-2 rounded-lg bg-brand-solid px-5 text-sm font-semibold text-on-brand hover:bg-brand-solid-hover disabled:cursor-not-allowed disabled:bg-gray-300"
              >
                {enviando ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : <Send aria-hidden="true" className="h-4 w-4" />}
                {enviando ? 'Enviando…' : 'Enviar pedido'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
