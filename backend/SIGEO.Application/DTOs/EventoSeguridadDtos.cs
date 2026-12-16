namespace SIGEO.Application.DTOs;

/// <summary>Evento por registrar. Si no se indica la usuaria, se toma la de la sesión de la petición.</summary>
public sealed record NuevoEventoSeguridad(
    string Tipo,
    string Resultado,
    string? Detalle = null,
    Guid? IdUsuario = null,
    string? Usuario = null);

/// <summary>Filtros de la bitácora (pantalla Seguridad): rango de fechas, usuaria y tipo de evento.</summary>
public class FiltroEventoSeguridadDto
{
    public DateTime? Desde { get; set; }
    public DateTime? Hasta { get; set; }
    public string? Usuario { get; set; }
    public string? Tipo { get; set; }
}

public class EventoSeguridadDto
{
    public long IdEvento { get; set; }
    public DateTime Fecha { get; set; }
    public string Tipo { get; set; } = string.Empty;
    public string Usuario { get; set; } = string.Empty;
    public string Ip { get; set; } = string.Empty;
    public string Resultado { get; set; } = string.Empty;
    public string? Detalle { get; set; }
}
