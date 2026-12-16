using Microsoft.AspNetCore.Mvc;
using SIGEO.API.Security;
using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;

namespace SIGEO.API.Controllers;

[ApiController]
[Autorizar]
[Route("api/[controller]")]
public class PrescripcionController : ControllerBase
{
    private readonly IPrescripcionService _prescripcionService;

    public PrescripcionController(IPrescripcionService prescripcionService)
    {
        _prescripcionService = prescripcionService;
    }

    [HttpPost]
    [Autorizar(Roles.Administradora, Roles.Vendedora)]
    public async Task<IActionResult> Registrar([FromBody] PrescripcionRequestDto dto)
    {
        if (dto.IdCliente <= 0)
        {
            return BadRequest(new { success = false, message = "COMPLETE LOS CAMPOS OBLIGATORIOS" });
        }

        try
        {
            var prescripcion = await _prescripcionService.RegistrarAsync(dto);
            return Ok(new
            {
                success = true,
                message = "Prescripción registrada correctamente.",
                data = prescripcion
            });
        }
        catch (Exception ex) when (ex is InvalidOperationException or ArgumentException)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { success = false, message = "Ocurrió un error interno." });
        }
    }

    [HttpGet("cliente/{idCliente:long}")]
    [Autorizar(Roles.Administradora, Roles.Vendedora)]
    public async Task<IActionResult> ObtenerPorCliente(long idCliente)
    {
        try
        {
            var prescripciones = await _prescripcionService.ObtenerPorClienteAsync(idCliente);
            return Ok(new { success = true, data = prescripciones });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { success = false, message = "Ocurrió un error interno." });
        }
    }
}
