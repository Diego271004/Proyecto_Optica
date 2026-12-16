namespace SIGEO.Application.DTOs;

public class VentaPendientePedidoResponseDto
{
    public long IdVenta { get; set; }
    public long IdCliente { get; set; }
    public string NumeroVenta { get; set; } = string.Empty;
    public string ClienteNombre { get; set; } = string.Empty;
    public string ClienteDni { get; set; } = string.Empty;
    public DateTime FechaVenta { get; set; }
    public decimal Total { get; set; }
    public decimal Anticipo { get; set; }
    public decimal Saldo { get; set; }
    public bool TieneLunas { get; set; }
}
