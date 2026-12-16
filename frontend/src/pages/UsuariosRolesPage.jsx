import { useCallback, useEffect, useMemo, useState } from 'react';
import { Edit2, Eye, EyeOff, Plus, Search, UserCheck, UserX, X } from 'lucide-react';
import { useNotificaciones } from '../components/NotificacionesProvider';
import { useTeclaEscape } from '../hooks/useTeclaEscape';
import { cerrarAlPulsarFondo } from '../utils/modal';
import useValidacionFormulario from '../hooks/useValidacionFormulario';
import MensajeCampo from '../components/MensajeCampo';
import { NOMBRES_ROL } from '../routes/roleRoutes';

// Qué puede hacer cada rol, para que la administradora asigne permisos sabiendo su alcance
const ALCANCE_ROL = {
  ADMINISTRADORA_GENERAL: 'Control total: vende y cobra; además edita y anula ventas, gestiona catálogo, stock, egresos, reportes y cuentas de usuario.',
  VENDEDORA: 'Atiende clientes, registra ventas, cobros, pedidos y entregas; consulta catálogo y stock sin modificarlos.',
};
const nombreRol = (rol) => NOMBRES_ROL[rol] || rol;
import { requerido, correoValido, longitudMinima, longitudMaxima } from '../utils/validaciones';

const esquemaUsuario = (editando) => ({
  usuario: [requerido('El usuario'), longitudMaxima('El usuario', 50)],
  correo: [requerido('El correo'), correoValido('El correo')],
  nombres: [requerido('Los nombres')],
  apellidos: [requerido('Los apellidos')],
  idRol: [requerido('El rol')],
  clave: editando ? [longitudMinima('La contraseña', 8)] : [requerido('La contraseña'), longitudMinima('La contraseña', 8)],
});
import {
  actualizarEstadoUsuario,
  actualizarUsuario,
  crearUsuario,
  listarUsuariosAdministracion,
} from '../services/usuarioService';

const FORMULARIO_VACIO = {
  usuario: '',
  nombres: '',
  apellidos: '',
  correo: '',
  idRol: '',
  clave: '',
};

