namespace SIGEO.Domain.Entities;

public class AlertaStock
{
    public long IdAlerta { get; set; }
    public long IdInventario { get; set; }
    public int StockActual { get; set; }
    public int StockMinimo { get; set; }
    public string Estado { get; set; } = "ACTIVA"; // ACTIVA | ATENDIDA
    public DateTime FechaGeneracion { get; set; } = DateTime.UtcNow;
    public DateTime? FechaAtencion { get; set; }
    public string? Observaciones { get; set; }

    public Inventario? Inventario { get; set; }
}
