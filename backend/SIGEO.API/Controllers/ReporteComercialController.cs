using Microsoft.AspNetCore.Mvc;
using SIGEO.API.Security;
using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;

namespace SIGEO.API.Controllers;

[ApiController]
[Autorizar(Roles.Administradora)]
[Route("api/[controller]")]
public class ReporteComercialController : ControllerBase
{
    private readonly IReporteComercialService _reporteService;
    private readonly ILogger<ReporteComercialController> _logger;

    public ReporteComercialController(
        IReporteComercialService reporteService,
        ILogger<ReporteComercialController> logger)
    {
        _reporteService = reporteService;
        _logger = logger;
    }

    [HttpGet]
    public async Task<IActionResult> Generar(
        [FromQuery] string tipo,
        [FromQuery] DateTime desde,
        [FromQuery] DateTime hasta,
        [FromQuery] short? idSede = null)
    {
        try
        {
            var reporte = await _reporteService.GenerarAsync(tipo, desde, hasta, idSede);
            return Ok(new { success = true, data = reporte });
        }
        catch (Exception ex) when (ex is InvalidOperationException or ArgumentException)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error al generar reporte {Tipo} entre {Desde} y {Hasta}", tipo, desde, hasta);
            return StatusCode(500, new { success = false, message = "NO SE PUDO GENERAR EL REPORTE" });
        }
    }
}
