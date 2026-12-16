import { lazy, Suspense } from 'react';
import { esRutaPermitida, puedeSupervisar } from './roleRoutes';

// Las pantallas se cargan solo cuando se visitan (carga diferida), en lugar de descargar todo junto.
const ClientesPage = lazy(() => import('../pages/ClientesPage'));
const VentasPage = lazy(() => import('../pages/VentasPage'));
const ClienteFichaPage = lazy(() => import('../pages/ClienteFichaPage'));
const RegistrarCobroPage = lazy(() => import('../pages/RegistrarCobroPage'));
const ProductosInventarioPage = lazy(() => import('../pages/ProductosInventarioPage'));
const VentaDetallePage = lazy(() => import('../pages/VentaDetallePage'));
const PedidosEntregasPage = lazy(() => import('../pages/PedidosEntregasPage'));
const PanelSedePage = lazy(() => import('../pages/PanelSedePage'));
const ReportesPage = lazy(() => import('../pages/ReportesPage'));
const EgresosPage = lazy(() => import('../pages/EgresosPage'));
const UsuariosRolesPage = lazy(() => import('../pages/UsuariosRolesPage'));
const SeguridadPage = lazy(() => import('../pages/SeguridadPage'));

function Cargando() {
  return <div className="p-6 text-sm text-muted">Cargando…</div>;
}

/**
 * Pantalla que corresponde a la vista actual. Solo se muestran las vistas que el rol puede
 * usar (esRutaPermitida); `acciones` reúne la navegación entre pantallas que define App.
 */
export default function VistaActual({ vista, usuario, seleccion, acciones }) {
  if (!esRutaPermitida(usuario.rol, vista)) return null;

  // La administradora supervisa; la vendedora consulta catálogo y stock, pero no edita ni anula
  // ventas ni cambia el stock
  const supervisa = puedeSupervisar(usuario.rol);
  const { selectedCliente, selectedVenta, volverA, ventasConSaldo, busquedaClientes } = seleccion;
  const {
    navegar,
    abrirFicha,
    abrirVenta,
    nuevaVenta,
    irACobrar,
    volverDeCobro,
  } = acciones;

  let pantalla = null;

  switch (vista) {
    case 'panel-sede':
      pantalla = (
        <PanelSedePage
          usuario={usuario}
          esAdministradora={supervisa}
          onNuevaVenta={nuevaVenta}
          onBuscarCliente={() => navegar('clientes')}
          onIrAPedidos={() => navegar('pedidos')}
          onIrAEntregas={() => navegar('entregas')}
          onIrAProductos={() => navegar('productos')}
          onVerSaldosPendientes={acciones.verSaldosPendientes}
          onIrAInventario={() => navegar('inventario')}
          onVerVenta={abrirVenta}
          alertasSeguridad={supervisa ? seleccion.alertasSeguridad : 0}
          onIrASeguridad={() => navegar('seguridad')}
        />
      );
      break;

    case 'reportes':
      pantalla = (
        <ReportesPage onVolver={() => navegar('panel-sede')} />
      );
      break;

    case 'productos':
    case 'inventario': // los avisos de stock bajo llevan aquí: el stock está en la misma tabla
      pantalla = (
        <ProductosInventarioPage
          usuario={usuario}
          supervisa={supervisa}
        />
      );
      break;

    case 'clientes':
      pantalla = <ClientesPage onAbrirFicha={abrirFicha} busquedaInicial={busquedaClientes} />;
      break;

    case 'ventas':
      pantalla = (
        <VentasPage
          usuario={usuario}
          puedeCorregir={supervisa}
          soloConSaldoInicial={ventasConSaldo}
          onNuevaVenta={nuevaVenta}
          onVerVenta={abrirVenta}
        />
      );
      break;

    case 'venta':
      pantalla = selectedVenta && (
        <VentaDetallePage
          venta={selectedVenta}
          onVolver={() => navegar('ventas')}
          onCobrar={(venta) => irACobrar(venta, 'venta')}
          // Según el estado del pedido, se sigue en Pedidos (en laboratorio) o en Entregas (listo o entregado)
          onSeguirEntrega={(estado) => navegar(['LISTO', 'ENTREGADO'].includes(estado) ? 'entregas' : 'pedidos')}
          onVerFicha={abrirFicha}
          onNuevaVenta={nuevaVenta}
        />
      );
      break;

    case 'ficha':
      pantalla = selectedCliente && (
        <ClienteFichaPage
          cliente={selectedCliente}
          onVolver={() => navegar('clientes')}
          onVerVenta={abrirVenta}
        />
      );
      break;

    case 'egresos':
      pantalla = <EgresosPage usuario={usuario} />;
      break;

    case 'cobrar':
      pantalla = selectedVenta && (
        <RegistrarCobroPage
          venta={selectedVenta}
          vistaAnterior={volverA}
          onVolver={volverDeCobro}
          onPagoCompletado={volverDeCobro}
        />
      );
      break;

    case 'pedidos':
    case 'entregas':
      pantalla = (
        <PedidosEntregasPage
          modulo={vista}
          onVerVenta={abrirVenta}
        />
      );
      break;

    case 'usuarios-roles':
      pantalla = <UsuariosRolesPage usuarioActual={usuario} />;
      break;

    case 'seguridad':
      pantalla = <SeguridadPage onAlertasCambiadas={acciones.actualizarAlertasSeguridad} />;
      break;

    default:
      pantalla = null;
  }

  return <Suspense fallback={<Cargando />}>{pantalla}</Suspense>;
}
