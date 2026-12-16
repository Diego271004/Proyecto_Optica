using System.ComponentModel.DataAnnotations;

namespace SIGEO.Application.DTOs;

/// <summary>Laboratorio óptico externo que se registra desde la ventana de generar pedido.</summary>
public class LaboratorioRequestDto
{
    [Required(ErrorMessage = "INGRESE EL NOMBRE DEL LABORATORIO")]
    [MaxLength(150, ErrorMessage = "El nombre admite hasta 150 caracteres.")]
    public string Nombre { get; set; } = string.Empty;
}
