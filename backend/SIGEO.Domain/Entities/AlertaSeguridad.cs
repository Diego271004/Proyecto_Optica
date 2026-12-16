namespace SIGEO.Domain.Entities;

/// <summary>Alerta de seguridad para la Administradora General (RNF-21).</summary>
public class AlertaSeguridad
{
    public long IdAlerta { get; set; }
    public DateTime Fecha { get; set; } = DateTime.UtcNow; // Fecha de detección
    public string Tipo { get; set; } = string.Empty;
    public string Descripcion { get; set; } = string.Empty;
    public string Estado { get; set; } = EstadoAlertaSeguridad.Nueva;
    public Guid? IdUsuarioAfectado { get; set; }
    public Guid? IdRevisadaPor { get; set; }
    public DateTime? FechaRevision { get; set; }
}

/// <summary>Tipos de alerta (CHECK de alerta_seguridad.tipo).</summary>
public static class TipoAlertaSeguridad
{
    public const string IntentosFallidos = "INTENTOS_FALLIDOS";
    public const string AccesosDenegados = "ACCESOS_DENEGADOS";
    public const string FueraDeHorario = "FUERA_DE_HORARIO";
    public const string RespaldoFallido = "RESPALDO_FALLIDO";
}

public static class EstadoAlertaSeguridad
{
    public const string Nueva = "NUEVA";
    public const string Revisada = "REVISADA";
}
