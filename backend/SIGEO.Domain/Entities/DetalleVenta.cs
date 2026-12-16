namespace SIGEO.Domain.Entities;

public class DetalleVenta
{
    public long IdDetalleVenta { get; set; }
    public long IdVenta { get; set; }
    public long? IdProducto { get; set; }
    public string TipoItem { get; set; } = "PRODUCTO"; // "PRODUCTO" | "LUNAS_LABORATORIO"
    public string Descripcion { get; set; } = string.Empty;
    public int Cantidad { get; set; }
    public decimal PrecioUnitario { get; set; }
    public decimal Subtotal { get; set; }

    // Solo para lunas de laboratorio: tipo de luna y receta (medidas) que se usarán en el pedido.
    // Son opcionales para conservar las ventas registradas antes de este cambio.
    public string? TipoLuna { get; set; }
    public long? IdPrescripcion { get; set; }

    // Receta nueva que se guarda junto con la venta (misma transacción)
    public Prescripcion? Prescripcion { get; set; }
}
