import { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Glasses,
  CheckCircle,
  AlertCircle,
  Save,
  RotateCcw,
  Calendar,
  Phone,
  FileText,
} from 'lucide-react';
import { useNotificaciones } from '../components/NotificacionesProvider';
import { obtenerHistorialCliente, actualizarCliente } from '../services/clienteService';
import { obtenerPrescripcionesPorCliente } from '../services/prescripcionService';
import { celularObligatorio } from '../utils/validaciones';

const fechaLarga = (valor) => (valor
  ? new Date(valor).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'America/Lima' })
  : '—');

/**
 * Ficha del cliente: sus datos y su historial. La pestaña Ventas muestra, por fecha, lo que compró
 * en cada venta, para reconocer a un cliente antiguo. Las recetas solo se consultan aquí: se
 * registran al vender las lunas.
 */
export default function ClienteFichaPage({ cliente: initialCliente, onVolver, onVerVenta }) {
  const { confirmar } = useNotificaciones();
  const [cliente, setCliente] = useState(initialCliente || {});
  const [activeTab, setActiveTab] = useState('ventas'); // 'ventas' | 'prescripciones'
  const [historial, setHistorial] = useState({ ventas: [], prescripciones: [] });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  // Formulario editable de datos del cliente
  const [editForm, setEditForm] = useState({
    dni: initialCliente?.dni || '',
    nombreCompleto: initialCliente?.nombreCompleto || '',
    telefono: initialCliente?.telefono || '',
  });
  const [formErrors, setFormErrors] = useState({});
  const [savingCliente, setSavingCliente] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');

  useEffect(() => {
    if (initialCliente) {
      setCliente(initialCliente);
      setEditForm({
        dni: initialCliente.dni || '',
        nombreCompleto: initialCliente.nombreCompleto || '',
        telefono: initialCliente.telefono || '',
      });
      cargarDatosHistorial(initialCliente.idCliente);
    }
  }, [initialCliente]);

  const cargarDatosHistorial = async (idCliente) => {
    if (!idCliente) return;
    setLoading(true);
    setMessage('');

    try {
      // Regla asíncrona del SDD (Anexo E): Promise.all para consultas en paralelo en el frontend
      const [historialRes, prescripcionesRes] = await Promise.all([
        obtenerHistorialCliente(idCliente),
        obtenerPrescripcionesPorCliente(idCliente),
      ]);

      setHistorial({
        ventas: historialRes?.ventas || [],
        prescripciones: prescripcionesRes || historialRes?.prescripciones || [],
      });
    } catch (err) {
      console.error('Error al cargar historial comercial:', err);
      setMessage(err.message || 'ERROR DE CONEXIÓN. INTENTE MÁS TARDE');
    } finally {
      setLoading(false);
    }
  };

  // Validaciones realistas de entrada para el formulario del cliente
  const handleDniChange = (e) => {
    const raw = e.target.value;
    const digitsOnly = raw.replace(/\D/g, '').slice(0, 8);
    setEditForm((prev) => ({ ...prev, dni: digitsOnly }));

    if (raw !== digitsOnly || (digitsOnly.length > 0 && digitsOnly.length < 8)) {
      setFormErrors((prev) => ({
        ...prev,
        dni: 'El DNI debe contener exactamente 8 dígitos numéricos.',
      }));
    } else {
      setFormErrors((prev) => {
        const copy = { ...prev };
        delete copy.dni;
        return copy;
      });
    }
  };

  const handleNombreChange = (e) => {
    const raw = e.target.value;
    const lettersOnly = raw.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, '');
    setEditForm((prev) => ({ ...prev, nombreCompleto: lettersOnly }));

    if (raw !== lettersOnly || lettersOnly.trim().length === 0) {
      setFormErrors((prev) => ({
        ...prev,
        nombreCompleto: 'El nombre y apellido solo debe contener letras.',
      }));
    } else {
      setFormErrors((prev) => {
        const copy = { ...prev };
        delete copy.nombreCompleto;
        return copy;
      });
    }
  };

  const handleTelefonoChange = (e) => {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 9);
    setEditForm((prev) => ({ ...prev, telefono: digitsOnly }));

    const error = celularObligatorio(digitsOnly);
    if (error) {
      setFormErrors((prev) => ({ ...prev, telefono: error }));
    } else {
      setFormErrors((prev) => {
        const copy = { ...prev };
        delete copy.telefono;
        return copy;
      });
    }
  };

  const handleGuardarCambiosCliente = async (e) => {
    e.preventDefault();

    const errors = {};
    if (!editForm.dni || editForm.dni.length !== 8) {
      errors.dni = 'El DNI debe contener exactamente 8 dígitos numéricos.';
    }
    if (!editForm.nombreCompleto || editForm.nombreCompleto.trim().split(/\s+/).length < 2) {
      errors.nombreCompleto = 'Escriba el nombre y al menos un apellido.';
    }
    if (celularObligatorio(editForm.telefono)) {
      errors.telefono = celularObligatorio(editForm.telefono);
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    if (!(await confirmar('¿Confirma guardar los cambios de este cliente?'))) return;

    setSavingCliente(true);
    setSaveSuccessMsg('');
    setMessage('');

    try {
      const payload = {
        dni: editForm.dni.trim(),
        nombreCompleto: editForm.nombreCompleto.trim().replace(/\s+/g, ' '),
        telefono: editForm.telefono.trim(),
        idSedeRegistro: cliente.idSedeRegistro || 1,
      };

      await actualizarCliente(cliente.idCliente, payload);

      setCliente((prev) => ({
        ...prev,
        dni: payload.dni,
        nombreCompleto: payload.nombreCompleto,
        telefono: payload.telefono,
      }));

      setSaveSuccessMsg('Datos del cliente actualizados correctamente.');
      setTimeout(() => setSaveSuccessMsg(''), 4000);
    } catch (err) {
      console.error('Error al actualizar cliente:', err);
      setMessage(err.message || 'ERROR DE CONEXIÓN. INTENTE MÁS TARDE');
    } finally {
      setSavingCliente(false);
    }
  };

  const handleCancelarEdicion = () => {
    setEditForm({
      dni: cliente.dni || '',
      nombreCompleto: cliente.nombreCompleto || '',
      telefono: cliente.telefono || '',
    });
    setFormErrors({});
    setSaveSuccessMsg('');
  };

  return (
    <main className="max-w-6xl mx-auto py-8 px-4 font-sans text-ink">
      {/* Breadcrumb y Botón Volver */}
      <div className="flex items-center justify-between mb-4">
        <button
          type="button"
          onClick={onVolver}
          className="text-xs font-semibold text-brand hover:text-brand-hover flex items-center gap-1.5 transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver a clientes</span>
        </button>

        <nav className="text-xs text-subtle">
          <span>Inicio</span>
          <span className="mx-1.5">/</span>
          <span>Clientes</span>
          <span className="mx-1.5">/</span>
          <span className="font-semibold text-ink">Ficha del cliente</span>
        </nav>
      </div>

      {/* Encabezado Principal de la Ficha */}
      <header className="bg-surface rounded-2xl shadow-sm border border-line p-6 mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl md:text-3xl font-bold text-ink">
              {cliente.nombreCompleto}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-tint text-brand">
              Cliente
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs text-muted">
            <span>
              <strong>DNI:</strong> {cliente.dni}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-subtle" />
              {cliente.telefono || 'Sin teléfono'}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-subtle" />
              Registrado:{' '}
              {cliente.fechaRegistro
                ? new Date(cliente.fechaRegistro).toLocaleDateString('es-PE')
                : '—'}
            </span>
          </div>
        </div>

      </header>

      {message && (
        <div className="mb-6 p-4 bg-danger-bg border border-danger-line text-danger rounded-xl text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {saveSuccessMsg && (
        <div className="mb-6 p-4 bg-ok-bg border border-ok-line text-ok rounded-xl text-xs font-semibold flex items-center gap-2">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{saveSuccessMsg}</span>
        </div>
      )}

      {/* Distribución a Dos Columnas (Figura 17 del SDD) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* COLUMNA IZQUIERDA: Tarjeta con los Datos del Cliente editables */}
        <section className="lg:col-span-4 bg-surface rounded-2xl shadow-sm border border-line p-6">
          <h2 className="text-base font-bold text-ink mb-4 pb-2 border-b border-line">
            Datos del cliente
          </h2>

          <form onSubmit={handleGuardarCambiosCliente} noValidate className="space-y-4">
            {/* DNI */}
            <div>
              <label className="block text-xs font-bold text-ink uppercase tracking-wide mb-1">
                DNI <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={8}
                value={editForm.dni}
                onChange={handleDniChange}
                className={`w-full px-3 py-2 text-xs rounded-lg border outline-none transition ${
                  formErrors.dni
                    ? 'border-danger bg-danger-bg/30 ring-1 ring-danger'
                    : 'border-line focus:border-brand focus:ring-1 focus:ring-brand'
                }`}
              />
              {formErrors.dni && (
                <p className="text-[0.6875rem] text-danger font-medium mt-1">{formErrors.dni}</p>
              )}
            </div>

            {/* Nombre y apellido */}
            <div>
              <label className="block text-xs font-bold text-ink uppercase tracking-wide mb-1">
                Nombre y apellido <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                maxLength={150}
                value={editForm.nombreCompleto}
                onChange={handleNombreChange}
                className={`w-full px-3 py-2 text-xs rounded-lg border outline-none transition ${
                  formErrors.nombreCompleto
                    ? 'border-danger bg-danger-bg/30 ring-1 ring-danger'
                    : 'border-line focus:border-brand focus:ring-1 focus:ring-brand'
                }`}
              />
              {formErrors.nombreCompleto && (
                <p className="text-[0.6875rem] text-danger font-medium mt-1">{formErrors.nombreCompleto}</p>
              )}
            </div>

            {/* Celular */}
            <div>
              <label className="block text-xs font-bold text-ink uppercase tracking-wide mb-1">
                Celular <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={15}
                value={editForm.telefono}
                onChange={handleTelefonoChange}
                className={`w-full px-3 py-2 text-xs rounded-lg border outline-none transition ${
                  formErrors.telefono
                    ? 'border-danger bg-danger-bg/30 ring-1 ring-danger'
                    : 'border-line focus:border-brand focus:ring-1 focus:ring-brand'
                }`}
              />
              {formErrors.telefono && (
                <p className="text-[0.6875rem] text-danger font-medium mt-1">{formErrors.telefono}</p>
              )}
            </div>

            {/* Botones de Guardar / Cancelar */}
            <div className="flex items-center gap-2 pt-3 border-t border-line">
              <button
                type="button"
                onClick={handleCancelarEdicion}
                disabled={savingCliente}
                className="flex-1 py-2 px-3 border border-line hover:bg-gray-50 text-muted rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Cancelar</span>
              </button>

              <button
                type="submit"
                disabled={savingCliente}
                className="flex-1 py-2 px-3 bg-brand-solid hover:bg-brand-solid-hover text-on-brand rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingCliente ? 'Guardando...' : 'Guardar cambios'}</span>
              </button>
            </div>
          </form>
        </section>

        {/* COLUMNA DERECHA: Historial Comercial con Pestañas Interactivas */}
        <section className="lg:col-span-8 bg-surface rounded-2xl shadow-sm border border-line overflow-hidden">
          {/* Pestañas Interactivas */}
          <div className="flex border-b border-line bg-page px-4 pt-2">
            <button
              type="button"
              onClick={() => setActiveTab('ventas')}
              className={`py-3 px-5 text-xs font-bold border-b-2 transition cursor-pointer flex items-center gap-2 ${
                activeTab === 'ventas'
                  ? 'border-brand text-brand bg-surface rounded-t-lg shadow-2xs'
                  : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Ventas ({historial.ventas.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('prescripciones')}
              className={`py-3 px-5 text-xs font-bold border-b-2 transition cursor-pointer flex items-center gap-2 ${
                activeTab === 'prescripciones'
                  ? 'border-brand text-brand bg-surface rounded-t-lg shadow-2xs'
                  : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              <Glasses className="w-3.5 h-3.5" />
              <span>Prescripciones ({historial.prescripciones.length})</span>
            </button>
          </div>

          {/* Contenido de la Pestaña Activa */}
          <div className="p-6">
            {loading ? (
              <div className="py-12 text-center text-subtle italic text-xs">
                Cargando historial comercial en tiempo real...
              </div>
            ) : (
              <>
                {/* 1. Pestaña Ventas */}
                {activeTab === 'ventas' && (
                  <HistorialCompras ventas={historial.ventas} onVerVenta={onVerVenta} />
                )}

                {/* 3. Pestaña Prescripciones */}
                {activeTab === 'prescripciones' && (
                  <div className="space-y-4">
                    <p className="mb-1 text-xs text-muted">
                      Medidas registradas al venderle lunas, de la más reciente a la más antigua.
                    </p>

                    {historial.prescripciones.length === 0 ? (
                      <p className="text-center text-subtle italic py-8 text-xs">
                        No se registran prescripciones para este cliente.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {historial.prescripciones.map((pr) => (
                          <div
                            key={pr.idPrescripcion}
                            className="bg-page p-4 rounded-xl border border-line text-xs shadow-2xs hover:border-brand transition"
                          >
                            <div className="flex justify-between items-center mb-2.5 pb-2 border-b border-line">
                              <span className="font-bold text-brand">
                                Receta #{pr.idPrescripcion}
                              </span>
                              <span className="text-subtle font-medium">
                                {new Date(pr.fechaPrescripcion).toLocaleDateString('es-PE')}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-2 mb-2.5">
                              <div className="bg-surface p-2.5 rounded-lg border border-line">
                                <strong className="block text-brand text-[0.6875rem] uppercase tracking-wide mb-1">
                                  Ojo Derecho (OD)
                                </strong>
                                <div className="text-ink">Esfera: {pr.odEsfera ?? '-'}</div>
                                <div className="text-ink">Cilindro: {pr.odCilindro ?? '-'}</div>
                                <div className="text-ink">
                                  Eje: {pr.odEje ? `${pr.odEje}°` : '-'}
                                </div>
                              </div>

                              <div className="bg-surface p-2.5 rounded-lg border border-line">
                                <strong className="block text-brand text-[0.6875rem] uppercase tracking-wide mb-1">
                                  Ojo Izquierdo (OI)
                                </strong>
                                <div className="text-ink">Esfera: {pr.oiEsfera ?? '-'}</div>
                                <div className="text-ink">Cilindro: {pr.oiCilindro ?? '-'}</div>
                                <div className="text-ink">
                                  Eje: {pr.oiEje ? `${pr.oiEje}°` : '-'}
                                </div>
                              </div>
                            </div>

                            <div className="flex justify-between items-center bg-surface px-3 py-2 rounded-lg border border-line text-muted text-[0.6875rem] mb-2">
                              <span>
                                <strong>Adición:</strong> {pr.adicion ? `+${pr.adicion}` : '-'}
                              </span>
                              <span>
                                <strong>DP:</strong>{' '}
                                {pr.distanciaPupilar ? `${pr.distanciaPupilar} mm` : '-'}
                              </span>
                            </div>

                            {pr.observaciones && (
                              <div className="text-muted italic bg-surface p-2.5 rounded-lg border border-line text-[0.6875rem]">
                                <strong>Obs:</strong> {pr.observaciones}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </div>

    </main>
  );
}

/** Compras del cliente, de la más reciente a la más antigua, con lo que llevó en cada una. */
function HistorialCompras({ ventas, onVerVenta }) {
  if (ventas.length === 0) {
    return <p className="py-8 text-center text-xs italic text-subtle">Este cliente aún no tiene compras.</p>;
  }

  const vigentes = ventas.filter((v) => v.estado !== 'ANULADO');
  const primera = ventas.reduce((min, v) => (new Date(v.fechaVenta) < new Date(min) ? v.fechaVenta : min), ventas[0].fechaVenta);
  const totalComprado = vigentes.reduce((suma, v) => suma + Number(v.total || 0), 0);

  return (
    <div className="space-y-4">
      <p className="rounded-lg border border-tint-line bg-tint px-4 py-2.5 text-xs text-brand">
        Primera compra el <strong>{fechaLarga(primera)}</strong> · {vigentes.length} compra(s) · Total comprado{' '}
        <strong>S/ {totalComprado.toFixed(2)}</strong>
      </p>

      <ol className="space-y-3">
        {ventas.map((v) => {
          const anulada = v.estado === 'ANULADO';
          const saldo = Number(v.saldo || 0);
          return (
            <li key={v.idVenta} className={`rounded-xl border border-line p-4 text-xs ${anulada ? 'opacity-60' : ''}`}>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-ink">{fechaLarga(v.fechaVenta)}</span>
                  {onVerVenta ? (
                    <button type="button" onClick={() => onVerVenta(v)} className="cursor-pointer font-mono font-semibold text-brand hover:underline" title="Abrir la venta">
                      {v.numeroVenta}
                    </button>
                  ) : <span className="font-mono font-semibold text-brand">{v.numeroVenta}</span>}
                </div>
                {anulada ? (
                  <span className="rounded-full border border-line bg-page px-2 py-0.5 text-[0.6875rem] font-bold text-muted">Anulada</span>
                ) : saldo > 0 ? (
                  <span className="rounded-full border border-warn-line bg-warn-bg px-2 py-0.5 text-[0.6875rem] font-bold text-warn">Debe S/ {saldo.toFixed(2)}</span>
                ) : (
                  <span className="rounded-full border border-ok-line bg-ok-bg px-2 py-0.5 text-[0.6875rem] font-bold text-ok">Pagada</span>
                )}
              </div>

              <ul className="space-y-1">
                {(v.detalles || []).map((d, n) => (
                  <li key={`${v.idVenta}-${n}`} className="flex justify-between gap-3">
                    <span className="text-ink">
                      <span className={`mr-2 rounded px-1.5 py-0.5 text-[0.625rem] font-semibold ${d.tipoItem === 'LUNAS_LABORATORIO' ? 'bg-violet-bg text-violet-ink' : 'bg-tint-2 text-brand'}`}>
                        {d.tipoItem === 'LUNAS_LABORATORIO' ? 'Lunas' : 'Producto'}
                      </span>
                      {d.descripcion}{d.cantidad > 1 && <span className="text-muted"> × {d.cantidad}</span>}
                    </span>
                    <span className="shrink-0 text-muted">S/ {Number(d.subtotal).toFixed(2)}</span>
                  </li>
                ))}
              </ul>

              <p className="mt-2 flex justify-end border-t border-line pt-2 font-bold text-ink">Total S/ {Number(v.total).toFixed(2)}</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
