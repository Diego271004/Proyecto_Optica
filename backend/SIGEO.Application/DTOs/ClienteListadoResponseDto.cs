namespace SIGEO.Application.DTOs;

public class ClienteListadoResponseDto
{
    public long IdCliente { get; set; }
    public string Dni { get; set; } = string.Empty;
    public string NombreCompleto { get; set; } = string.Empty;
    public string? Telefono { get; set; }
    public DateTime? UltimaCompra { get; set; }
    /// <summary>CUS-09: la ficha muestra cuándo se registró el cliente, aparte de su primera compra.</summary>
    public DateTime FechaRegistro { get; set; }
}
