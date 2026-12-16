namespace SIGEO.Domain.Entities;

public class Pedido
{
    public long IdPedido { get; set; }
    public long IdVenta { get; set; }
    public int IdLaboratorio { get; set; }
    public long IdPrescripcion { get; set; }
    public string NumeroPedido { get; set; } = string.Empty;
    public DateTime FechaPedido { get; set; } = DateTime.UtcNow;
    public DateTime FechaEstimada { get; set; } = DateTime.UtcNow.AddDays(3);
    public decimal Total { get; set; }
    public decimal Saldo { get; set; }
    public string Estado { get; set; } = "EN_LABORATORIO"; // EN_LABORATORIO | LISTO | ENTREGADO
    public string? Observaciones { get; set; }

    public Venta? Venta { get; set; }
    public LaboratorioOptico? Laboratorio { get; set; }
    public Entrega? Entrega { get; set; }
}
