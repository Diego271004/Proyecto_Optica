import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarDays, FileText, Plus, Receipt, Search, X } from 'lucide-react';
import { listarEgresos, registrarEgreso } from '../services/egresoService';
import { useNotificaciones } from '../components/NotificacionesProvider';
import { formatearSoles } from '../utils/formato';

import { useTeclaEscape } from '../hooks/useTeclaEscape';
import { cerrarAlPulsarFondo } from '../utils/modal';
import useValidacionFormulario from '../hooks/useValidacionFormulario';
import MensajeCampo from '../components/MensajeCampo';
import { requerido, numeroMayorQueCero, longitudMaxima } from '../utils/validaciones';
import CampoMonto from '../components/CampoMonto';

const ESQUEMA_EGRESO = {
  fecha: [requerido('La fecha')],
  categoria: [requerido('La categoría')],
  descripcion: [requerido('La descripción'), longitudMaxima('La descripción', 200)],
  monto: [numeroMayorQueCero('El monto')],
};
const CATEGORIAS = [
  { value: 'ALQUILER', label: 'Alquiler' },
  { value: 'SERVICIOS', label: 'Servicios' },
  { value: 'REMUNERACIONES', label: 'Remuneraciones' },
  { value: 'COMPRAS', label: 'Compras' },
  { value: 'TRANSPORTE', label: 'Transporte' },
  { value: 'MANTENIMIENTO', label: 'Mantenimiento' },
  { value: 'OTROS', label: 'Otros' },
];

