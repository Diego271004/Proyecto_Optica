import { useState } from 'react';

export default function usePreferenciaLocal(clave, inicial = false) {
  const [valor, setValor] = useState(() => {
    try { const guardado = localStorage.getItem(clave); return guardado === null ? inicial : guardado === 'true'; }
    catch { return inicial; }
  });
  const actualizar = (siguiente) => {
    setValor(siguiente);
    try { localStorage.setItem(clave, String(siguiente)); } catch { /* Preferencia válida durante esta visita. */ }
  };
  return [valor, actualizar];
}
