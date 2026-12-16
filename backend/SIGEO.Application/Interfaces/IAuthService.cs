using SIGEO.Application.DTOs;

namespace SIGEO.Application.Interfaces;

public interface IAuthService
{
    Task<LoginResponseDto> IniciarSesionAsync(string usuario, string clave);
    Task CerrarSesionAsync(string? token);
    Task<int> RevocarTodasLasSesionesAsync(string? tokenPropio);
    Task<bool> VerificarBloqueoAsync(string usuario);
    Task<RestablecerCredencialesResponseDto> RestablecerCredencialesAsync(string usuario, string? nuevaClave = null);
}
