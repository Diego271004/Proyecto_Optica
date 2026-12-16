using System.ComponentModel.DataAnnotations;

namespace SIGEO.Application.DTOs;

public class CrearEgresoRequestDto
{
    [Required(ErrorMessage = "COMPLETE LOS CAMPOS OBLIGATORIOS")]
    public DateTime Fecha { get; set; }

    [Required(ErrorMessage = "COMPLETE LOS CAMPOS OBLIGATORIOS")]
    [StringLength(30, ErrorMessage = "LA CATEGORÍA ADMITE HASTA 30 CARACTERES")]
    public string Categoria { get; set; } = string.Empty;

    [Required(ErrorMessage = "COMPLETE LOS CAMPOS OBLIGATORIOS")]
    [StringLength(200, ErrorMessage = "LA DESCRIPCIÓN ADMITE HASTA 200 CARACTERES")]
    public string Descripcion { get; set; } = string.Empty;

    [StringLength(100, ErrorMessage = "EL COMPROBANTE ADMITE HASTA 100 CARACTERES")]
    public string? Comprobante { get; set; }

    // CUS-11: mensaje del flujo alterno
    [Range(typeof(decimal), "0.01", "99999999.99", ErrorMessage = "INGRESE UN MONTO VÁLIDO")]
    public decimal Monto { get; set; }
}
