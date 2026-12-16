namespace SIGEO.Domain.Entities;

public class Venta
{
    public long IdVenta { get; set; }
    public long IdCliente { get; set; }
    public Guid? IdUsuario { get; set; }
    public short IdSede { get; set; }
    public string NumeroVenta { get; set; } = string.Empty; // Formato V-000000
    public DateTime FechaVenta { get; set; } = DateTime.UtcNow;
    public decimal Subtotal { get; set; }
    public decimal Descuento { get; set; }
    public decimal Total { get; set; }
    public decimal Saldo { get; set; }
    public string Estado { get; set; } = "PENDIENTE_PAGO"; // RD-10: "PENDIENTE_PAGO" | "PAGO_PARCIAL" | "PAGADA" | "ANULADO"
    public bool TieneLunas { get; set; }
    public string Origen { get; set; } = "SISTEMA"; // "SISTEMA" | "CONTINGENCIA" (RN-15)
    public DateTime? FechaOperacion { get; set; } // Fecha y hora anotadas en el cuaderno de contingencia

    // Quién registró la venta (solo lectura, se completa al listar; no se guarda en la tabla venta)
    public string? VendedoraNombre { get; set; }
    public string? VendedoraUsuario { get; set; }

    public List<DetalleVenta> Detalles { get; set; } = new();
    public List<Pago> Pagos { get; set; } = new();
}
