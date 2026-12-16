import logo from '../assets/logo-roma-transparente.png';
import './LogoOpticasRoma.css';

export default function LogoOpticasRoma({ className = '' }) {
  return (
    <svg className={`roma-logo-marca ${className}`} viewBox="76 246 1106 792" width="1106" height="792"
      role="img" aria-label="Ópticas Roma" focusable="false">
      {/* Encuadra la marca sin modificar el PNG ni sus colores. */}
      <image href={logo} width="1254" height="1254" />
    </svg>
  );
}
