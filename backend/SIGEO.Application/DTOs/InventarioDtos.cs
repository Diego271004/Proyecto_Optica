using System.ComponentModel.DataAnnotations;

namespace SIGEO.Application.DTOs;

public class ActualizarStockMinimoRequestDto
{
    [Required(ErrorMessage = "COMPLETE LOS CAMPOS OBLIGATORIOS")]
    public long IdInventario { get; set; }

    [Range(0, 10000, ErrorMessage = "EL VALOR DEL STOCK MÍNIMO DEBE SER POSITIVO")] // MSG-18
    public int StockMinimo { get; set; }
}

public class AjustarStockRequestDto
{
    [Required(ErrorMessage = "COMPLETE LOS CAMPOS OBLIGATORIOS")]
    public long IdInventario { get; set; }

    [Range(0, 100000, ErrorMessage = "VALORES FUERA DE RANGO: El stock no puede ser negativo")]
    public int NuevoStock { get; set; }

    public string? Motivo { get; set; }
}

/// <summary>Ingreso de mercadería: suma unidades al stock actual de la sede.</summary>
public class AgregarStockRequestDto
{
    [Required(ErrorMessage = "COMPLETE LOS CAMPOS OBLIGATORIOS")]
    public long IdInventario { get; set; }

    [Range(1, 10000, ErrorMessage = "VALORES FUERA DE RANGO: La cantidad debe estar entre 1 y 10000")]
    public int Cantidad { get; set; }
}

public class InventarioResponseDto
{
    public long IdInventario { get; set; }
    public long IdProducto { get; set; }
    public string CodigoProducto { get; set; } = string.Empty;
    public string NombreProducto { get; set; } = string.Empty;
    public string Categoria { get; set; } = string.Empty;
    public decimal PrecioVenta { get; set; }
    public short IdSede { get; set; }
    public int StockInicial { get; set; }
    public int StockActual { get; set; }
    public int StockMinimo { get; set; }
    public DateTime FechaActualizacion { get; set; }
    public bool AlertaActiva => StockActual <= StockMinimo;
}
