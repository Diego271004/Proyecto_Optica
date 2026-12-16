namespace SIGEO.Application.DTOs;

/// <summary>Receta oftálmica que se devuelve en el historial comercial (solo salida).</summary>

public class PrescripcionResponseDto
{
    public long IdPrescripcion { get; set; }
    public long IdCliente { get; set; }
    public DateTime FechaPrescripcion { get; set; } = DateTime.UtcNow;
    public decimal? OdEsfera { get; set; }
    public decimal? OdCilindro { get; set; }
    public short? OdEje { get; set; }
    public decimal? OiEsfera { get; set; }
    public decimal? OiCilindro { get; set; }
    public short? OiEje { get; set; }
    public decimal? Adicion { get; set; }
    public decimal? DistanciaPupilar { get; set; }
    public string? Observaciones { get; set; }
}