export default function UsuariosRolesPage({ usuarioActual }) {
  const { confirmar } = useNotificaciones();
  const [usuarios, setUsuarios] = useState([]);
  const [roles, setRoles] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [modalAbierto, setModalAbierto] = useState(false);
  const [usuarioEnEdicion, setUsuarioEnEdicion] = useState(null);
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);
  const esquema = useMemo(() => esquemaUsuario(Boolean(usuarioEnEdicion)), [usuarioEnEdicion]);
  const { errores, validarFormulario, limpiar, propsCampo } = useValidacionFormulario(esquema);
  const [mostrarClave, setMostrarClave] = useState(false);
  const [guardando, setGuardando] = useState(false);
  useTeclaEscape(modalAbierto && !guardando, () => setModalAbierto(false));

  const cargarUsuarios = useCallback(async () => {
    try {
      const datos = await listarUsuariosAdministracion();
      setUsuarios(datos.usuarios || []);
      setRoles(datos.roles || []);
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los usuarios.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarUsuarios();
  }, [cargarUsuarios]);

  const usuariosFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLocaleLowerCase();
    if (!texto) return usuarios;
    return usuarios.filter((item) =>
      [item.usuario, item.nombres, item.apellidos, item.correo, item.rol, nombreRol(item.rol)]
        .filter(Boolean)
        .some((valor) => String(valor).toLocaleLowerCase().includes(texto))
    );
  }, [usuarios, busqueda]);

  const abrirCrear = () => {
    setError('');
    setUsuarioEnEdicion(null);
    setFormulario(FORMULARIO_VACIO);
    setMostrarClave(false);
    limpiar();
    setModalAbierto(true);
  };

  const abrirEditar = (item) => {
    setError('');
    setUsuarioEnEdicion(item);
    setFormulario({
      usuario: item.usuario || '',
      nombres: item.nombres || '',
      apellidos: item.apellidos || '',
      correo: item.correo || '',
      idRol: String(item.idRol),
      clave: '',
    });
    setMostrarClave(false);
    limpiar();
    setModalAbierto(true);
  };

  const actualizarCampo = (campo, valor) => {
    setFormulario((actual) => {
      const siguiente = { ...actual, [campo]: valor };
      return siguiente;
    });
  };

  const guardar = async (event) => {
    event.preventDefault();
    if (!validarFormulario(formulario)) return;
    setGuardando(true);
    setError('');
    const datos = {
      ...formulario,
      idRol: Number(formulario.idRol),
      // Sede única: el backend asigna la Sede Principal a todas las cuentas
      idSede: null,
      clave: formulario.clave || null,
    };
    try {
      if (usuarioEnEdicion) {
        await actualizarUsuario(usuarioEnEdicion.idUsuario, datos);
      } else {
        await crearUsuario(datos);
      }
      setModalAbierto(false);
      await cargarUsuarios();
    } catch (err) {
      setError(err.message || 'No se pudo guardar el usuario.');
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstado = async (item) => {
    const nuevoEstado = item.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    const accion = nuevoEstado === 'ACTIVO' ? 'activar' : 'desactivar';
    if (!(await confirmar(`¿Deseas ${accion} el usuario ${item.usuario}?`))) return;
    setError('');
    try {
      await actualizarEstadoUsuario(item.idUsuario, nuevoEstado);
      await cargarUsuarios();
    } catch (err) {
      setError(err.message || `No se pudo ${accion} el usuario.`);
    }
  };

  const rolSeleccionado = roles.find((rol) => String(rol.idRol) === formulario.idRol);

  return (
    <div className="p-4 sm:p-6 font-sans text-ink max-w-7xl mx-auto">
      <nav className="text-xs text-muted mb-1">
        <span>Inicio</span><span className="mx-1.5">/</span>
        <span className="font-semibold text-ink">Usuarios y roles</span>
      </nav>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Usuarios y roles del sistema</h1>
          <p className="mt-1 text-sm text-muted">Administra las cuentas del equipo y sus roles: administradora y vendedoras. Todas trabajan en la Sede Principal. Las contraseñas existentes no se muestran; puedes establecer una nueva al editar.</p>
        </div>
        <button type="button" onClick={abrirCrear} className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-solid px-4 text-sm font-semibold text-on-brand hover:bg-brand-solid-hover">
          <Plus className="h-4 w-4" /> Agregar usuario
        </button>
      </div>

      {error && !modalAbierto && (
        <div role="alert" className="mb-4 flex items-center justify-between rounded-lg border border-danger-line bg-danger-bg px-4 py-3 text-sm text-danger">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')} aria-label="Cerrar mensaje"><X className="h-4 w-4" /></button>
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-surface shadow-sm">
        <div className="border-b border-gray-100 p-4">
          <label className="relative block max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input value={busqueda} onChange={(event) => setBusqueda(event.target.value)} placeholder="Buscar usuario, nombre o rol..." className="h-10 w-full rounded-lg border border-field bg-surface pl-9 pr-3 text-sm text-ink outline-none focus:ring-2 focus:ring-brand" />
          </label>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-xs">
            <thead className="bg-page text-muted">
              <tr className="font-bold uppercase">
                <th className="px-4 py-3">Usuario</th>
                <th className="px-4 py-3">Nombre completo</th>
                <th className="px-4 py-3">Correo</th>
                <th className="px-4 py-3">Rol</th>
                <th className="px-4 py-3 text-center">Estado</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {cargando ? (
                <tr><td colSpan="6" className="px-4 py-8 text-center text-muted">Cargando usuarios...</td></tr>
              ) : usuariosFiltrados.length === 0 ? (
                <tr><td colSpan="6" className="px-4 py-8 text-center text-muted">No se encontraron usuarios.</td></tr>
              ) : usuariosFiltrados.map((item) => (
                <tr key={item.idUsuario} className="hover:bg-gray-50/80">
                  <td className="px-4 py-3.5 font-bold text-brand">{item.usuario}</td>
                  <td className="px-4 py-3.5 font-medium text-ink">{`${item.nombres} ${item.apellidos}`.trim()}</td>
                  <td className="px-4 py-3.5 text-muted">{item.correo}</td>
                  <td className="px-4 py-3.5 font-semibold">{nombreRol(item.rol)}</td>
                  <td className="px-4 py-3.5 text-center">
                    <span className={`rounded-full px-2.5 py-1 text-[0.6875rem] font-bold ${item.estado === 'ACTIVO' ? 'bg-ok-bg text-ok' : 'bg-gray-100 text-gray-600'}`}>{item.estado}</span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => abrirEditar(item)} className="inline-flex h-8 items-center gap-1 rounded-md border border-field px-2.5 font-semibold text-ink hover:bg-page" aria-label={`Editar ${item.usuario}`}><Edit2 className="h-3.5 w-3.5" /> Editar</button>
                      {item.usuario.toLocaleLowerCase() !== usuarioActual?.usuario?.toLocaleLowerCase() && (
                        <button type="button" onClick={() => cambiarEstado(item)} className={`inline-flex h-8 items-center gap-1 rounded-md border px-2.5 font-semibold ${item.estado === 'ACTIVO' ? 'border-danger-line text-danger hover:bg-danger-bg' : 'border-ok-line text-ok hover:bg-ok-bg'}`}>
                          {item.estado === 'ACTIVO' ? <><UserX className="h-3.5 w-3.5" /> Desactivar</> : <><UserCheck className="h-3.5 w-3.5" /> Activar</>}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {modalAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-fixed/55 p-4" onMouseDown={cerrarAlPulsarFondo(() => setModalAbierto(false), guardando)}>
          <section role="dialog" aria-modal="true" aria-labelledby="usuario-modal-titulo" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-gray-200 bg-surface p-5 shadow-xl sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 id="usuario-modal-titulo" className="text-lg font-bold">{usuarioEnEdicion ? 'Editar usuario' : 'Agregar usuario'}</h2>
              <button type="button" disabled={guardando} onClick={() => setModalAbierto(false)} aria-label="Cerrar" className="rounded p-1 text-muted hover:bg-page"><X className="h-5 w-5" /></button>
            </div>
            {error && <p role="alert" className="mb-4 rounded-lg border border-danger-line bg-danger-bg px-3 py-2 text-sm text-danger">{error}</p>}
            <form onSubmit={guardar} noValidate className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-xs font-semibold text-muted">Nombre de usuario *
                  <input maxLength={50} autoComplete="off" value={formulario.usuario} {...propsCampo('usuario', formulario.usuario)} onChange={(event) => actualizarCampo('usuario', event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-field px-3 text-sm text-ink outline-none focus:ring-2 focus:ring-brand" />
                <MensajeCampo campo="usuario" errores={errores} /></label>
                <label className="text-xs font-semibold text-muted">Correo *
                  <input type="email" maxLength={120} value={formulario.correo} {...propsCampo('correo', formulario.correo)} onChange={(event) => actualizarCampo('correo', event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-field px-3 text-sm text-ink outline-none focus:ring-2 focus:ring-brand" />
                <MensajeCampo campo="correo" errores={errores} /></label>
                <label className="text-xs font-semibold text-muted">Nombres *
                  <input maxLength={60} value={formulario.nombres} {...propsCampo('nombres', formulario.nombres)} onChange={(event) => actualizarCampo('nombres', event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-field px-3 text-sm text-ink outline-none focus:ring-2 focus:ring-brand" />
                <MensajeCampo campo="nombres" errores={errores} /></label>
                <label className="text-xs font-semibold text-muted">Apellidos *
                  <input maxLength={60} value={formulario.apellidos} {...propsCampo('apellidos', formulario.apellidos)} onChange={(event) => actualizarCampo('apellidos', event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-field px-3 text-sm text-ink outline-none focus:ring-2 focus:ring-brand" />
                <MensajeCampo campo="apellidos" errores={errores} /></label>
                <label className="text-xs font-semibold text-muted">Rol *
                  <select value={formulario.idRol} {...propsCampo('idRol', formulario.idRol)} onChange={(event) => actualizarCampo('idRol', event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-field bg-surface px-3 text-sm text-ink">
                    <option value="">Selecciona un rol</option>
                    {roles.map((rol) => <option key={rol.idRol} value={rol.idRol}>{nombreRol(rol.nombre)}</option>)}
                  </select>
                <MensajeCampo campo="idRol" errores={errores} /></label>
                <p className="self-end rounded-lg border border-tint-line bg-tint px-3 py-2 text-[0.6875rem] text-brand-ink">
                  {rolSeleccionado ? ALCANCE_ROL[rolSeleccionado.nombre] || 'Rol sin descripción.' : 'Elige un rol para ver qué podrá hacer.'}
                  {rolSeleccionado && ' Sede: Sede Principal.'}
                </p>
              </div>
              <label className="block text-xs font-semibold text-muted">
                {usuarioEnEdicion ? 'Nueva contraseña (opcional)' : 'Contraseña *'}
                <span className="relative mt-1 block">
                  <input type={mostrarClave ? 'text' : 'password'} autoComplete="new-password" value={formulario.clave} {...propsCampo('clave', formulario.clave)} onChange={(event) => actualizarCampo('clave', event.target.value)} placeholder={usuarioEnEdicion ? 'Déjala vacía para conservar la contraseña actual' : 'Mínimo 8 caracteres'} className="h-10 w-full rounded-lg border border-field px-3 pr-10 text-sm text-ink outline-none focus:ring-2 focus:ring-brand" />
                  <button type="button" onClick={() => setMostrarClave((actual) => !actual)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:bg-page" aria-label={mostrarClave ? 'Ocultar contraseña escrita' : 'Mostrar contraseña escrita'}>{mostrarClave ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
                </span>
                <MensajeCampo campo="clave" errores={errores} />
                {usuarioEnEdicion && <span className="mt-1 block font-normal">Por seguridad, no se puede recuperar ni mostrar la contraseña guardada. Ingresa una nueva solo si deseas cambiarla.</span>}
              </label>
              <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
                <button type="button" disabled={guardando} onClick={() => setModalAbierto(false)} className="h-10 rounded-lg border border-field px-4 text-sm font-semibold hover:bg-page">Cancelar</button>
                <button type="submit" disabled={guardando} className="h-10 rounded-lg bg-brand-solid px-4 text-sm font-semibold text-on-brand hover:bg-brand-solid-hover disabled:opacity-60">{guardando ? 'Guardando...' : 'Guardar usuario'}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
