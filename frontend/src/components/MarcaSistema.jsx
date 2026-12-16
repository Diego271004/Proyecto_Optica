import LogoOpticasRoma from './LogoOpticasRoma';

export default function MarcaSistema({ onInicio }) {
  return (
    <button type="button" onClick={onInicio} className="sigeo-marca" aria-label="Ópticas Roma · Ir al panel de inicio">
      <LogoOpticasRoma />
      <span className="sigeo-marca-texto"><strong>SIGEO</strong><small>Gestión comercial</small></span>
    </button>
  );
}
