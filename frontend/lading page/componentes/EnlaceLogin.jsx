import { useContext } from 'react';
import { ContextoAcceso } from './contextoAcceso';
import Icono from './Icono';

/**
 * Enlace real al inicio de sesión existente (`#/login`). No crea otra pantalla
 * ni toca la autenticación: si el clic es normal, pide la navegación a la app;
 * con clic modificado conserva el comportamiento nativo del navegador.
 */
export default function EnlaceLogin({ claro = false, discreto = false, className = '', children }) {
  const { cargando, iniciar } = useContext(ContextoAcceso);
  return (
    <a
      href="#/login"
      className={`${discreto ? 'lp-enlace-paso' : `lp-boton ${claro ? 'lp-boton-claro' : ''}`} ${className}`}
      onClick={(e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        iniciar();
      }}
      aria-busy={cargando || undefined}
    >
      <span>{cargando ? 'Abriendo…' : children || 'Iniciar sesión'}</span>
      <Icono nombre="flecha" />
    </a>
  );
}
