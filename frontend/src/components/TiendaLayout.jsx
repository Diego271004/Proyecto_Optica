import { iniciales as obtenerIniciales } from '../utils/formato';
import PanelAccesibilidad from './PanelAccesibilidad';
import MarcaSistema from './MarcaSistema';
import { NOMBRES_ROL, esRutaPermitida, puedeSupervisar } from '../routes/roleRoutes';
import {
  Home,
  Users,
  ShoppingCart,
  Truck,
  FlaskConical,
  BarChart3,
  UserCog,
  Package,
  FileText,
  Info,
  LogOut,
  MapPin,
  Bell,
  ShieldAlert,
} from 'lucide-react';

// Menú de la tienda (administradora y vendedoras): cada opción indica a qué vista lleva, qué
// vistas la marcan como activa y su atajo de teclado (F1 a F6, en el orden del menú). `grupo`
// agrupa opciones bajo un subtítulo. Cada rol ve solo las opciones que puede usar.
// Los cobros posteriores se registran desde el historial o el detalle de cada venta.
const OPCIONES_MENU = [
  { vista: 'panel-sede', etiqueta: 'Inicio', icono: Home, activas: ['panel-sede'] },
  { vista: 'ventas', etiqueta: 'Ventas', icono: ShoppingCart, tecla: 'F1', activas: ['ventas', 'venta', 'cobrar'] },
  { vista: 'clientes', etiqueta: 'Clientes', icono: Users, tecla: 'F2', activas: ['clientes', 'ficha'] },
  { vista: 'pedidos', etiqueta: 'Pedidos', icono: FlaskConical, tecla: 'F3', activas: ['pedidos'], grupo: 'Laboratorio y entregas' },
  { vista: 'entregas', etiqueta: 'Entregas', icono: Truck, tecla: 'F4', activas: ['entregas'], grupo: 'Laboratorio y entregas' },
  { vista: 'productos', etiqueta: 'Productos e inventario', icono: Package, tecla: 'F5', activas: ['productos', 'inventario'], grupo: 'Gestión' },
  { vista: 'egresos', etiqueta: 'Egresos', icono: FileText, tecla: 'F6', activas: ['egresos'], grupo: 'Gestión' },
  { vista: 'reportes', etiqueta: 'Reportes', icono: BarChart3, activas: ['reportes'], grupo: 'Gestión' },
  { vista: 'usuarios-roles', etiqueta: 'Usuarios y roles', icono: UserCog, activas: ['usuarios-roles'], grupo: 'Gestión' },
  { vista: 'seguridad', etiqueta: 'Seguridad', icono: ShieldAlert, activas: ['seguridad'], grupo: 'Gestión' },
];

/**
 * Layout del sistema (administradora y vendedoras): barra superior, menú lateral y área de trabajo.
 * `overlays` son los elementos que se superponen a la pantalla (ayuda de atajos, alertas).
 */
