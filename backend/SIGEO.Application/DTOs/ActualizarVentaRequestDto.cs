namespace SIGEO.Application.DTOs;

public class ActualizarVentaRequestDto
{
    public long IdCliente { get; set; }
    public decimal Descuento { get; set; }
    public List<ActualizarDetalleVentaRequestDto> Detalles { get; set; } = new();
}

/// <summary>Línea de una venta que se edita: una línea de venta nueva más, si ya existía, su identificador.</summary>
public class ActualizarDetalleVentaRequestDto : CrearDetalleVentaRequestDto
{
    public long? IdDetalleVenta { get; set; }
}
