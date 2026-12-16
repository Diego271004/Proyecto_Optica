namespace SIGEO.Domain.Entities;

public class DetallePago
{
    public long IdDetallePago { get; set; }
    public long IdPago { get; set; }
    public short IdMedioPago { get; set; }
    public decimal Monto { get; set; }
    public decimal? MontoRecibido { get; set; }
    public decimal? Vuelto { get; set; }
    public string? Referencia { get; set; }
}
