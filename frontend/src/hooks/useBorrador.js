import { useCallback } from 'react';

/**
 * Borrador de un formulario largo que sobrevive a la navegación dentro de la sesión del
 * navegador (sessionStorage). Sirve para no perder lo ingresado si la persona cambia de
 * pantalla y vuelve. No guarda nada sensible: solo los datos del formulario.
 */
export function useBorrador(clave) {
  const nombre = `sigeo.borrador.${clave}`;

  const leer = useCallback(() => {
    try {
      const texto = sessionStorage.getItem(nombre);
      return texto ? JSON.parse(texto) : null;
    } catch {
      return null;
    }
  }, [nombre]);

  const guardar = useCallback((datos) => {
    try {
      sessionStorage.setItem(nombre, JSON.stringify(datos));
    } catch {
      // sin almacenamiento disponible: el borrador simplemente no se conserva
    }
  }, [nombre]);

  const descartar = useCallback(() => {
    try {
      sessionStorage.removeItem(nombre);
    } catch {
      // nada que descartar
    }
  }, [nombre]);

  return { leer, guardar, descartar };
}
