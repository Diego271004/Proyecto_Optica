using System.ComponentModel.DataAnnotations;

namespace SIGEO.Application.DTOs;

public class CrearProductoRequestDto
{
    [Required(ErrorMessage = "COMPLETE LOS CAMPOS OBLIGATORIOS: Ingrese el código del producto")]
    [MaxLength(30, ErrorMessage = "EL CÓDIGO ADMITE HASTA 30 CARACTERES")]
    public string Codigo { get; set; } = string.Empty;

    [Required(ErrorMessage = "COMPLETE LOS CAMPOS OBLIGATORIOS: Ingrese el nombre del producto")]
    [MaxLength(150, ErrorMessage = "EL NOMBRE ADMITE HASTA 150 CARACTERES")]
    public string Nombre { get; set; } = string.Empty;

    [Required(ErrorMessage = "COMPLETE LOS CAMPOS OBLIGATORIOS: Ingrese la categoría")]
    [MaxLength(50, ErrorMessage = "LA CATEGORÍA ADMITE HASTA 50 CARACTERES")]
    public string Categoria { get; set; } = "MONTURAS";

    [Range(0.01, 99999.99, ErrorMessage = "VALORES FUERA DE RANGO: El precio de venta debe ser mayor a 0")]
    public decimal PrecioVenta { get; set; }

    [Range(0.0, 99999.99, ErrorMessage = "VALORES FUERA DE RANGO: El costo de adquisición no puede ser negativo")]
    public decimal? CostoAdquisicion { get; set; }

    public int StockInicial { get; set; } = 10;
    public short IdSede { get; set; } = 1;
    public int StockMinimo { get; set; } = 3; // RD-06: 3 por defecto
}

public class ActualizarProductoRequestDto
{
    [Required(ErrorMessage = "COMPLETE LOS CAMPOS OBLIGATORIOS: Ingrese el nombre del producto")]
    [MaxLength(150, ErrorMessage = "EL NOMBRE ADMITE HASTA 150 CARACTERES")]
    public string Nombre { get; set; } = string.Empty;

    [Required(ErrorMessage = "COMPLETE LOS CAMPOS OBLIGATORIOS: Ingrese la categoría")]
    [MaxLength(50, ErrorMessage = "LA CATEGORÍA ADMITE HASTA 50 CARACTERES")]
    public string Categoria { get; set; } = "MONTURAS";

    [Range(0.01, 99999.99, ErrorMessage = "VALORES FUERA DE RANGO: El precio de venta debe ser mayor a 0")]
    public decimal PrecioVenta { get; set; }

    [Range(0.0, 99999.99, ErrorMessage = "VALORES FUERA DE RANGO: El costo de adquisición no puede ser negativo")]
    public decimal? CostoAdquisicion { get; set; }
}

public class ProductoResponseDto
{
    public long IdProducto { get; set; }
    public string Codigo { get; set; } = string.Empty;
    public string Nombre { get; set; } = string.Empty;
    public string Categoria { get; set; } = string.Empty;
    public decimal PrecioVenta { get; set; }
    public decimal? CostoAdquisicion { get; set; }
    public int Stock { get; set; }
    public string Estado { get; set; } = string.Empty;
    public DateTime? FechaBaja { get; set; }
    public DateTime FechaRegistro { get; set; }
}
