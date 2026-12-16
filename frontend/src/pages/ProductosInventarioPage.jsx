import ProductosPage from './ProductosPage';

/**
 * «Productos e inventario»: el catálogo con las existencias de la sede. La administradora lo
 * gestiona (crear, editar, eliminar, agregar stock); la vendedora lo consulta.
 */
export default function ProductosInventarioPage({ usuario, supervisa = false }) {
  return <ProductosPage usuario={usuario} supervisa={supervisa} />;
}
