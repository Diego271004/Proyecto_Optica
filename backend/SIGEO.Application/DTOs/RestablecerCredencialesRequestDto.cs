namespace SIGEO.Application.DTOs;

public class RestablecerCredencialesRequestDto
{
    public string Usuario { get; set; } = string.Empty;
    public string? NuevaClave { get; set; }
}

public class RestablecerCredencialesResponseDto
{
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
    public string? ClaveTemporal { get; set; }
}
