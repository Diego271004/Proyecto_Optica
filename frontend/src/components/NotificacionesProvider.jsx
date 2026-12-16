import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

const NotificacionesContext = createContext(null);

export function NotificacionesProvider({ children }) {
  const [dialogo, setDialogo] = useState(null);
  const [aviso, setAviso] = useState(null);
  const resolverDialogo = useRef(null);

  const confirmar = useCallback((mensaje) => new Promise((resolve) => {
    if (resolverDialogo.current) resolverDialogo.current(false);
    resolverDialogo.current = resolve;
    setDialogo({ mensaje });
  }), []);

  const cerrarDialogo = useCallback((confirmado) => {
    setDialogo(null);
    resolverDialogo.current?.(confirmado);
    resolverDialogo.current = null;
  }, []);

  const notificar = useCallback((mensaje) => {
    setAviso({ mensaje, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!aviso) return undefined;
    const timer = setTimeout(() => setAviso(null), 4500);
    return () => clearTimeout(timer);
  }, [aviso]);

  useEffect(() => {
    if (!dialogo) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopImmediatePropagation();
        cerrarDialogo(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dialogo, cerrarDialogo]);

  return (
    <NotificacionesContext.Provider value={{ confirmar, notificar }}>
      {children}
      {dialogo && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-brand-fixed/55 p-4 backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) cerrarDialogo(false);
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-message"
            className="sigeo-ui w-full max-w-md overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
          >
            <div className="flex items-start gap-4 p-6">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-tint text-brand">
                <AlertCircle className="h-6 w-6" />
              </span>
              <div className="min-w-0 pt-0.5">
                <h2 id="confirm-title" className="text-lg font-bold text-ink">
                  Confirmar acción
                </h2>
                <p id="confirm-message" className="mt-1.5 text-sm leading-relaxed text-muted">
                  {dialogo.mensaje}
                </p>
              </div>
              <button
                type="button"
                onClick={() => cerrarDialogo(false)}
                className="ml-auto rounded-lg p-1.5 text-muted transition hover:bg-surface2 hover:text-ink"
                aria-label="Cerrar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex justify-end gap-3 border-t border-line bg-surface2/60 px-6 py-4">
              <button
                type="button"
                autoFocus
                onClick={() => cerrarDialogo(false)}
                className="rounded-lg border border-field bg-surface px-4 py-2 focus-visible:ring-2 focus-visible:ring-brand text-sm font-semibold text-ink transition hover:bg-surface2"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => cerrarDialogo(true)}
                className="rounded-lg bg-brand-solid px-4 py-2 text-sm font-semibold text-on-brand transition hover:bg-brand-solid-hover"
              >
                Confirmar
              </button>
            </div>
          </section>
        </div>
      )}
      {aviso && (
        <div
          key={aviso.id}
          role="status"
          aria-live="polite"
          data-hablar
          className="fixed right-4 top-4 z-[110] flex max-w-md items-start gap-3 rounded-xl border border-ok-line bg-surface px-4 py-3.5 text-ink shadow-xl animate-in fade-in slide-in-from-top-2"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-ok" />
          <p className="flex-1 text-sm font-medium leading-relaxed">{aviso.mensaje}</p>
          <button
            type="button"
            onClick={() => setAviso(null)}
            className="rounded-md p-1 text-muted transition hover:bg-surface2 hover:text-ink"
            aria-label="Cerrar aviso"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </NotificacionesContext.Provider>
  );
}

export function useNotificaciones() {
  const context = useContext(NotificacionesContext);
  if (!context) {
    throw new Error('useNotificaciones debe usarse dentro de NotificacionesProvider');
  }
  return context;
}
