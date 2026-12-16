namespace SIGEO.Application.DTOs;

public class AlertaSeguridadDto
{
    public long IdAlerta { get; set; }
    public DateTime Fecha { get; set; }
    public string Tipo { get; set; } = string.Empty;
    public string Descripcion { get; set; } = string.Empty;
    public string Estado { get; set; } = string.Empty;
    public string? UsuarioAfectado { get; set; }
    public string? RevisadaPor { get; set; }
    public DateTime? FechaRevision { get; set; }
}
