namespace SIGEO.Application.DTOs;

public class CrearPedidoRequestDto
{
    public long IdVenta { get; set; }
    public int IdLaboratorio { get; set; }
    public long IdPrescripcion { get; set; }
    public DateTime FechaEstimada { get; set; } = DateTime.UtcNow.AddDays(3);
    public string? Observaciones { get; set; }
}
