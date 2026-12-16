namespace SIGEO.Application.DTOs;

public class PedidoResponseDto
{
    public long IdPedido { get; set; }
    public long IdCliente { get; set; }
    public string NumeroPedido { get; set; } = string.Empty;
    public DateTime FechaPedido { get; set; }
    public decimal Total { get; set; }
    public decimal Saldo { get; set; }
    public string Estado { get; set; } = string.Empty;
}
