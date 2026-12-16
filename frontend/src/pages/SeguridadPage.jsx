import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, LogOut, RefreshCw, Search, ShieldAlert, X } from 'lucide-react';
import PestanasSeccion from '../components/PestanasSeccion';
import RespaldosSeguridad from '../components/RespaldosSeguridad';
import { useNotificaciones } from '../components/NotificacionesProvider';
import { formatearFechaHora } from '../utils/formato';
import {
  escucharAlertasSeguridad,
  listarAlertasSeguridad,
  listarEventosSeguridad,
  revisarAlertaSeguridad,
  revocarTodasLasSesiones,
} from '../services/seguridadService';

// Nombres legibles de los patrones y eventos (HU-18)
const NOMBRES_ALERTA = {
  INTENTOS_FALLIDOS: 'Muchos inicios de sesión fallidos',
  ACCESOS_DENEGADOS: 'Accesos denegados repetidos',
  FUERA_DE_HORARIO: 'Ingreso fuera del horario',
  RESPALDO_FALLIDO: 'Respaldo fallido',
};

const NOMBRES_EVENTO = {
  LOGIN_OK: 'Inicio de sesión',
  LOGIN_FALLIDO: 'Inicio de sesión fallido',
  CUENTA_BLOQUEADA: 'Cuenta bloqueada',
  LOGOUT: 'Cierre de sesión',
  ACCESO_DENEGADO: 'Acceso denegado',
  CUENTA_CREADA: 'Cuenta creada',
  CUENTA_EDITADA: 'Cuenta editada',
  ROL_CAMBIADO: 'Rol cambiado',
  CUENTA_ACTIVADA: 'Cuenta activada',
  CUENTA_DESACTIVADA: 'Cuenta desactivada',
  CLAVE_RESTABLECIDA: 'Contraseña cambiada',
  SESIONES_REVOCADAS: 'Sesiones cerradas',
  VENTA_ANULADA: 'Venta anulada',
};

const ESTILO_RESULTADO = {
  EXITO: 'bg-ok-bg text-ok',
  FALLO: 'bg-danger-bg text-danger',
  DENEGADO: 'bg-warn-bg text-warn',
};

const PESTANAS = [
  { id: 'alertas', etiqueta: 'Alertas' },
  { id: 'bitacora', etiqueta: 'Bitácora' },
  { id: 'respaldos', etiqueta: 'Respaldos' },
];

const hoyLima = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });

function Aviso({ texto, onCerrar }) {
  if (!texto) return null;
  return (
    <div role="alert" className="mb-4 flex items-center justify-between rounded-lg border border-danger-line bg-danger-bg px-4 py-3 text-sm text-danger">
      <span>{texto}</span>
      <button type="button" onClick={onCerrar} aria-label="Cerrar mensaje"><X className="h-4 w-4" /></button>
    </div>
  );
}

