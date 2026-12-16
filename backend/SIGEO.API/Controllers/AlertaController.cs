using Microsoft.AspNetCore.Mvc;
using SIGEO.API.Security;
using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;

namespace SIGEO.API.Controllers;

[ApiController]
[Autorizar(Roles.Administradora)]
[Route("api/[controller]")]
public class AlertaController : ControllerBase
{
    private readonly IAlertaService _alertaService;

    public AlertaController(IAlertaService alertaService)
    {
        _alertaService = alertaService;
    }

    [HttpGet]
    public async Task<IActionResult> Listar(
        [FromQuery] short? idSede = null,
        [FromQuery] string? estado = "ACTIVA")
    {
        try
        {
            var alertas = await _alertaService.ListarAlertasAsync(idSede, estado);
            return Ok(new
            {
                success = true,
                data = alertas
            });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new
            {
                success = false,
                message = ex.Message
            });
        }
    }

    [HttpGet("conteo")]
    public async Task<IActionResult> ObtenerConteo([FromQuery] short? idSede = null)
    {
        try
        {
            var conteo = await _alertaService.ObtenerConteoAlertasActivasAsync(idSede);
            return Ok(new
            {
                success = true,
                conteo
            });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new
            {
                success = false,
                message = ex.Message
            });
        }
    }

    [HttpPut("{id}/atender")]
    public async Task<IActionResult> AtenderAlerta(long id, [FromBody] AtenderAlertaRequestDto? dto = null)
    {
        try
        {
            await _alertaService.AtenderAlertaAsync(id, dto?.Observaciones);
            return Ok(new
            {
                success = true,
                message = "Alerta de stock atendida y archivada correctamente."
            });
        }
        catch (Exception ex) when (ex is InvalidOperationException or ArgumentException)
        {
            return BadRequest(new
            {
                success = false,
                message = ex.Message
            });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new
            {
                success = false,
                message = ex.Message
            });
        }
    }
}
