/**
 * Devuelve el manejador que cierra una ventana emergente al hacer clic en el fondo oscuro.
 * Solo reacciona si el clic fue sobre el fondo y no sobre el contenido de la ventana.
 * Con `bloqueado` (por ejemplo, mientras se guarda) no hace nada.
 */
export function cerrarAlPulsarFondo(alCerrar, bloqueado = false) {
  return (evento) => {
    if (!bloqueado && evento.target === evento.currentTarget) alCerrar();
  };
}
