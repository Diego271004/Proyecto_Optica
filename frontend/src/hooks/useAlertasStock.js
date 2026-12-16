import { useState, useEffect, useCallback } from 'react';
import { obtenerConteoAlertas, iniciarSignalRAlertas } from '../services/alertaService';
import { puedeSupervisar } from '../routes/roleRoutes';

/**
 * Cantidad de alertas de stock activas. Se actualiza al iniciar sesión, por SignalR
 * (tiempo real) y cada 30 segundos. Solo consulta con una sesión iniciada y para los roles que
 * supervisan el stock (la administradora): la API rechaza a las vendedoras.
 */
export function useAlertasStock(currentUser) {
  const [conteoAlertas, setConteoAlertas] = useState(0);

  const actualizarConteoAlertas = useCallback(async () => {
    try {
      setConteoAlertas(await obtenerConteoAlertas());
    } catch {
      // Ignorar errores menores de conexión
    }
  }, []);

  useEffect(() => {
    if (!currentUser || !puedeSupervisar(currentUser.rol)) return undefined;

    actualizarConteoAlertas();

    const dejarDeEscuchar = iniciarSignalRAlertas(actualizarConteoAlertas);
    const intervalo = setInterval(actualizarConteoAlertas, 30000);
    return () => {
      dejarDeEscuchar();
      clearInterval(intervalo);
    };
  }, [currentUser, actualizarConteoAlertas]);

  return { conteoAlertas, actualizarConteoAlertas };
}
