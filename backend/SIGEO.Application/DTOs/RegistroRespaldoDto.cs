namespace SIGEO.Application.DTOs;

/// <summary>Resultado de un respaldo diario, simulacro o restauración (RNF-02, RNF-20).</summary>
public class RegistroRespaldoDto
{
    public long IdRegistro { get; set; }
    public DateTime Fecha { get; set; }
    public string Tipo { get; set; } = string.Empty;
    public string Resultado { get; set; } = string.Empty;
    public long? TamanoBytes { get; set; }
    public string? Archivo { get; set; }
    public string? Detalle { get; set; }
}
