namespace SIGEO.Domain.Entities;

public class Inventario
{
    public long IdInventario { get; set; }
    public long IdProducto { get; set; }
    public short IdSede { get; set; }
    public int StockInicial { get; set; }
    public int StockActual { get; set; }
    public int StockMinimo { get; set; }
    public DateTime FechaActualizacion { get; set; } = DateTime.UtcNow;

    public Producto? Producto { get; set; }
    public ICollection<AlertaStock> Alertas { get; set; } = new List<AlertaStock>();
}
