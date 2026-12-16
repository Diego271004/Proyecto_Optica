using Microsoft.AspNetCore.Mvc;

namespace SIGEO.API.Controllers;

/// <summary>
/// Salud del servicio (RNF-18, HU-20): responde 200 si la instancia está en pie. Sin sesión y sin
/// acceso a la base, para que el programador externo la mantenga activa en horario sin gastar el
/// cómputo de Neon, y para que apiClient.js compruebe la vuelta de la instancia A.
/// </summary>
[ApiController]
[Route("api/salud")]
public class SaludController : ControllerBase
{
    private static readonly string Instancia = Environment.GetEnvironmentVariable("INSTANCIA") ?? "local";

    [HttpGet]
    [HttpHead]
    public IActionResult Obtener()
    {
        Response.Headers.CacheControl = "no-store";
        return Ok(new { estado = "OK", instancia = Instancia, hora = DateTime.UtcNow });
    }
}
