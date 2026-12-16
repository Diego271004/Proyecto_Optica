import { Component } from 'react';

/**
 * Límite de carga de las vistas públicas. Si un fragmento (la landing o el login)
 * no se puede descargar, mantiene una salida clara: reintentar, ir al inicio o al login.
 * No sustituye la autenticación ni las rutas protegidas.
 */
export default class LimiteCarga extends Component {
  state = { fallo: false };

  static getDerivedStateFromError() {
    return { fallo: true };
  }

  render() {
    if (this.state.fallo) {
      return (
        <main className="min-h-screen bg-page text-ink flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-surface border border-line rounded-2xl p-6 shadow-sm">
            <h1 className="text-2xl font-bold mb-2">No se pudo cargar esta vista</h1>
            <p className="text-sm text-muted mb-5">
              Revisa tu conexión y pulsa Reintentar. También puedes entrar directamente al inicio de sesión.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="min-h-[44px] px-4 rounded-lg bg-brand-solid text-on-brand font-semibold"
              >
                Reintentar
              </button>
              <a
                href="#/login"
                className="min-h-[44px] px-4 rounded-lg border border-field flex items-center font-semibold text-brand"
              >
                Ir a Iniciar sesión
              </a>
            </div>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}
