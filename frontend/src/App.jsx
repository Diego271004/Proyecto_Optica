import { useState, useEffect, useCallback, lazy, Suspense } from 'react';

import TiendaLayout from './components/TiendaLayout';
import AsistenteVoz from './components/AsistenteVoz';
import ModalAtajos from './components/ModalAtajos';
import PanelAlertas from './components/PanelAlertas';
import VistaActual from './routes/VistaActual';
import { useNotificaciones } from './components/NotificacionesProvider';
import { useNavegacion } from './hooks/useNavegacion';
import { useAlertasStock } from './hooks/useAlertasStock';
import { useAlertasSeguridad } from './hooks/useAlertasSeguridad';
import { cerrarHubAlertas } from './services/alertaService';
import { useAtajosTeclado } from './hooks/useAtajosTeclado';
import { useSesionExpirada } from './hooks/useSesionExpirada';
import { logout, getSavedSession, saveSession, clearSavedSession } from './services/authService';
import { obtenerRutaPorDefecto, esRutaPermitida, puedeSupervisar } from './routes/roleRoutes';
import LimiteCarga from '../lading page/componentes/LimiteCarga';

// Las vistas públicas se descargan solo cuando se necesitan.
const cargarLogin = () => import('./pages/LoginPage');
const LoginPage = lazy(cargarLogin);
const LandingPage = lazy(() => import('../lading page/LandingPage.jsx'));
// La nueva venta es una ventana emergente que se abre sobre la pantalla actual
const NuevaVentaModal = lazy(() => import('./components/NuevaVentaModal'));

function CargandoPublico({ texto }) {
  return (
    <div className="min-h-screen bg-page text-ink flex items-center justify-center p-6">
      <p role="status" aria-live="polite" className="text-sm text-muted">
        {texto}
      </p>
    </div>
  );
}

// Atajos que muestra la ventana de ayuda (cada rol ve los de las vistas que puede usar)
const ATAJOS_TIENDA = [
  ['Ventas', 'F1', 'ventas'],
  ['Clientes', 'F2', 'clientes'],
  ['Pedidos', 'F3', 'pedidos'],
  ['Entregas', 'F4', 'entregas'],
  ['Productos e inventario', 'F5', 'productos'],
  ['Egresos', 'F6', 'egresos'],
];

/**
 * Raíz de la aplicación: decide entre el inicio de sesión y el layout del rol, y reparte
 * la navegación. La sesión, las alertas, los atajos y la navegación viven en hooks aparte;
 * cada pantalla se muestra desde routes/VistaActual.
 */
