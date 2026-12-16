using Microsoft.AspNetCore.Mvc;
using SIGEO.API.Security;
using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;

namespace SIGEO.API.Controllers;

[ApiController]
[Autorizar(Roles.Administradora)]
[Route("api/[controller]")]
public class EgresoController : ControllerBase
{
    private readonly IEgresoService _egresoService;
    private readonly ILogger<EgresoController> _logger;

    public EgresoController(IEgresoService egresoService, ILogger<EgresoController> logger)
    {
        _egresoService = egresoService;
        _logger = logger;
    }

    [HttpGet]
    public async Task<IActionResult> Listar(
        [FromQuery] short? idSede = null,
        [FromQuery] DateTime? desde = null,
        [FromQuery] DateTime? hasta = null,
        [FromQuery] string? categoria = null)
    {
        var sesion = this.SesionActual();
        // Los egresos son de la tienda de la administradora (sede única)
        if (!sesion.IdSede.HasValue)
        {
            return StatusCode(403, new { success = false, message = "NO TIENE UNA SEDE ASIGNADA" });
        }
        idSede = sesion.IdSede.Value;

        try
        {
            var egresos = await _egresoService.ListarAsync(idSede, desde, hasta, categoria);
            return Ok(new { success = true, data = egresos });
        }
        catch (Exception ex) when (ex is InvalidOperationException or ArgumentException)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error al listar egresos");
            return StatusCode(500, new { success = false, message = "ERROR AL CARGAR EGRESOS" });
        }
    }

    [HttpPost]
    public async Task<IActionResult> Registrar([FromBody] CrearEgresoRequestDto dto)
    {
        if (!ModelState.IsValid)
        {
            var error = ModelState.Values.SelectMany(v => v.Errors).FirstOrDefault()?.ErrorMessage
                        ?? "COMPLETE LOS CAMPOS OBLIGATORIOS";
            return BadRequest(new { success = false, message = error });
        }

        var sesion = this.SesionActual();
        if (!sesion.IdSede.HasValue)
        {
            return StatusCode(403, new { success = false, message = "NO TIENE UNA SEDE ASIGNADA" });
        }

        try
        {
            var egreso = await _egresoService.RegistrarAsync(dto, sesion.IdSede.Value, sesion.IdUsuario);
            return Ok(new { success = true, message = "Egreso registrado correctamente.", data = egreso });
        }
        catch (Exception ex) when (ex is InvalidOperationException or ArgumentException)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error al registrar egreso");
            return StatusCode(500, new { success = false, message = "ERROR AL REGISTRAR EGRESO" });
        }
    }
}
