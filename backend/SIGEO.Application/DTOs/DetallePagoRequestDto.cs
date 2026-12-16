namespace SIGEO.Application.DTOs;

public class DetallePagoRequestDto
{
    public short IdMedioPago { get; set; }
    public decimal Monto { get; set; }
    public decimal? MontoRecibido { get; set; }
    public string? Referencia { get; set; }
}
