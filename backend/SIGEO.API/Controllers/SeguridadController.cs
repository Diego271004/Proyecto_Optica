using Microsoft.AspNetCore.Mvc;
using SIGEO.API.Security;
using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;

namespace SIGEO.API.Controllers;

/// <summary>
/// Pantalla Seguridad (HU-18): alertas, bitácora y cierre de todas las sesiones. Solo la Administradora General.
/// </summary>
[ApiController]
[Route("api/seguridad")]
[Autorizar(Roles.Administradora)]
public class SeguridadController : ControllerBase
{
    private readonly IBitacoraSeguridadService _bitacora;
    private readonly IMonitorSeguridadService _monitor;
    private readonly IAuthService _auth;
    private readonly IRespaldoService _respaldos;

    public SeguridadController(
        IBitacoraSeguridadService bitacora, IMonitorSeguridadService monitor, IAuthService auth, IRespaldoService respaldos)
    {
        _bitacora = bitacora;
        _monitor = monitor;
        _auth = auth;
        _respaldos = respaldos;
    }

    /// <summary>Últimos respaldos, simulacros y restauraciones registrados (HU-19), más recientes primero.</summary>
    [HttpGet("respaldos")]
    public async Task<IActionResult> ListarRespaldos([FromQuery] int cantidad = 30) =>
        Ok(await _respaldos.ListarUltimosAsync(cantidad));

    /// <summary>Ante un incidente: cierra todas las sesiones abiertas menos la de la Administradora que lo pide.</summary>
    [HttpPost("sesiones/revocar")]
    public async Task<IActionResult> RevocarSesiones()
    {
        int cerradas = await _auth.RevocarTodasLasSesionesAsync(AutorizarAttribute.ObtenerToken(Request));
        return Ok(new { cerradas, message = cerradas == 1 ? "Se cerró 1 sesión." : $"Se cerraron {cerradas} sesiones." });
    }

    /// <summary>Alertas de seguridad, más recientes primero; estado NUEVA o REVISADA (opcional).</summary>
    [HttpGet("alertas")]
    public async Task<IActionResult> ListarAlertas([FromQuery] string? estado)
    {
        try
        {
            return Ok(await _monitor.ListarAlertasAsync(estado));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    /// <summary>Marca la alerta como revisada por la Administradora de la sesión.</summary>
    [HttpPut("alertas/{id:long}/revisar")]
    public async Task<IActionResult> RevisarAlerta(long id)
    {
        try
        {
            await _monitor.MarcarRevisadaAsync(id, this.SesionActual().IdUsuario);
            return Ok(new { message = "Alerta marcada como revisada." });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    /// <summary>Eventos de la bitácora, más recientes primero, filtrados por fechas (hora de Lima), usuaria y tipo.</summary>
    [HttpGet("eventos")]
    public async Task<IActionResult> ListarEventos([FromQuery] FiltroEventoSeguridadDto filtro)
    {
        try
        {
            return Ok(await _bitacora.ConsultarAsync(filtro));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