/** Pestaña Alertas: primero las nuevas; la Administradora marca cada una como revisada. */
function PestanaAlertas({ onCambio }) {
  const [estado, setEstado] = useState('NUEVA');
  const [alertas, setAlertas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      setAlertas(await listarAlertasSeguridad(estado));
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, [estado]);

  useEffect(() => { cargar(); }, [cargar]);
  // Una alerta nueva o sumada llega por SignalR: la lista abierta se actualiza sola
  useEffect(() => escucharAlertasSeguridad(() => cargar()), [cargar]);

  const revisar = async (alerta) => {
    setError('');
    try {
      await revisarAlertaSeguridad(alerta.idAlerta);
      await cargar();
      onCambio();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section aria-labelledby="titulo-alertas">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <h2 id="titulo-alertas" className="text-lg font-bold">Alertas de seguridad</h2>
        <div className="flex items-end gap-2">
          <label className="text-xs font-semibold text-muted">Mostrar
            <select value={estado} onChange={(e) => setEstado(e.target.value)} className="mt-1 block h-10 rounded-lg border border-field bg-surface px-3 text-sm text-ink">
              <option value="NUEVA">Nuevas (sin revisar)</option>
              <option value="REVISADA">Revisadas</option>
              <option value="">Todas</option>
            </select>
          </label>
          <button type="button" onClick={cargar} className="inline-flex h-10 items-center gap-2 rounded-lg border border-field px-3 text-sm font-semibold hover:bg-page">
            <RefreshCw className="h-4 w-4" /> Actualizar
          </button>
        </div>
      </div>
      <Aviso texto={error} onCerrar={() => setError('')} />

      {cargando ? (
        <p className="py-8 text-center text-sm text-muted">Cargando alertas…</p>
      ) : alertas.length === 0 ? (
        <p className="rounded-xl border border-ok-line bg-ok-bg px-4 py-6 text-center text-sm font-semibold text-ok">
          {estado === 'NUEVA' ? 'Sin alertas de seguridad. El sistema no detectó actividad sospechosa.' : 'Sin alertas de seguridad para mostrar.'}
        </p>
      ) : (
        <ul className="space-y-3">
          {alertas.map((alerta) => (
            <li key={alerta.idAlerta} className={`rounded-xl border bg-surface p-4 shadow-sm ${alerta.estado === 'NUEVA' ? 'border-danger-line' : 'border-gray-200'}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex gap-3">
                  <ShieldAlert className={`mt-0.5 h-6 w-6 shrink-0 ${alerta.estado === 'NUEVA' ? 'text-danger' : 'text-muted'}`} aria-hidden="true" />
                  <div>
                    <p className="text-base font-bold text-ink">{NOMBRES_ALERTA[alerta.tipo] || alerta.tipo}</p>
                    <p className="mt-0.5 text-sm text-ink">{alerta.descripcion}</p>
                    <p className="mt-1 text-xs text-muted">
                      Detectada el {formatearFechaHora(alerta.fecha)}
                      {alerta.usuarioAfectado && <> · Usuaria: <strong>{alerta.usuarioAfectado}</strong></>}
                    </p>
                    {alerta.estado === 'REVISADA' && (
                      <p className="mt-1 text-xs text-ok">Revisada por {alerta.revisadaPor} el {formatearFechaHora(alerta.fechaRevision)}</p>
                    )}
                  </div>
                </div>
                {alerta.estado === 'NUEVA' && (
                  <button type="button" onClick={() => revisar(alerta)} className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-solid px-4 text-sm font-semibold text-on-brand hover:bg-brand-solid-hover">
                    <CheckCircle2 className="h-4 w-4" /> Marcar como revisada
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Pestaña Bitácora: eventos registrados, con filtros por fecha, usuaria y tipo. */
function PestanaBitacora() {
  const [filtro, setFiltro] = useState({ desde: hoyLima(), hasta: hoyLima(), usuario: '', tipo: '' });
  const [eventos, setEventos] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  const buscar = useCallback(async (criterio) => {
    if (criterio.desde && criterio.hasta && criterio.desde > criterio.hasta) {
      setError('La fecha «Desde» no puede ser posterior a la fecha «Hasta».');
      return;
    }
    setCargando(true);
    setError('');
    try {
      setEventos(await listarEventosSeguridad(criterio));
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, []);

  // Al abrir la pestaña se muestran los eventos de hoy
  useEffect(() => { buscar({ desde: hoyLima(), hasta: hoyLima(), usuario: '', tipo: '' }); }, [buscar]);

  const cambiar = (campo) => (e) => setFiltro((actual) => ({ ...actual, [campo]: e.target.value }));
  const enviar = (e) => {
    e.preventDefault();
    buscar(filtro);
  };

  const campo = 'mt-1 block h-10 w-full rounded-lg border border-field bg-surface px-3 text-sm text-ink';

  return (
    <section aria-labelledby="titulo-bitacora">
      <h2 id="titulo-bitacora" className="mb-1 text-lg font-bold">Bitácora de seguridad</h2>
      <p className="mb-4 text-sm text-muted">Registro de accesos, cambios de cuentas y anulaciones. No se puede modificar y se conserva 12 meses.</p>

      <form onSubmit={enviar} className="mb-4 grid gap-3 rounded-xl border border-gray-200 bg-surface p-4 sm:grid-cols-2 lg:grid-cols-5">
        <label className="text-xs font-semibold text-muted">Desde
          <input type="date" value={filtro.desde} onChange={cambiar('desde')} className={campo} />
        </label>
        <label className="text-xs font-semibold text-muted">Hasta
          <input type="date" value={filtro.hasta} onChange={cambiar('hasta')} className={campo} />
        </label>
        <label className="text-xs font-semibold text-muted">Usuaria
          <input value={filtro.usuario} onChange={cambiar('usuario')} maxLength={50} placeholder="Ej.: lperez" className={campo} />
        </label>
        <label className="text-xs font-semibold text-muted">Tipo de evento
          <select value={filtro.tipo} onChange={cambiar('tipo')} className={campo}>
            <option value="">Todos</option>
            {Object.entries(NOMBRES_EVENTO).map(([valor, nombre]) => <option key={valor} value={valor}>{nombre}</option>)}
          </select>
        </label>
        <button type="submit" className="inline-flex h-10 items-center justify-center gap-2 self-end rounded-lg bg-brand-solid px-4 text-sm font-semibold text-on-brand hover:bg-brand-solid-hover">
          <Search className="h-4 w-4" /> Buscar
        </button>
      </form>
      <Aviso texto={error} onCerrar={() => setError('')} />

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-surface shadow-sm">
        <table className="min-w-full text-left text-sm">
          <caption className="sr-only">Eventos de seguridad, más recientes primero</caption>
          <thead className="bg-page text-xs uppercase text-muted">
            <tr>
              <th scope="col" className="px-4 py-3">Fecha y hora</th>
              <th scope="col" className="px-4 py-3">Evento</th>
              <th scope="col" className="px-4 py-3">Usuaria</th>
              <th scope="col" className="px-4 py-3">Resultado</th>
              <th scope="col" className="px-4 py-3">Detalle</th>
              <th scope="col" className="px-4 py-3">IP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {cargando ? (
              <tr><td colSpan="6" className="px-4 py-8 text-center text-muted">Buscando eventos…</td></tr>
            ) : eventos.length === 0 ? (
              <tr><td colSpan="6" className="px-4 py-8 text-center text-muted">No hay eventos con estos filtros.</td></tr>
            ) : eventos.map((ev) => (
              <tr key={ev.idEvento}>
                <td className="whitespace-nowrap px-4 py-3">{formatearFechaHora(ev.fecha)}</td>
                <td className="whitespace-nowrap px-4 py-3 font-semibold">{NOMBRES_EVENTO[ev.tipo] || ev.tipo}</td>
                <td className="px-4 py-3">{ev.usuario}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${ESTILO_RESULTADO[ev.resultado] || ''}`}>{ev.resultado}</span>
                </td>
                <td className="px-4 py-3 text-muted">{ev.detalle}</td>
                <td className="px-4 py-3 font-mono text-xs text-muted">{ev.ip}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {eventos.length >= 500 && <p className="mt-2 text-xs text-muted">Se muestran los 500 eventos más recientes. Acota las fechas para ver los demás.</p>}
    </section>
  );
}

/**
 * Pantalla Seguridad (HU-18, WF-20). Solo la Administradora General: alertas de actividad
 * sospechosa y bitácora de seguridad.
 */
export default function SeguridadPage({ onAlertasCambiadas }) {
  const [pestana, setPestana] = useState('alertas');

  return (
    <div className="font-sans text-ink">
      <PestanasSeccion etiqueta="Seguridad" pestanas={PESTANAS} activa={pestana} onCambiar={setPestana} />
      <div className="mx-auto max-w-7xl p-4 sm:p-6">
        <h1 className="sr-only">Seguridad</h1>
        {pestana === 'alertas' && <PestanaAlertas onCambio={onAlertasCambiadas} />}
        {pestana === 'bitacora' && <PestanaBitacora />}
        {pestana === 'respaldos' && <RespaldosSeguridad />}
        <CerrarSesiones />
      </div>
    </div>
  );
}

/** Ante un incidente, la Administradora cierra todas las sesiones abiertas menos la suya. */
function CerrarSesiones() {
  const { confirmar, notificar } = useNotificaciones();
  const [enProceso, setEnProceso] = useState(false);
  const [error, setError] = useState('');

  const cerrarTodas = async () => {
    const ok = await confirmar(
      'Se cerrarán todas las sesiones abiertas, en cualquier computadora o celular, menos la tuya. '
      + 'Las vendedoras tendrán que volver a iniciar sesión. ¿Continuar?'
    );
    if (!ok) return;
    setEnProceso(true);
    setError('');
    try {
      const { message } = await revocarTodasLasSesiones();
      notificar(message);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnProceso(false);
    }
  };

  return (
    <section aria-labelledby="titulo-sesiones" className="mt-8 rounded-xl border border-danger-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="titulo-sesiones" className="text-base font-bold">Sesiones abiertas</h2>
          <p className="text-sm text-muted">Úsalo si sospechas que alguien entró con una cuenta ajena. Tu sesión sigue abierta.</p>
        </div>
        <button type="button" onClick={cerrarTodas} disabled={enProceso} className="inline-flex h-10 items-center gap-2 rounded-lg border border-danger-line bg-danger-bg px-4 text-sm font-semibold text-danger hover:opacity-90 disabled:opacity-60">
          <LogOut className="h-4 w-4" /> {enProceso ? 'Cerrando…' : 'Cerrar todas las sesiones'}
        </button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </section>
  );
}
