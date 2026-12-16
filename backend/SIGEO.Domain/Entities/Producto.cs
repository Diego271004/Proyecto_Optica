namespace SIGEO.Domain.Entities;

public class Producto
{
    public long IdProducto { get; set; }
    public string Codigo { get; set; } = string.Empty;
    public string Nombre { get; set; } = string.Empty;
    public string Categoria { get; set; } = "MONTURAS"; // MONTURAS | LUNAS | ACCESORIOS | CONTACTO
    public decimal PrecioVenta { get; set; }
    public decimal? CostoAdquisicion { get; set; }
    public int Stock { get; set; }
    public string Estado { get; set; } = "ACTIVO"; // ACTIVO | DE_BAJA
    public DateTime? FechaBaja { get; set; }
    public DateTime FechaRegistro { get; set; } = DateTime.UtcNow;

    // Compatibilidad con código previo de Iteración 2
    public decimal Precio
    {
        get => PrecioVenta;
        set => PrecioVenta = value;
    }

    public ICollection<Inventario> Inventarios { get; set; } = new List<Inventario>();
}
