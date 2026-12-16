namespace SIGEO.Application.DTOs;

public class CrearDetalleVentaRequestDto
{
    public long? IdProducto { get; set; }
    public string TipoItem { get; set; } = "PRODUCTO"; // "PRODUCTO" | "LUNAS_LABORATORIO"
    public string Descripcion { get; set; } = string.Empty;
    public int Cantidad { get; set; } = 1;
    public decimal PrecioUnitario { get; set; }

    // Solo para LUNAS_LABORATORIO: tipo de luna y receta con las medidas para el laboratorio
    public string? TipoLuna { get; set; }
    public long? IdPrescripcion { get; set; }

    // Receta nueva con las medidas de este par: se guarda con la venta, en la misma transacción
    public PrescripcionRequestDto? Medidas { get; set; }
}
