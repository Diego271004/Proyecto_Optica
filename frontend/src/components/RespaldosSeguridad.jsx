import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, DatabaseBackup, RefreshCw } from 'lucide-react';
import { listarRespaldos } from '../services/seguridadService';
import { formatearFechaHora } from '../utils/formato';

const NOMBRE_TIPO = { DIARIO: 'Respaldo diario', SIMULACRO: 'Simulacro de restauración', RESTAURACION: 'Restauración' };
const HORAS_RESPALDO = 26;

const formatearTamano = (bytes) => {
  if (bytes == null) return '—';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

/**
 * Tarjeta resumen del último registro de un tipo. Sin registros no es un error (por ejemplo, en una
 * instalación nueva o si nunca hizo falta restaurar): se muestra en gris con lo que va a pasar.
 */
function Resumen({ titulo, registro, vencido, sinRegistros }) {
  const estado = !registro ? 'vacio' : registro.resultado === 'EXITO' && !vencido ? 'bien' : 'mal';
  const Icono = { bien: CheckCircle2, mal: AlertTriangle, vacio: Clock }[estado];
  let texto = sinRegistros;
  if (registro) {
    texto = `${registro.resultado === 'EXITO' ? 'Correcto' : 'Falló'} el ${formatearFechaHora(registro.fecha)}`;
    if (vencido) texto += `. No hay un respaldo correcto en las últimas ${HORAS_RESPALDO} horas.`;
  }
  const estilo = {
    bien: ['border-gray-200 bg-surface', 'text-ok', 'text-muted'],
    mal: ['border-danger-line bg-danger-bg', 'text-danger', 'text-danger'],
    vacio: ['border-gray-200 bg-surface', 'text-muted', 'text-muted'],
  }[estado];
  return (
    <div className={`flex items-start gap-3 rounded-xl border p-4 ${estilo[0]}`}>
      <Icono aria-hidden="true" className={`mt-0.5 h-6 w-6 shrink-0 ${estilo[1]}`} />
      <div>
        <p className="text-sm font-bold text-ink">{titulo}</p>
        <p className={`text-sm ${estilo[2]}`}>{texto}</p>
      </div>
    </div>
  );
}

/**
 * Pestaña Respaldos (HU-19): el respaldo es diario y automático, y cada trimestre se hace un
 * simulacro de restauración. Aquí la Administradora General comprueba que se están haciendo.
 */
export default function RespaldosSeguridad() {
  const [registros, setRegistros] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      setRegistros(await listarRespaldos(30));
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const ultimoDiario = registros.find((r) => r.tipo === 'DIARIO');
  const ultimoSimulacro = registros.find((r) => r.tipo === 'SIMULACRO');
  const diarioCorrecto = registros.find((r) => r.tipo === 'DIARIO' && r.resultado === 'EXITO');
  const vencido = !cargando && !error
    && (!diarioCorrecto || Date.now() - new Date(diarioCorrecto.fecha).getTime() > HORAS_RESPALDO * 3600_000);

  return (
    <section aria-labelledby="titulo-respaldos">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="titulo-respaldos" className="text-lg font-bold">Respaldos</h2>
          <p className="text-sm text-muted">
            Cada noche se guarda una copia cifrada de la base de datos. Cada trimestre se comprueba que se puede restaurar.
          </p>
        </div>
        <button
          type="button"
          onClick={cargar}
          disabled={cargando}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-field bg-surface px-4 text-sm font-semibold text-ink hover:bg-page disabled:opacity-60"
        >
          <RefreshCw aria-hidden="true" className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} /> Actualizar
        </button>
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-lg border border-danger-line bg-danger-bg px-4 py-3 text-sm text-danger">{error}</p>
      )}

      {!cargando && !error && (
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <Resumen titulo="Último respaldo diario" registro={ultimoDiario} vencido={vencido}
            sinRegistros="Aún no hay respaldos: el primero se registra la primera noche que el sistema funcione publicado." />
          <Resumen titulo="Último simulacro de restauración" registro={ultimoSimulacro}
            sinRegistros="Aún no hay simulacros: se hace uno cada trimestre." />
          <Resumen titulo="Última restauración" registro={registros.find((r) => r.tipo === 'RESTAURACION')}
            sinRegistros="Ninguna: solo se restaura ante un fallo grave." />
        </div>
      )}

      {/* CUS-14 pasos 4 y 5: la restauración la ejecuta el equipo de soporte técnico, no se hace desde esta pantalla */}
      <p className="mb-4 rounded-lg border border-tint-line bg-tint px-4 py-3 text-sm text-ink">
        <strong>Restaurar ante un fallo grave:</strong> el equipo de soporte técnico abre GitHub › Actions › «Restaurar respaldo»,
        elige «ultimo» o el número de ejecución del respaldo (el nombre del archivo figura abajo) y escribe RESTAURAR.
        Si el respaldo elegido está dañado se usa el anterior; el resultado queda registrado en esta lista.
      </p>

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-surface shadow-sm">
        <table className="min-w-full text-left text-sm">
          <caption className="sr-only">Últimos respaldos, simulacros y restauraciones, más recientes primero</caption>
          <thead className="bg-page text-xs uppercase text-muted">
            <tr>
              <th scope="col" className="px-4 py-3">Fecha y hora</th>
              <th scope="col" className="px-4 py-3">Tipo</th>
              <th scope="col" className="px-4 py-3">Resultado</th>
              <th scope="col" className="px-4 py-3">Tamaño</th>
              <th scope="col" className="px-4 py-3">Detalle</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {cargando ? (
              <tr><td colSpan="5" className="px-4 py-8 text-center text-muted">Cargando respaldos…</td></tr>
            ) : registros.length === 0 ? (
              <tr>
                <td colSpan="5" className="px-4 py-8 text-center text-muted">
                  <DatabaseBackup aria-hidden="true" className="mx-auto mb-2 h-6 w-6" />
                  Todavía no hay respaldos registrados.
                </td>
              </tr>
            ) : registros.map((r) => (
              <tr key={r.idRegistro}>
                <td className="whitespace-nowrap px-4 py-3">{formatearFechaHora(r.fecha)}</td>
                <td className="whitespace-nowrap px-4 py-3 font-semibold">{NOMBRE_TIPO[r.tipo] || r.tipo}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${r.resultado === 'EXITO' ? 'bg-ok-bg text-ok' : 'bg-danger-bg text-danger'}`}>
                    {r.resultado === 'EXITO' ? 'Correcto' : 'Falló'}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-muted">{formatearTamano(r.tamanoBytes)}</td>
                <td className="px-4 py-3 text-muted">
                  {r.detalle}
                  {r.archivo && <span className="mt-0.5 block font-mono text-xs text-ink">{r.archivo}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
