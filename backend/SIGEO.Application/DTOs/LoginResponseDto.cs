namespace SIGEO.Application.DTOs;

public class LoginResponseDto
{
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
    public string? Token { get; set; }
    public string? Usuario { get; set; }
    public string? NombreCompleto { get; set; }
    public string? Rol { get; set; }
    public short? IdRol { get; set; }
    public short? IdSede { get; set; }
    public string? NombreSede { get; set; }
    public int? IntentosRestantes { get; set; }
    public int? MinutosRestantes { get; set; }
    public DateTime? BloqueadoHasta { get; set; }
}
