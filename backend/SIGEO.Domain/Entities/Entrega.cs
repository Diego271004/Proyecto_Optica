namespace SIGEO.Domain.Entities;

public class Entrega
{
    public long IdEntrega { get; set; }
    public long IdPedido { get; set; }
    public DateTime FechaHora { get; set; } = DateTime.UtcNow;
    public Guid? IdUsuario { get; set; }
    public short IdSede { get; set; }
    public string? Observaciones { get; set; }

    public Pedido? Pedido { get; set; }
}
