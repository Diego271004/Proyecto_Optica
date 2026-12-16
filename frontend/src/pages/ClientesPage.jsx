import { useState, useEffect } from 'react';
import { Check, Search, UserPlus, Eye, X, AlertCircle } from 'lucide-react';
import FormMessage from '../components/FormMessage';
import { useNotificaciones } from '../components/NotificacionesProvider';
import { normalizeText } from '../utils/normalizeText';
import { registrarCliente, buscarClientes } from '../services/clienteService';

import { useTeclaEscape } from '../hooks/useTeclaEscape';
import { usePaginacion } from '../hooks/usePaginacion';
import Paginacion from '../components/Paginacion';
import { cerrarAlPulsarFondo } from '../utils/modal';
import { celularObligatorio } from '../utils/validaciones';
export default function ClientesPage({ onAbrirFicha, busquedaInicial = '' }) {
  const { confirmar } = useNotificaciones();
  const [criterio, setCriterio] = useState(busquedaInicial);
  const [clientes, setClientes] = useState([]);
  const [consultaActual, setConsultaActual] = useState(busquedaInicial); // búsqueda que produjo la lista
  const paginacion = usePaginacion(clientes, { clave: consultaActual });
  const [loading, setLoading] = useState(true);
  const [errorGlobal, setErrorGlobal] = useState('');

  // Modal Nuevo Cliente
  const [mostrarModalNuevo, setMostrarModalNuevo] = useState(false);
  useTeclaEscape(mostrarModalNuevo, () => setMostrarModalNuevo(false));
  const [formData, setFormData] = useState({
    dni: '',
    nombreCompleto: '',
    telefono: '',
    idSedeRegistro: 1,
  });
  const [formErrors, setFormErrors] = useState({});
  const [formTouched, setFormTouched] = useState({});
  const [formMensaje, setFormMensaje] = useState('');
  const [formMensajeTipo, setFormMensajeTipo] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [clienteNuevo, setClienteNuevo] = useState(null);


  // Carga inicial de clientes
  const cargarClientes = async (texto = '') => {
    setLoading(true);
    setErrorGlobal('');
    try {
      const data = await buscarClientes(normalizeText(texto));
      setClientes(Array.isArray(data) ? data : []);
      setConsultaActual(texto);
    } catch (error) {
      console.error('Error al cargar clientes:', error);
      setErrorGlobal(error.message || 'ERROR DE CONEXIÓN. INTENTE MÁS TARDE');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarClientes(busquedaInicial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Validaciones realistas de entrada en tiempo real
  const handleDniChange = (e) => {
    const raw = e.target.value;
    const digitsOnly = raw.replace(/\D/g, '').slice(0, 8);

    setFormData((prev) => ({ ...prev, dni: digitsOnly }));
    setFormTouched((prev) => ({ ...prev, dni: true }));

    if (raw !== digitsOnly) {
      setFormErrors((prev) => ({
        ...prev,
        dni: 'El DNI debe contener exactamente 8 dígitos numéricos.',
      }));
    } else if (digitsOnly.length > 0 && digitsOnly.length < 8) {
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

    setFormData((prev) => ({ ...prev, nombreCompleto: lettersOnly }));
    setFormTouched((prev) => ({ ...prev, nombreCompleto: true }));

    if (raw !== lettersOnly) {
      setFormErrors((prev) => ({
        ...prev,
        nombreCompleto: 'El nombre y apellido solo debe contener letras.',
      }));
    } else if (lettersOnly.trim().length === 0) {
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

    setFormData((prev) => ({ ...prev, telefono: digitsOnly }));
    setFormTouched((prev) => ({ ...prev, telefono: true }));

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

  const handleAbrirModalNuevo = () => {
    setFormData({
      dni: '',
      nombreCompleto: '',
      telefono: '',
      idSedeRegistro: 1,
    });
    setFormErrors({});
    setFormTouched({});
    setFormMensaje('');
    setFormMensajeTipo('');
    setMostrarModalNuevo(true);
  };

  const handleCerrarModalNuevo = () => {
    setMostrarModalNuevo(false);
  };

  const handleSubmitNuevoCliente = async (e) => {
    e.preventDefault();

    const errors = {};
    if (!formData.dni || formData.dni.length !== 8) {
      errors.dni = 'El DNI debe contener exactamente 8 dígitos numéricos.';
    }
    if (!formData.nombreCompleto || formData.nombreCompleto.trim().split(/\s+/).length < 2) {
      errors.nombreCompleto = 'Escriba el nombre y al menos un apellido.';
    }
    if (celularObligatorio(formData.telefono)) {
      errors.telefono = celularObligatorio(formData.telefono);
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      setFormTouched({ dni: true, nombreCompleto: true, telefono: true });
      setFormMensaje('COMPLETE LOS CAMPOS OBLIGATORIOS');
      setFormMensajeTipo('error');
      return;
    }

    if (!(await confirmar('¿Confirma registrar este cliente?'))) return;

    setIsSubmitting(true);
    setFormMensaje('');
    setFormMensajeTipo('');

    try {
      const payload = {
        dni: formData.dni.trim(),
        nombreCompleto: formData.nombreCompleto.trim().replace(/\s+/g, ' '),
        telefono: formData.telefono.trim(),
        idSedeRegistro: 1,
      };

      const respuesta = await registrarCliente(payload);
      setClienteNuevo(respuesta?.data || null);
      setFormMensaje('Cliente registrado correctamente.');
      setFormMensajeTipo('success');

      await cargarClientes();
      setTimeout(() => {
        setMostrarModalNuevo(false);
      }, 1200);
    } catch (err) {
      console.error('Error al registrar cliente:', err);
      const msg = err.message?.includes('EL CLIENTE YA EXISTE')
        ? 'EL CLIENTE YA EXISTE'
        : (err.message || 'ERROR DE CONEXIÓN. INTENTE MÁS TARDE');
      setFormMensaje(msg);
      setFormMensajeTipo('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatearUltimaCompra = (cliente) => {
    if (cliente.ultimaCompra) {
      const fecha = new Date(cliente.ultimaCompra);
      return Number.isNaN(fecha.getTime()) ? '-' : fecha.toLocaleDateString('es-PE');
    }
    return '-';
  };

  return (
    <main className="max-w-6xl mx-auto py-8 px-4 font-sans text-ink">
      {/* Cabecera de la Página */}
      <header className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <nav className="text-xs text-subtle mb-1">
            <span>Inicio</span>
            <span className="mx-1.5">/</span>
            <span className="font-semibold text-ink">Clientes</span>
          </nav>
          <h1 className="text-3xl font-bold text-brand">Clientes</h1>
          <p className="text-sm text-muted">
            Busque o registre un cliente y continúe con su ficha o con una venta nueva.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAbrirModalNuevo}
          className="h-11 px-5 bg-brand-solid hover:bg-brand-solid-hover text-on-brand font-semibold rounded-lg text-sm flex items-center gap-2 shadow-sm transition cursor-pointer shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span>Nuevo cliente</span>
        </button>
      </header>

      {clienteNuevo && (
        <div role="status" className="mb-4 flex flex-col gap-3 rounded-xl border border-ok-line bg-ok-bg p-4 text-xs text-ok sm:flex-row sm:items-center sm:justify-between">
          <span className="font-semibold">
            Cliente registrado: {clienteNuevo.nombreCompleto} (DNI {clienteNuevo.dni}). ¿Qué sigue?
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onAbrirFicha?.(clienteNuevo)}
              className="cursor-pointer rounded-md border border-line bg-surface px-3 py-1.5 font-medium text-ink transition hover:bg-page"
            >
              Abrir ficha
            </button>
            <button
              type="button"
              onClick={() => setClienteNuevo(null)}
              aria-label="Cerrar aviso"
              className="cursor-pointer rounded-md p-1.5 text-muted transition hover:bg-surface"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Buscador Superior */}
      <section className="bg-surface shadow-sm rounded-xl p-4 mb-6 border border-line">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle" />
            <input
              type="text"
              placeholder="Buscar por DNI, nombre o teléfono"
              value={criterio}
              onChange={(e) => setCriterio(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  cargarClientes(criterio);
                }
              }}
              className="w-full pl-10 pr-4 py-2.5 border border-line rounded-lg text-sm text-ink placeholder:text-subtle focus:border-brand focus:ring-1 focus:ring-brand outline-none transition"
            />
          </div>
          <button
            type="button"
            onClick={() => cargarClientes(criterio)}
            className="px-6 py-2.5 bg-brand-solid hover:bg-brand-solid-hover text-on-brand font-semibold rounded-lg text-sm shadow-xs transition cursor-pointer"
          >
            Buscar
          </button>
        </div>
      </section>

      {errorGlobal && (
        <div className="mb-6 p-4 bg-danger-bg border border-danger-line text-danger rounded-xl text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorGlobal}</span>
        </div>
      )}

      {/* Tabla de Resultados (Alineada al wireframe Figura 16 del SDD) */}
      <section className="bg-surface shadow-sm rounded-xl border border-line overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-line text-sm text-left">
            <thead className="bg-page text-muted text-xs font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4">DNI</th>
                <th className="py-3.5 px-4">NOMBRES Y APELLIDOS</th>
                <th className="py-3.5 px-4">TELÉFONO</th>
                <th className="py-3.5 px-4">ÚLTIMA COMPRA</th>
                <th className="py-3.5 px-4 text-center">ACCIONES</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-surface text-xs">
              {loading ? (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-subtle italic">
                    Cargando listado de clientes...
                  </td>
                </tr>
              ) : clientes.length === 0 ? (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-subtle italic">
                    No se encontraron registros para estos filtros.
                  </td>
                </tr>
              ) : (
                paginacion.visibles.map((cli) => (
                  <tr key={cli.idCliente || cli.dni} className="hover:bg-page transition">
                    <td className="py-3.5 px-4 font-bold text-brand">{cli.dni}</td>
                    <td className="py-3.5 px-4 font-medium text-ink">
                      {cli.nombreCompleto}
                    </td>
                    <td className="py-3.5 px-4 text-muted">{cli.telefono || '-'}</td>
                    <td className="py-3.5 px-4 text-muted">{formatearUltimaCompra(cli)}</td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex justify-center items-center gap-2 flex-wrap">
                        {/* 1) Abrir ficha */}
                        <button
                          type="button"
                          onClick={() => {
                            if (onAbrirFicha) onAbrirFicha(cli);
                          }}
                          className="px-2.5 py-1.5 border border-line hover:border-brand hover:text-brand text-ink bg-surface rounded-md text-xs font-medium flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
                        >
                          <Eye className="w-3.5 h-3.5 text-brand" />
                          <span>Abrir ficha</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Paginacion paginacion={paginacion} nombre="clientes" />
      </section>

      {/* Modal: Registro de Nuevo Cliente con Validaciones Estrictas */}
      {mostrarModalNuevo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-fixed/55 backdrop-blur-xs p-4" onMouseDown={cerrarAlPulsarFondo(() => setMostrarModalNuevo(false))}>
          <div className="bg-surface rounded-2xl shadow-xl max-w-lg w-full overflow-hidden border border-line animate-in fade-in zoom-in duration-150">
            {/* Cabecera del modal */}
            <div className="bg-brand-fixed text-white px-6 py-4 flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold">Nuevo Cliente</h3>
                <p className="text-xs text-blue-100">
                  Registre los datos del cliente con validación estricta.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCerrarModalNuevo}
                className="text-white hover:text-blue-200 transition cursor-pointer p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Formulario */}
            <form onSubmit={handleSubmitNuevoCliente} noValidate className="p-6 space-y-4">
              <FormMessage type={formMensajeTipo} message={formMensaje} />

              {/* DNI */}
              <div>
                <label className="block text-xs font-bold text-ink uppercase tracking-wide mb-1.5">
                  DNI <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={8}
                  placeholder="Ej. 45781236"
                  value={formData.dni}
                  onChange={handleDniChange}
                  className={`w-full px-3.5 py-2.5 text-sm rounded-lg border outline-none transition ${
                    formErrors.dni && formTouched.dni
                      ? 'border-danger bg-danger-bg/30 ring-1 ring-danger'
                      : 'border-line focus:border-brand focus:ring-1 focus:ring-brand'
                  }`}
                />
                {formErrors.dni && formTouched.dni && (
                  <p className="text-xs text-danger font-medium mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{formErrors.dni}</span>
                  </p>
                )}
              </div>

              {/* Nombre y apellido */}
              <div>
                <label className="block text-xs font-bold text-ink uppercase tracking-wide mb-1.5">
                  Nombre y apellido <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  maxLength={150}
                  placeholder="Ej. María López Ramos"
                  value={formData.nombreCompleto}
                  onChange={handleNombreChange}
                  className={`w-full px-3.5 py-2.5 text-sm rounded-lg border outline-none transition ${
                    formErrors.nombreCompleto && formTouched.nombreCompleto
                      ? 'border-danger bg-danger-bg/30 ring-1 ring-danger'
                      : 'border-line focus:border-brand focus:ring-1 focus:ring-brand'
                  }`}
                />
                {formErrors.nombreCompleto && formTouched.nombreCompleto && (
                  <p className="text-xs text-danger font-medium mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{formErrors.nombreCompleto}</span>
                  </p>
                )}
              </div>

              {/* Celular */}
              <div>
                <label className="block text-xs font-bold text-ink uppercase tracking-wide mb-1.5">
                  Celular <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={15}
                  placeholder="Ej. 964123456"
                  value={formData.telefono}
                  onChange={handleTelefonoChange}
                  className={`w-full px-3.5 py-2.5 text-sm rounded-lg border outline-none transition ${
                    formErrors.telefono && formTouched.telefono
                      ? 'border-danger bg-danger-bg/30 ring-1 ring-danger'
                      : 'border-line focus:border-brand focus:ring-1 focus:ring-brand'
                  }`}
                />
                {formErrors.telefono && formTouched.telefono && (
                  <p className="text-xs text-danger font-medium mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{formErrors.telefono}</span>
                  </p>
                )}
              </div>

              {/* Botones */}
              <div className="flex justify-end items-center gap-3 pt-3 border-t border-line">
                <button
                  type="button"
                  onClick={handleCerrarModalNuevo}
                  disabled={isSubmitting}
                  className="px-4 py-2 border border-line hover:bg-gray-50 text-muted rounded-lg text-xs font-semibold transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-brand-solid hover:bg-brand-solid-hover text-on-brand rounded-lg text-xs font-semibold shadow-xs transition cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? 'Guardando...' : <><Check aria-hidden="true" className="sigeo-icono" /> Guardar cliente</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </main>
  );
}
