namespace SIGEO.Domain.Entities;

public class Pago
{
    public long IdPago { get; set; }
    public long IdVenta { get; set; }
    public Guid? IdUsuario { get; set; }
    public DateTime FechaPago { get; set; } = DateTime.UtcNow;
    public decimal MontoTotal { get; set; }
    public bool EsAnticipo { get; set; }

    public List<DetallePago> Detalles { get; set; } = new();
}
