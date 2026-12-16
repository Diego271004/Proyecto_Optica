import { useEffect, useState } from 'react';

/** Estado de conexión del navegador. No consulta la API ni bloquea la landing. */
export default function useConexionNavegador() {
  const [estado, setEstado] = useState(() =>
    typeof navigator === 'undefined' || navigator.onLine ? 'en-linea' : 'sin-conexion'
  );

  useEffect(() => {
    let temporizador = 0;
    const alRecuperar = () => {
      setEstado('recuperada');
      window.clearTimeout(temporizador);
      temporizador = window.setTimeout(() => setEstado('en-linea'), 6000);
    };
    const alPerder = () => {
      window.clearTimeout(temporizador);
      setEstado('sin-conexion');
    };
    window.addEventListener('online', alRecuperar);
    window.addEventListener('offline', alPerder);
    return () => {
      window.clearTimeout(temporizador);
      window.removeEventListener('online', alRecuperar);
      window.removeEventListener('offline', alPerder);
    };
  }, []);

  const reintentar = () => {
    setEstado(typeof navigator !== 'undefined' && navigator.onLine ? 'en-linea' : 'sin-conexion');
  };

  return { estado, reintentar };
}
