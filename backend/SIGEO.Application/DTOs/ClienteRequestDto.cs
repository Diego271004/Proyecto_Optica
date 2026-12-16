using System.ComponentModel.DataAnnotations;

namespace SIGEO.Application.DTOs;

public class ClienteRequestDto
{
    [Required(ErrorMessage = "COMPLETE LOS CAMPOS OBLIGATORIOS")]
    [RegularExpression(@"^\d{8}$", ErrorMessage = "El DNI debe contener exactamente 8 dígitos numéricos.")]
    public string Dni { get; set; } = string.Empty;

    /// <summary>Nombre y apellido juntos (por ejemplo «Rosa María de la Cruz»).</summary>
    [Required(ErrorMessage = "COMPLETE LOS CAMPOS OBLIGATORIOS")]
    [MaxLength(150, ErrorMessage = "El nombre y apellido admite hasta 150 caracteres.")]
    [RegularExpression(@"^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$", ErrorMessage = "El nombre y apellido solo debe contener letras.")]
    public string NombreCompleto { get; set; } = string.Empty;

    // RF-01, CA-01 y CUS-09: celular obligatorio, con la misma regla al registrar, al actualizar y en la venta
    [Required(ErrorMessage = "El celular es obligatorio.")]
    [RegularExpression(@"^9\d{8}$", ErrorMessage = "El celular debe tener 9 dígitos y empezar con 9.")]
    public string Telefono { get; set; } = string.Empty;

    public short? IdSedeRegistro { get; set; }
}
