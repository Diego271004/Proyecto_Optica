namespace SIGEO.Application.DTOs;

public class CrearVentaRequestDto
{
    public long IdCliente { get; set; }
    public Guid? IdUsuario { get; set; }
    public short IdSede { get; set; } = 1;
    public decimal Descuento { get; set; } = 0;
    public List<CrearDetalleVentaRequestDto> Detalles { get; set; } = new();

    /// <summary>SISTEMA (por defecto) o CONTINGENCIA: venta anotada en el cuaderno durante un corte (RN-15).</summary>
    public string? Origen { get; set; }

    /// <summary>Fecha y hora (de Lima) anotadas en el cuaderno; obligatoria si el origen es CONTINGENCIA.</summary>
    public DateTime? FechaOperacion { get; set; }
}
