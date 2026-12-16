import { useCallback, useEffect, useState } from 'react';
import { escucharAlertasSeguridad, listarAlertasSeguridad } from '../services/seguridadService';
import { puedeSupervisar } from '../routes/roleRoutes';

const INTERVALO_CONSULTA_MS = 60000;

/**
 * Alertas de seguridad NUEVAS de la Administradora (RNF-21). Llegan por SignalR al instante y,
 * además, se consultan cada 60 s: así el aviso aparece en 5 minutos o menos aunque la API tenga
 * dos instancias y SignalR no llegue. `onNueva` recibe cada alerta que avisa SignalR.
 */
export function useAlertasSeguridad(currentUser, onNueva) {
  const [alertasNuevas, setAlertasNuevas] = useState(0);
  const habilitado = Boolean(currentUser && puedeSupervisar(currentUser.rol));

  const actualizarAlertasSeguridad = useCallback(async () => {
    try {
      setAlertasNuevas((await listarAlertasSeguridad('NUEVA')).length);
    } catch {
      // Sin conexión: se reintenta en la siguiente consulta
    }
  }, []);

  useEffect(() => {
    if (!habilitado) {
      setAlertasNuevas(0);
      return undefined;
    }

    actualizarAlertasSeguridad();
    const dejarDeEscuchar = escucharAlertasSeguridad((alerta) => {
      actualizarAlertasSeguridad();
      onNueva?.(alerta);
    });
    const intervalo = setInterval(actualizarAlertasSeguridad, INTERVALO_CONSULTA_MS);
    return () => {
      clearInterval(intervalo);
      dejarDeEscuchar();
    };
  }, [habilitado, actualizarAlertasSeguridad, onNueva]);

  return { alertasNuevas, actualizarAlertasSeguridad };
}
