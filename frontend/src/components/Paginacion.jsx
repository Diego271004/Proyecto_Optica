import { ChevronLeft, ChevronRight } from 'lucide-react';

const BOTON = 'inline-flex h-9 min-w-9 cursor-pointer items-center justify-center gap-1 rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-ink hover:bg-tint disabled:cursor-not-allowed disabled:opacity-40';

/**
 * Controles de página de una tabla (usa el resultado de usePaginacion). Dice siempre cuántos
 * registros hay y cuáles se ven (visibilidad del estado del sistema); no se muestra si todo cabe en una página.
 */
export default function Paginacion({ paginacion, nombre = 'registros' }) {
  const { pagina, totalPaginas, total, desde, hasta, irA } = paginacion;
  if (totalPaginas <= 1) return null;

  return (
    <nav aria-label={`Páginas de ${nombre}`} className="flex flex-col items-center justify-between gap-3 border-t border-line px-4 py-3 text-xs text-muted sm:flex-row">
      <p aria-live="polite">
        Mostrando <strong className="text-ink">{desde}–{hasta}</strong> de <strong className="text-ink">{total.toLocaleString('es-PE')}</strong> {nombre}
      </p>
      <div className="flex items-center gap-2">
        <button type="button" className={BOTON} onClick={() => irA(1)} disabled={pagina === 1} aria-label="Primera página">«</button>
        <button type="button" className={BOTON} onClick={() => irA(pagina - 1)} disabled={pagina === 1}>
          <ChevronLeft aria-hidden="true" className="h-3.5 w-3.5" /> Anterior
        </button>
        <span className="px-1 font-semibold text-ink">Página {pagina} de {totalPaginas}</span>
        <button type="button" className={BOTON} onClick={() => irA(pagina + 1)} disabled={pagina === totalPaginas}>
          Siguiente <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
        <button type="button" className={BOTON} onClick={() => irA(totalPaginas)} disabled={pagina === totalPaginas} aria-label="Última página">»</button>
      </div>
    </nav>
  );
}
