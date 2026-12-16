namespace SIGEO.Application.DTOs;

public class EgresoResponseDto
{
    public long IdEgreso { get; set; }
    public short IdSede { get; set; }
    public DateTime Fecha { get; set; }
    public string Categoria { get; set; } = string.Empty;
    public string Descripcion { get; set; } = string.Empty;
    public string? Comprobante { get; set; }
    public decimal Monto { get; set; }
}
