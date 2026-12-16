namespace SIGEO.Application.DTOs;

public class VentaResponseDto
{
    public long IdVenta { get; set; }
    public long IdCliente { get; set; }
    public string NumeroVenta { get; set; } = string.Empty;
    public DateTime FechaVenta { get; set; }
    public short IdSede { get; set; }
    public decimal Total { get; set; }
    public decimal Saldo { get; set; }
    public string Estado { get; set; } = string.Empty;
    /// <summary>Lo que se compró en la venta (se llena en el historial del cliente).</summary>
    public List<DetalleCompraDto> Detalles { get; set; } = new();
}

public class DetalleCompraDto
{
    public string TipoItem { get; set; } = string.Empty;
    public string Descripcion { get; set; } = string.Empty;
    public int Cantidad { get; set; }
    public decimal PrecioUnitario { get; set; }
    public decimal Subtotal { get; set; }
}
