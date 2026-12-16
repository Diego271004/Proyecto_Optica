namespace SIGEO.Application.DTOs;

public class AlertaStockResponseDto
{
    public long IdAlerta { get; set; }
    public long IdInventario { get; set; }
    public long IdProducto { get; set; }
    public string CodigoProducto { get; set; } = string.Empty;
    public string NombreProducto { get; set; } = string.Empty;
    public string Categoria { get; set; } = string.Empty;
    public short IdSede { get; set; }
    public int StockActual { get; set; }
    public int StockMinimo { get; set; }
    public string Estado { get; set; } = string.Empty; // ACTIVA | ATENDIDA
    public DateTime FechaGeneracion { get; set; }
    public DateTime? FechaAtencion { get; set; }
    public string? Observaciones { get; set; }
}

public class AtenderAlertaRequestDto
{
    public string? Observaciones { get; set; }
}
