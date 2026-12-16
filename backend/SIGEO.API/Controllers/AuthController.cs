using Microsoft.AspNetCore.Mvc;
using SIGEO.API.Security;
using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;

namespace SIGEO.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    /// <summary>
    /// Inicio de sesión (HU-15, CUS-01, RF-32). Validación de campos, bloqueo tras 5 intentos (RF-35) y mensajes del catálogo MSG-01 a MSG-04.
    /// </summary>
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequestDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Usuario) || string.IsNullOrWhiteSpace(dto.Clave))
        {
            return BadRequest(new LoginResponseDto
            {
                Success = false,
                Message = "COMPLETE LOS CAMPOS OBLIGATORIOS"
            });
        }

        try
        {
            var result = await _authService.IniciarSesionAsync(dto.Usuario.Trim(), dto.Clave);

            if (!result.Success)
            {
                return Unauthorized(result);
            }

            return Ok(result);
        }
        catch (Exception)
        {
            return StatusCode(500, new LoginResponseDto
            {
                Success = false,
                Message = "ERROR DE CONEXIÓN. INTENTE MÁS TARDE"
            });
        }
    }

    /// <summary>
    /// Cierre de sesión (RF-33). Revoca el token en el servidor; el cliente además limpia su sesión local.
    /// </summary>
    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await _authService.CerrarSesionAsync(AutorizarAttribute.ObtenerToken(Request));
        return Ok(new { success = true, message = "Sesión cerrada correctamente." });
    }

    /// <summary>
    /// Consulta si un usuario está bloqueado temporalmente (RF-35).
    /// </summary>
    [HttpGet("verificar-bloqueo/{usuario}")]
    public async Task<IActionResult> VerificarBloqueo(string usuario)
    {
        bool bloqueado = await _authService.VerificarBloqueoAsync(usuario);
        return Ok(new { bloqueado });
    }

    // El restablecimiento de credenciales (RF-34) no se expone en esta iteración.
    // Es una función exclusiva de la Administradora General y se construye con la autorización por rol (HU-14, iteración 4).
}
