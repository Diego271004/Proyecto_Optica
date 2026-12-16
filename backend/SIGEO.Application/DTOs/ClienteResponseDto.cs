namespace SIGEO.Application.DTOs;

/// <summary>Datos del cliente que se devuelven en el historial comercial (solo salida).</summary>
public class ClienteResponseDto
{
    public string Dni { get; set; } = string.Empty;
    public string NombreCompleto { get; set; } = string.Empty;
    public string? Telefono { get; set; }
    public short? IdSedeRegistro { get; set; }
    /// <summary>CUS-09: fecha en que se registró el cliente (no cambia al actualizar sus datos).</summary>
    public DateTime FechaRegistro { get; set; }
}
