/**
 * Barra de pestañas de una sección (por ejemplo, «Productos e inventario»). Cada pestaña es una
 * vista con su propia dirección, de modo que atrás, adelante y los atajos siguen funcionando.
 */
export default function PestanasSeccion({ etiqueta, pestanas, activa, onCambiar }) {
  return (
    <div role="tablist" aria-label={etiqueta} className="mx-auto flex max-w-7xl gap-6 overflow-x-auto border-b border-line px-4 pt-4 text-sm">
      {pestanas.map((pestana) => {
        const seleccionada = pestana.id === activa;
        return (
          <button
            key={pestana.id}
            type="button"
            role="tab"
            aria-selected={seleccionada}
            onClick={() => onCambiar(pestana.id)}
            className={`cursor-pointer pb-2.5 transition ${
              seleccionada
                ? 'border-b-2 border-brand font-bold text-brand'
                : 'font-medium text-muted hover:text-ink'
            }`}
          >
            {pestana.etiqueta}
            {pestana.tecla && <kbd className="ml-2 hidden rounded sm:inline border border-line px-1 text-[0.625rem] text-subtle">{pestana.tecla}</kbd>}
          </button>
        );
      })}
    </div>
  );
}
