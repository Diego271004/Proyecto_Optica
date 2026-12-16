import { useEffect } from 'react';
import { esRolTienda, esRutaPermitida } from '../routes/roleRoutes';

// Atajos globales de la tienda, en el mismo orden del menú: F1 Ventas, F2 Clientes, F3 Pedidos,
// F4 Entregas, F5 Productos e inventario y F6 Egresos (solo la administradora).
export const ATAJOS_TIENDA = {
  F1: 'ventas',
  F2: 'clientes',
  F3: 'pedidos',
  F4: 'entregas',
  F5: 'productos',
  F6: 'egresos',
};

/**
 * Navega con las teclas F1 a F6 cuando la usuaria no está escribiendo en un campo.
 * En la landing pública (sin sesión) admite, de forma opcional y aditiva:
 *   L → iniciar sesión, ? → ayuda de atajos.
 * Las pantallas autenticadas conservan exactamente su comportamiento anterior.
 */
export function useAtajosTeclado({
  currentUser,
  pausado,
  onNavegar,
  onIniciarSesion,
  onMostrarAyuda,
  atajosPublicosActivos = true,
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (pausado) return;

      const elemento = e.target;
      if (
        elemento instanceof HTMLElement &&
        (elemento.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(elemento.tagName))
      ) return;

      if (!currentUser) {
        if (!atajosPublicosActivos || e.altKey || e.ctrlKey || e.metaKey || e.repeat || e.isComposing) return;
        if (e.key.toLowerCase() === 'l' && onIniciarSesion) {
          e.preventDefault();
          onIniciarSesion();
        } else if (e.key === '?' && onMostrarAyuda) {
          e.preventDefault();
          onMostrarAyuda();
        }
        return;
      }

      if (!esRolTienda(currentUser.rol)) return;

      const vista = ATAJOS_TIENDA[e.key];
      if (!vista || !esRutaPermitida(currentUser.rol, vista)) return;
      e.preventDefault();
      onNavegar(vista);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    currentUser,
    pausado,
    onNavegar,
    onIniciarSesion,
    onMostrarAyuda,
    atajosPublicosActivos,
  ]);
}
