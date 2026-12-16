import AjustesVisuales from '../../src/components/AjustesVisuales';
import Icono from './Icono';

export default function AjustesLanding({ atajos, onAtajos, onAyuda }) {
  return (
    <details className="lp-ajustes">
      <summary className="lp-control">
        <Icono nombre="ajustes" />
        <span>Ajustes</span>
      </summary>
      <div className="lp-ajustes-panel">
        <p className="lp-ajustes-titulo">A tu manera</p>
        <AjustesVisuales variante="landing" />
        <button
          type="button"
          className="lp-ajustes-fila"
          role="switch"
          aria-checked={atajos}
          onClick={() => onAtajos(!atajos)}
        >
          <span className="lp-ajustes-fila-texto">Atajos de una tecla</span>
          <span className="lp-ajustes-valor">{atajos ? 'Activados' : 'Desactivados'}</span>
        </button>
        <button type="button" className="lp-ajustes-fila" onClick={onAyuda}>
          <span className="lp-ajustes-fila-texto">
            <Icono nombre="teclado" /> Ver atajos de teclado
          </span>
        </button>
      </div>
    </details>
  );
}