function fechaLocalHoy() {
  const hoy = new Date();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${hoy.getFullYear()}-${mes}-${dia}`;
}

function mostrarFecha(fecha) {
  if (!fecha) return '—';
  const [year, month, day] = fecha.slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('es-PE');
}

const FORMULARIO_VACIO = {
  fecha: fechaLocalHoy(),
  categoria: '',
  descripcion: '',
  comprobante: '',
  monto: '',
};

export default function EgresosPage({ usuario }) {
  const { confirmar, notificar } = useNotificaciones();
  const [egresos, setEgresos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [modalAbierto, setModalAbierto] = useState(false);
  useTeclaEscape(modalAbierto, () => { setModalAbierto(false); setError(''); });
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);
  const { errores, validarFormulario, limpiar, propsCampo } = useValidacionFormulario(ESQUEMA_EGRESO);
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('');

  const cargarEgresos = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const resultado = await listarEgresos({ desde, hasta, categoria: categoriaFiltro });
      setEgresos(resultado);
    } catch (err) {
      console.error('Error al cargar egresos:', err);
      setError(err.message || 'ERROR AL CARGAR EGRESOS');
    } finally {
      setCargando(false);
    }
  }, [desde, hasta, categoriaFiltro]);

  useEffect(() => {
    cargarEgresos();
  }, [cargarEgresos]);

  const totalFiltrado = useMemo(
    () => egresos.reduce((total, egreso) => total + Number(egreso.monto || 0), 0),
    [egresos]
  );

  const abrirFormulario = () => {
    setFormulario({ ...FORMULARIO_VACIO, fecha: fechaLocalHoy() });
    limpiar();
    setModalAbierto(true);
  };

  const actualizarCampo = (event) => {
    const { name, value } = event.target;
    setFormulario((actual) => ({ ...actual, [name]: value }));
  };

  const guardarEgreso = async (event) => {
    event.preventDefault();
    const monto = Number(formulario.monto);
    if (!validarFormulario(formulario)) return;

    if (!(await confirmar(`¿Confirma registrar el egreso de ${formatearSoles(monto)}?`))) return;

    setGuardando(true);
    setError('');
    try {
      const resultado = await registrarEgreso({
        fecha: formulario.fecha,
        categoria: formulario.categoria,
        descripcion: formulario.descripcion.trim(),
        comprobante: formulario.comprobante.trim() || null,
        monto,
      });
      setModalAbierto(false);
      setFormulario({ ...FORMULARIO_VACIO, fecha: fechaLocalHoy() });
      await cargarEgresos();
      notificar(resultado.message || 'Egreso registrado correctamente.');
    } catch (err) {
      console.error('Error al registrar egreso:', err);
      setError(err.message || 'ERROR AL REGISTRAR EGRESO');
    } finally {
      setGuardando(false);
    }
  };

  const errorFormulario = modalAbierto ? error : '';

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 font-sans text-ink">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <nav className="mb-1 text-xs text-muted">
            <span>Inicio</span>
            <span className="mx-1.5">/</span>
            <span className="font-semibold text-ink">Egresos</span>
          </nav>
          <h1 className="text-3xl font-bold">Egresos</h1>
          <p className="mt-1 text-sm text-muted">
            Registra y consulta los gastos de {usuario?.nombreSede || 'esta sede'}.
          </p>
        </div>
        <button
          type="button"
          onClick={abrirFormulario}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-brand-solid px-5 text-sm font-semibold text-on-brand shadow-sm transition hover:bg-brand-solid-hover"
        >
          <Plus className="h-4 w-4" />
          Registrar egreso
        </button>
      </div>

      {error && !modalAbierto && (
        <div role="alert" className="mb-5 rounded-xl border border-danger-line bg-danger-bg px-4 py-3 text-sm font-medium text-danger">
          {error}
        </div>
      )}

      <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <article className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-tint text-brand">
              <Receipt className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-medium text-muted">Total en el período filtrado</p>
              <p className="mt-0.5 text-2xl font-bold text-ink">{formatearSoles(totalFiltrado)}</p>
            </div>
          </div>
        </article>
        <article className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-tint text-brand">
              <FileText className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-medium text-muted">Registros encontrados</p>
              <p className="mt-0.5 text-2xl font-bold text-ink">{egresos.length}</p>
            </div>
          </div>
        </article>
      </section>

      <section className="mb-5 rounded-2xl border border-line bg-surface p-4 shadow-sm">
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block text-xs font-semibold text-muted">
            Desde
            <span className="relative mt-1.5 block">
              <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
              <input
                type="date"
                value={desde}
                onChange={(event) => setDesde(event.target.value)}
                className="h-10 w-full rounded-lg border border-field bg-surface pl-9 pr-3 text-sm text-ink"
              />
            </span>
          </label>
          <label className="block text-xs font-semibold text-muted">
            Hasta
            <span className="relative mt-1.5 block">
              <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
              <input
                type="date"
                value={hasta}
                onChange={(event) => setHasta(event.target.value)}
                className="h-10 w-full rounded-lg border border-field bg-surface pl-9 pr-3 text-sm text-ink"
              />
            </span>
          </label>
          <label className="block text-xs font-semibold text-muted">
            Categoría
            <select
              value={categoriaFiltro}
              onChange={(event) => setCategoriaFiltro(event.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-field bg-surface px-3 text-sm text-ink"
            >
              <option value="">Todas las categorías</option>
              {CATEGORIAS.map((categoria) => (
                <option key={categoria.value} value={categoria.value}>{categoria.label}</option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={cargarEgresos}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-brand px-4 text-sm font-semibold text-brand transition hover:bg-tint"
          >
            <Search className="h-4 w-4" />
            Actualizar lista
          </button>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
        <div className="border-b border-line px-5 py-4">
          <h2 className="font-bold text-ink">Historial de egresos</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-page text-xs font-semibold uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3">Fecha</th>
                <th className="px-4 py-3">Categoría</th>
                <th className="px-4 py-3">Descripción</th>
                <th className="px-4 py-3">Comprobante</th>
                <th className="px-4 py-3 text-right">Monto</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {cargando ? (
                <tr><td colSpan="5" className="px-4 py-12 text-center text-muted">Cargando egresos…</td></tr>
              ) : egresos.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-4 py-12 text-center text-muted">
                    No hay egresos para los filtros seleccionados.
                  </td>
                </tr>
              ) : egresos.map((egreso) => (
                <tr key={egreso.idEgreso} className="transition hover:bg-page/70">
                  <td className="whitespace-nowrap px-4 py-3.5 text-muted">{mostrarFecha(egreso.fecha)}</td>
                  <td className="px-4 py-3.5">
                    <span className="rounded-full bg-tint px-2.5 py-1 text-xs font-semibold text-brand">
                      {CATEGORIAS.find((item) => item.value === egreso.categoria)?.label || egreso.categoria}
                    </span>
                  </td>
                  <td className="min-w-52 px-4 py-3.5 font-medium text-ink">{egreso.descripcion}</td>
                  <td className="min-w-40 px-4 py-3.5 text-muted">
                    {egreso.comprobante || '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right font-bold text-danger">
                    {formatearSoles(egreso.monto)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {modalAbierto && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-brand-fixed/55 p-4" onMouseDown={cerrarAlPulsarFondo(() => { setModalAbierto(false); setError(''); })}>
          <section className="w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
            <header className="flex items-start justify-between border-b border-line px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-ink">Registrar egreso</h2>
                <p className="mt-1 text-xs text-muted">Completa los datos del gasto de la sede.</p>
              </div>
              <button
                type="button"
                onClick={() => { setModalAbierto(false); setError(''); }}
                className="rounded-lg p-2 text-muted transition hover:bg-surface2 hover:text-ink"
                aria-label="Cerrar formulario"
              >
                <X className="h-5 w-5" />
              </button>
            </header>
            <form onSubmit={guardarEgreso} noValidate className="space-y-4 p-6">
              {errorFormulario && (
                <div role="alert" className="rounded-lg border border-danger-line bg-danger-bg px-3 py-2.5 text-sm text-danger">
                  {errorFormulario}
                </div>
              )}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="text-xs font-semibold text-ink">
                  Fecha <span className="text-danger">*</span>
                  <input
                    type="date"
                    name="fecha"
                    required
                    value={formulario.fecha}
                    {...propsCampo('fecha', formulario.fecha)}
                    onChange={actualizarCampo}
                    className="mt-1.5 h-10 w-full rounded-lg border border-field bg-surface px-3 text-sm"
                  />
                  <MensajeCampo campo="fecha" errores={errores} />
                </label>
                <label className="text-xs font-semibold text-ink">
                  Categoría <span className="text-danger">*</span>
                  <select
                    name="categoria"
                    required
                    value={formulario.categoria}
                    {...propsCampo('categoria', formulario.categoria)}
                    onChange={actualizarCampo}
                    className="mt-1.5 h-10 w-full rounded-lg border border-field bg-surface px-3 text-sm"
                  >
                    <option value="">Seleccione una categoría</option>
                    {CATEGORIAS.map((categoria) => (
                      <option key={categoria.value} value={categoria.value}>{categoria.label}</option>
                    ))}
                  </select>
                  <MensajeCampo campo="categoria" errores={errores} />
                </label>
              </div>
              <label className="block text-xs font-semibold text-ink">
                Descripción <span className="text-danger">*</span>
                <input
                  type="text"
                  name="descripcion"
                  required
                  maxLength={200}
                  value={formulario.descripcion}
                    {...propsCampo('descripcion', formulario.descripcion)}
                  onChange={actualizarCampo}
                  placeholder="Ej. Pago de recibo de energía"
                  className="mt-1.5 h-10 w-full rounded-lg border border-field bg-surface px-3 text-sm"
                />
                <MensajeCampo campo="descripcion" errores={errores} />
              </label>
              <label className="block text-xs font-semibold text-ink">
                Monto (S/) <span className="text-danger">*</span>
                <CampoMonto
                  name="monto"
                  required
                  value={formulario.monto}
                  {...propsCampo('monto', formulario.monto)}
                  onChange={(monto) => setFormulario((actual) => ({ ...actual, monto }))}
                  placeholder="Ej. 120"
                  className="mt-1.5 h-10 w-full rounded-lg border border-field bg-surface px-3 text-sm"
                />
                <MensajeCampo campo="monto" errores={errores} />
              </label>
              <label className="block text-xs font-semibold text-ink">
                N.º de comprobante (opcional)
                <input
                  type="text"
                  name="comprobante"
                  maxLength={100}
                  value={formulario.comprobante}
                  onChange={actualizarCampo}
                  placeholder="Factura, recibo u otro"
                  className="mt-1.5 h-10 w-full rounded-lg border border-field bg-surface px-3 text-sm"
                />
              </label>
              <footer className="flex justify-end gap-3 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => { setModalAbierto(false); setError(''); }}
                  className="rounded-lg border border-field px-4 py-2 text-sm font-semibold text-ink transition hover:bg-surface2"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardando}
                  className="rounded-lg bg-brand-solid px-4 py-2 text-sm font-semibold text-on-brand transition hover:bg-brand-solid-hover disabled:opacity-60"
                >
                  {guardando ? 'Guardando…' : 'Guardar egreso'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
