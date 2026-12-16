import { AlertTriangle, BellRing, Check, CircleCheck, RefreshCw, X } from 'lucide-react';
import { useState, useEffect } from 'react';
import Button from './Button';
import FormMessage from './FormMessage';
import { listarAlertas, atenderAlerta } from '../services/alertaService';
import { useNotificaciones } from './NotificacionesProvider';

import { useTeclaEscape } from '../hooks/useTeclaEscape';
import { cerrarAlPulsarFondo } from '../utils/modal';
export default function PanelAlertas({ isOpen, onClose, onAlertaAtendida, onIrAInventario }) {
  const { confirmar } = useNotificaciones();
  const [alertas, setAlertas] = useState([]);
  const [estadoFiltro, setEstadoFiltro] = useState('ACTIVA');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  // Atender modal/input
  const [alertaSeleccionada, setAlertaSeleccionada] = useState(null);
  const [observacion, setObservacion] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const cargarAlertas = async () => {
    setLoading(true);
    setMessage('');
    try {
      const data = await listarAlertas(null, estadoFiltro);
      setAlertas(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error al cargar alertas:', err);
      setMessage(err.message || 'ERROR DE CONEXIÓN. INTENTE MÁS TARDE');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      cargarAlertas();
    }
  }, [isOpen, estadoFiltro]);

  const handleConfirmarAtencion = async (e) => {
    e.preventDefault();
    if (!alertaSeleccionada) return;

    if (!(await confirmar('¿Confirma marcar esta alerta como atendida y archivarla?'))) return;

    setIsSubmitting(true);
    setMessage('');
    try {
      await atenderAlerta(alertaSeleccionada.idAlerta, observacion);
      setMessage('Alerta atendida y archivada con éxito.');
      setMessageType('success');
      setAlertaSeleccionada(null);
      setObservacion('');
      await cargarAlertas();
      if (onAlertaAtendida) onAlertaAtendida();
    } catch (err) {
      setMessage(err.message || 'ERROR AL ATENDER ALERTA');
      setMessageType('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  useTeclaEscape(isOpen, onClose);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-fixed/55 p-4" onMouseDown={cerrarAlPulsarFondo(onClose)}>
      <div className="bg-surface rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-line">
        {/* Encabezado del Panel */}
        <div className="bg-brand-fixed text-white px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span className="text-xl"><BellRing aria-hidden="true" className="sigeo-icono" /></span>
            <div>
              <h2 className="text-lg font-bold">Alertas de Stock Mínimo en Tiempo Real</h2>
              <p className="text-xs text-blue-100">
                Notificación reactiva mediante Patrón Observer cuando StockActual &le; StockMinimo
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Cerrar alertas"
            onClick={onClose}
            className="text-white/80 hover:text-white text-2xl font-bold leading-none"
          >
            <X aria-hidden="true" className="sigeo-icono" />
          </button>
        </div>

        {/* Filtros */}
        <div className="p-4 bg-gray-50 border-b border-gray-200 flex flex-wrap gap-4 items-center justify-between text-xs">
          <div className="flex items-center gap-3">

            <div className="flex items-center gap-1.5">
              <label className="font-semibold text-gray-700">Estado:</label>
              <select
                value={estadoFiltro}
                onChange={(e) => setEstadoFiltro(e.target.value)}
                className="px-2 py-1 border border-field rounded bg-surface"
              >
                <option value="ACTIVA">Solo Activas</option>
                <option value="ATENDIDA">Atendidas</option>
                <option value="TODAS">Todas</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={cargarAlertas}
            className="text-brand hover:underline font-semibold flex items-center gap-1"
          >
            <RefreshCw aria-hidden="true" className="sigeo-icono" /> Actualizar
          </button>
        </div>

        {/* Mensajes */}
        {message && (
          <div className="px-6 pt-3">
            <FormMessage type={messageType} message={message} />
          </div>
        )}

        {/* Lista de Alertas */}
        <div className="p-6 overflow-y-auto flex-1 space-y-3">
          {loading ? (
            <p className="text-center text-gray-400 italic py-8 text-sm">
              Cargando alertas de inventario...
            </p>
          ) : alertas.length === 0 ? (
            <div className="text-center py-10 border-2 border-dashed border-gray-200 rounded-lg">
              <span className="text-3xl block mb-2"><CircleCheck aria-hidden="true" className="sigeo-icono" /></span>
              <p className="text-sm font-semibold text-gray-700">
                {estadoFiltro === 'ACTIVA'
                  ? 'No hay alertas de stock activo en este momento.'
                  : 'No se encontraron registros de alertas.'}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Todas las existencias se encuentran por encima de sus umbrales mínimos establecidos.
              </p>
            </div>
          ) : (
            alertas.map((a) => (
              <div
                key={a.idAlerta}
                className={`p-4 rounded-lg border text-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 transition ${
                  a.estado === 'ACTIVA'
                    ? 'bg-danger-bg/80 border-danger text-danger'
                    : 'bg-gray-50 border-gray-200 text-gray-600'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[0.625rem] font-bold ${
                        a.estado === 'ACTIVA'
                          ? 'bg-danger-solid text-white animate-pulse'
                          : 'bg-ok-bg text-ok'
                      }`}
                    >
                      {a.estado === 'ACTIVA' ? <><AlertTriangle aria-hidden="true" className="sigeo-icono" /> STOCK BAJO</> : <><Check aria-hidden="true" className="sigeo-icono" /> ATENDIDA</>}
                    </span>
                    <strong className="text-sm font-bold text-gray-900">{a.nombreProducto}</strong>
                    <span className="text-gray-500 font-mono text-[0.6875rem]">({a.codigoProducto})</span>
                  </div>

                  <div className="text-gray-600 flex flex-wrap gap-x-4 gap-y-1 text-[0.6875rem]">
                    <span>
                      Categoría: <strong>{a.categoria}</strong>
                    </span>
                    <span>
                      Generado: {new Date(a.fechaGeneracion).toLocaleString()}
                    </span>
                    {a.fechaAtencion && (
                      <span>
                        Atendido: {new Date(a.fechaAtencion).toLocaleString()}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-4 pt-1 font-semibold">
                    <span className="text-danger">
                      Stock Actual: <strong>{a.stockActual} unid.</strong>
                    </span>
                    <span className="text-gray-700">
                      Stock Mínimo Requerido: <strong>{a.stockMinimo} unid.</strong>
                    </span>
                    <span className="text-danger font-bold">
                      Déficit: {Math.max(0, a.stockMinimo - a.stockActual)} unid.
                    </span>
                  </div>

                  {a.observaciones && (
                    <p className="text-[0.6875rem] text-gray-500 italic mt-1">
                      Obs: {a.observaciones}
                    </p>
                  )}
                </div>

                {a.estado === 'ACTIVA' && (
                  <Button
                    type="button"
                    onClick={() => {
                      setAlertaSeleccionada(a);
                      setObservacion('');
                    }}
                    className="text-xs px-3 py-1.5 whitespace-nowrap bg-ok-solid hover:bg-ok-solid-hover"
                  >
                    <Check aria-hidden="true" className="sigeo-icono" /> Atender Alerta
                  </Button>
                )}
              </div>
            ))
          )}
        </div>

        {/* Modal interno para marcar como atendida */}
        {alertaSeleccionada && (
          <div className="p-4 bg-tint border-t border-tint-line">
            <h3 className="font-bold text-xs text-brand mb-2">
              Atender Alerta para {alertaSeleccionada.nombreProducto}
            </h3>
            <form onSubmit={handleConfirmarAtencion} className="space-y-3 text-xs">
              <input
                type="text"
                placeholder="Observación de reabastecimiento (ej. Pedido emitido al proveedor)"
                value={observacion}
                onChange={(e) => setObservacion(e.target.value)}
                className="w-full px-3 py-2 border border-field rounded outline-none bg-surface"
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setAlertaSeleccionada(null)}
                  className="text-xs px-3 py-1"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="text-xs px-4 py-1 bg-ok-solid hover:bg-ok-solid-hover"
                >
                  {isSubmitting ? 'Guardando...' : 'Confirmar Atención'}
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* Pie del Panel */}
        <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={onClose} className="text-xs px-4 py-2">
            Cerrar Panel
          </Button>
          {onIrAInventario && (
            <Button type="button" onClick={onIrAInventario} className="text-xs px-4 py-2">
              Ir a inventario
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
