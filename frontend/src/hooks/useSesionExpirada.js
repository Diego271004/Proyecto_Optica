import { useEffect } from 'react';

/** El servidor respondió 401 (sesión vencida o revocada): avisa para volver al inicio de sesión. */
export function useSesionExpirada(alExpirar) {
  useEffect(() => {
    window.addEventListener('sigeo:sesion-expirada', alExpirar);
    return () => window.removeEventListener('sigeo:sesion-expirada', alExpirar);
  }, [alExpirar]);
}