export default function TiendaLayout({
  currentUser,
  currentView,
  onNavigate,
  onLogout,
  conteoAlertas,
  alertasSeguridad = 0,
  onOpenAlertas,
  onOpenAtajos,
  overlays,
  children,
}) {
  const nombreUsuario = currentUser.nombreCompleto || currentUser.usuario || '';
  const iniciales = obtenerIniciales(nombreUsuario);
  const rolUsuario = NOMBRES_ROL[currentUser.rol] || '';
  // Cada rol ve solo las opciones que puede usar (la vendedora no tiene Egresos, Reportes, Usuarios ni alertas)
  const opciones = OPCIONES_MENU.filter((opcion) => esRutaPermitida(currentUser.rol, opcion.vista));
  const veAlertas = puedeSupervisar(currentUser.rol);

  return (
    <div className="sigeo-ui sigeo-tienda min-h-screen bg-page flex flex-col font-sans text-ink">
      {/* Enlace para saltar el menú con el teclado o el lector de pantalla (aparece al pulsar Tab) */}
      <a href="#contenido" className="sigeo-saltar">Saltar al contenido</a>
      {/* 1. Barra superior fija (h-16 bg-brand-fixed text-white px-6) */}
      <header className="sigeo-cabecera">
        {/* Izquierda: Logotipo y Nombre del Sistema */}
        <MarcaSistema onInicio={() => onNavigate('panel-sede')} />

        {/* Derecha: Píldora de Sede, Usuario y Cerrar sesión */}
        <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-3">
          <div className="bg-white/10 border border-accent/50 px-3.5 py-1.5 rounded-full text-xs flex items-center gap-1.5 shadow-2xs">
            <MapPin className="w-3.5 h-3.5 text-accent-line" />
            <span className="hidden xl:inline text-blue-100">Sede asignada:</span>
            <span className="font-bold text-white">{currentUser.nombreSede || 'Sede Principal'}</span>
          </div>

          <PanelAccesibilidad />

          {/* Aviso de alertas de seguridad nuevas (RNF-21): solo la administradora; lleva a Seguridad */}
          {veAlertas && alertasSeguridad > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('seguridad')}
              className="flex items-center gap-1.5 rounded-full bg-danger-solid px-3 py-1.5 text-xs font-bold text-white shadow hover:opacity-90 cursor-pointer"
              aria-label={`${alertasSeguridad} ${alertasSeguridad === 1 ? 'alerta de seguridad nueva' : 'alertas de seguridad nuevas'}. Ver en Seguridad`}
            >
              <ShieldAlert className="w-4 h-4" />
              <span>{alertasSeguridad}</span>
              <span className="hidden md:inline">{alertasSeguridad === 1 ? 'alerta de seguridad' : 'alertas de seguridad'}</span>
            </button>
          )}

          {/* Campana de alertas de inventario (solo quien supervisa el stock) */}
          {veAlertas && (
          <button
            type="button"
            onClick={onOpenAlertas}
            className="relative p-1.5 text-blue-100 hover:bg-white/10 rounded-lg transition cursor-pointer"
            title="Alertas de Stock"
            aria-label="Alertas de stock"
          >
            <Bell className="w-4 h-4" />
            {conteoAlertas > 0 && (
              <span className="absolute -top-1 -right-1 bg-danger-solid text-white font-bold text-[0.625rem] w-4 h-4 rounded-full flex items-center justify-center animate-bounce shadow">
                {conteoAlertas}
              </span>
            )}
          </button>
          )}

          {/* Bloque de usuario */}
          <div className="hidden md:flex items-center gap-2.5 pl-2 border-l border-blue-400/30">
            <div className="w-9 h-9 rounded-full bg-accent-solid text-on-accent font-bold text-xs flex items-center justify-center shadow-xs">
              {iniciales}
            </div>
            <div className="hidden lg:block text-left">
              <p className="text-sm font-semibold leading-tight text-white">{nombreUsuario}</p>
              <p className="text-xs text-blue-200">{rolUsuario}</p>
            </div>
          </div>

          {/* Botón Cerrar sesión */}
          <button
            type="button"
            onClick={onLogout}
            aria-label="Salir"
            className="border border-white/40 hover:bg-white/10 text-white text-xs font-medium px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Salir</span>
          </button>
        </div>
      </header>

      {/* Contenedor con Layout: Menú lateral izquierdo y Área de trabajo */}
      <div className="flex flex-col lg:flex-row flex-1">
        {/* 2. Menú lateral izquierdo (w-64 bg-white border-r border-gray-200) */}
        <aside className="w-64 bg-surface border-r border-gray-200 min-h-[calc(100vh-4rem)] flex flex-col justify-between p-4 shrink-0">
          {/* Parte superior del menú */}
          <div>
            <p className="text-[0.6875rem] font-bold text-muted uppercase tracking-wider px-3 mb-2">
              MENÚ
            </p>
            <nav className="space-y-1">
              {opciones.map(({ vista, etiqueta, icono: Icono, tecla, activas, grupo }, indice) => (
                <div key={vista}>
                {grupo && grupo !== opciones[indice - 1]?.grupo && (
                  <p className="px-3 pb-1 pt-4 text-[0.6875rem] font-bold uppercase tracking-wider text-muted">{grupo}</p>
                )}
                <button
                  aria-current={activas.includes(currentView) ? 'page' : undefined}
                  type="button"
                  onClick={() => onNavigate(vista)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg flex items-center justify-between text-sm transition cursor-pointer ${
                    activas.includes(currentView)
                      ? 'bg-tint text-brand font-semibold'
                      : 'text-ink hover:bg-tint'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icono className="w-4 h-4" />
                    <span>{etiqueta}</span>
                  </div>
                  {tecla && (
                    <span className="text-[0.6875rem] bg-gray-100 border border-field text-muted px-1.5 py-0.5 rounded font-mono">
                      {tecla}
                    </span>
                  )}
                </button>
                </div>
              ))}
            </nav>
          </div>

          {/* Parte inferior del menú lateral */}
          <div className="sigeo-ayuda border-t border-gray-100 pt-3 px-3">
            <p className="text-[0.6875rem] font-bold text-muted uppercase mb-2">AYUDA</p>
            <button
              type="button"
              onClick={onOpenAtajos}
              className="flex items-center gap-2 text-xs text-muted hover:text-brand transition cursor-pointer"
            >
              <Info className="w-4 h-4" />
              <span>Atajos de teclado</span>
            </button>
          </div>
        </aside>

        {/* Área de Trabajo Principal */}
        <main id="contenido" tabIndex={-1} className="flex-1 overflow-x-hidden bg-page outline-none">{children}</main>
      </div>

      {overlays}
    </div>
  );
}
