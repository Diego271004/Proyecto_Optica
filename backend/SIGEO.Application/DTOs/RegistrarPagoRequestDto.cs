namespace SIGEO.Application.DTOs;

public class RegistrarPagoRequestDto
{
    public long IdVenta { get; set; }
    public Guid? IdUsuario { get; set; }
    public List<DetallePagoRequestDto> Detalles { get; set; } = new();
}