function App() {
  const { confirmar, notificar } = useNotificaciones();
  const [currentUser, setCurrentUser] = useState(() => getSavedSession());
  const { currentView, navegar } = useNavegacion(currentUser);

  // Datos que las pantallas se pasan entre sí
  const [selectedCliente, setSelectedCliente] = useState(null);
  const [selectedVenta, setSelectedVenta] = useState(null);
  // Desde dónde se llegó al cobro, para volver al mismo lugar al terminar o cancelar
  const [volverA, setVolverA] = useState('venta');
  // Ventas abre con el filtro «Con saldo pendiente» solo cuando se llega desde «Saldos pendientes» del Inicio
  const [ventasConSaldo, setVentasConSaldo] = useState(false);

  const [panelAlertasAbierto, setPanelAlertasAbierto] = useState(false);
  const [mostrarModalAtajos, setMostrarModalAtajos] = useState(false);
  // Venta emergente: null cerrada; { cliente } abierta (cliente opcional, p. ej. desde su ficha)
  const [ventaEmergente, setVentaEmergente] = useState(null);
  // Al cambiar, la pantalla actual se vuelve a cargar (p. ej. la lista de ventas tras vender)
  const [recargaVista, setRecargaVista] = useState(0);
  // Texto que Clientes busca al abrirse (lo usa el comando por voz «buscar cliente…»)
  const [busquedaClientes, setBusquedaClientes] = useState('');

  const { conteoAlertas, actualizarConteoAlertas } = useAlertasStock(currentUser);
  const avisarAlertaSeguridad = useCallback(
    (alerta) => notificar(`Alerta de seguridad: ${alerta.descripcion}`),
    [notificar]
  );
  const { alertasNuevas, actualizarAlertasSeguridad } = useAlertasSeguridad(currentUser, avisarAlertaSeguridad);

  const alExpirarLaSesion = useCallback(() => {
    cerrarHubAlertas();
    setCurrentUser(null);
    navegar('login', { reemplazar: true });
  }, [navegar]);
  useSesionExpirada(alExpirarLaSesion);

  useAtajosTeclado({ currentUser, pausado: mostrarModalAtajos || Boolean(ventaEmergente), onNavegar: navegar });

  // La ficha, la venta y el cobro necesitan un dato elegido: sin él (p. ej. al recargar la
  // página) se vuelve a la lista de donde se llega a ellos
  useEffect(() => {
    if (!currentUser) return;
    if (currentView === 'ficha' && !selectedCliente) navegar('clientes', { reemplazar: true });
    if ((currentView === 'venta' || currentView === 'cobrar') && !selectedVenta) {
      navegar('ventas', { reemplazar: true });
    }
  }, [currentUser, currentView, selectedCliente, selectedVenta, navegar]);

  const handleLoginSuccess = (userSession) => {
    saveSession(userSession);
    setCurrentUser(userSession);
    navegar(obtenerRutaPorDefecto(userSession.rol), { reemplazar: true });
    // CUS-01: el sistema confirma el ingreso y el perfil con el que entró
    const rol = userSession.rol === 'ADMINISTRADORA_GENERAL' ? 'Administradora General' : 'Vendedora';
    notificar(`Ingreso confirmado. Bienvenida, ${userSession.nombreCompleto || userSession.usuario} (${rol}).`);
  };

  const handleLogout = async () => {
    if (!(await confirmar('¿Está seguro de que desea cerrar sesión?'))) return;

    await logout(); // revoca el token en el servidor mientras aún existe en el cliente
    await cerrarHubAlertas(); // la siguiente sesión empieza sin suscripciones a alertas
    clearSavedSession();
    setCurrentUser(null);
    navegar('login', { reemplazar: true });
  };

  // El filtro de saldo de Ventas solo dura mientras se está en Ventas
  useEffect(() => {
    if (currentView !== 'ventas') setVentasConSaldo(false);
  }, [currentView]);

  // La búsqueda pedida por voz solo vale para esa apertura de Clientes
  useEffect(() => {
    if (currentView !== 'clientes') setBusquedaClientes('');
  }, [currentView]);

  // Navegación entre pantallas que comparten datos
  const acciones = {
    navegar,
    verSaldosPendientes: () => {
      setVentasConSaldo(true);
      navegar('ventas');
    },
    actualizarConteoAlertas,
    actualizarAlertasSeguridad,
    abrirFicha: (cliente) => {
      setSelectedCliente(cliente);
      navegar('ficha');
    },
    // Abre la venta emergente; si se llama desde un cliente (ficha, lista o venta) lo trae cargado
    nuevaVenta: (cliente) => setVentaEmergente({ cliente: cliente?.idCliente ? cliente : null }),
    buscarCliente: (criterio) => {
      setBusquedaClientes(criterio);
      setRecargaVista((n) => n + 1); // vuelve a montar Clientes aunque ya esté abierta
      navegar('clientes');
    },
    abrirVenta: (venta) => {
      setSelectedVenta(venta);
      navegar('venta');
    },
    irACobrar: (venta, desde = 'venta') => {
      setSelectedVenta(venta);
      setVolverA(desde);
      navegar('cobrar');
    },
    // Al cobrar o cancelar se vuelve a donde se estaba; el pedido conserva su venta
    volverDeCobro: () => {
      navegar(volverA);
    },
    // La venta emergente terminó (pagada o con el cobro para después): la venta queda cerrada,
    // la ventana se cierra y se sigue en la misma pantalla. Las lunas pasan solas a Pedidos.
    ventaFinalizada: (venta, pagada) => {
      setVentaEmergente(null);
      setRecargaVista((n) => n + 1);
      actualizarConteoAlertas();
      const numero = venta?.numeroVenta ? `Venta ${venta.numeroVenta}` : 'Venta';
      const estado = pagada ? 'finalizada' : 'guardada con saldo pendiente';
      const lunas = venta?.tieneLunas ? ' Las lunas ya figuran en Pedidos para enviarlas al laboratorio.' : '';
      notificar(`${numero} ${estado}.${lunas}`);
    },
  };

  // La raíz `#/` es la landing pública: es lo primero que ve una persona sin sesión.
  if (!currentUser && currentView === 'inicio') {
    return (
      <LimiteCarga>
        <Suspense fallback={<CargandoPublico texto="Cargando Ópticas Roma…" />}>
          <LandingPage onIniciarSesion={() => navegar('login')} cargarLogin={cargarLogin} />
        </Suspense>
      </LimiteCarga>
    );
  }

  if (!currentUser || currentView === 'login') {
    return (
      <LimiteCarga>
        <Suspense fallback={<CargandoPublico texto="Cargando el inicio de sesión…" />}>
          <LoginPage onLoginSuccess={handleLoginSuccess} />
        </Suspense>
      </LimiteCarga>
    );
  }

  const atajosDelRol = ATAJOS_TIENDA
    .filter(([, , vista]) => esRutaPermitida(currentUser.rol, vista))
    .map(([nombre, tecla]) => [nombre, tecla]);

  const vista = (
    <VistaActual
      key={recargaVista}
      vista={currentView}
      usuario={currentUser}
      seleccion={{ selectedCliente, selectedVenta, volverA, ventasConSaldo, busquedaClientes, alertasSeguridad: alertasNuevas }}
      acciones={acciones}
    />
  );

  // Ayuda de atajos y drawer lateral de alertas de stock
  const overlays = (
    <>
      {ventaEmergente && (
        <Suspense fallback={null}>
          <NuevaVentaModal
            usuario={currentUser}
            clienteInicial={ventaEmergente.cliente}
            onCerrar={() => setVentaEmergente(null)}
            onFinalizar={acciones.ventaFinalizada}
          />
        </Suspense>
      )}
      <AsistenteVoz
        rol={currentUser.rol}
        onNavegar={navegar}
        onNuevaVenta={() => acciones.nuevaVenta()}
        onBuscarCliente={acciones.buscarCliente}
      />
      {mostrarModalAtajos && (
        <ModalAtajos
          atajos={atajosDelRol}
          onCerrar={() => setMostrarModalAtajos(false)}
        />
      )}
      {puedeSupervisar(currentUser.rol) && (
      <PanelAlertas
        isOpen={panelAlertasAbierto}
        onClose={() => {
          setPanelAlertasAbierto(false);
          actualizarConteoAlertas();
        }}
        onIrAInventario={() => {
          setPanelAlertasAbierto(false);
          navegar('inventario');
        }}
      />
      )}
    </>
  );

  return (
    <TiendaLayout
      currentUser={currentUser}
      currentView={currentView}
      onNavigate={navegar}
      onLogout={handleLogout}
      conteoAlertas={conteoAlertas}
      alertasSeguridad={alertasNuevas}
      onOpenAlertas={() => setPanelAlertasAbierto(true)}
      onOpenAtajos={() => setMostrarModalAtajos(true)}
      overlays={overlays}
    >
      {vista}
    </TiendaLayout>
  );
}

export default App;
