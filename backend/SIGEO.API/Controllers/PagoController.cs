using Microsoft.AspNetCore.Mvc;
using SIGEO.API.Security;
using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;

namespace SIGEO.API.Controllers;

[ApiController]
[Autorizar]
[Route("api/[controller]")]
[Route("api/cobranza")]
public class PagoController : ControllerBase
{
    private readonly IPagoService _pagoService;

    public PagoController(IPagoService pagoService)
    {
        _pagoService = pagoService;
    }

    [HttpPost]
    [Autorizar(Roles.Administradora, Roles.Vendedora)]
    public async Task<IActionResult> RegistrarPago([FromBody] RegistrarPagoRequestDto dto)
    {
        if (dto.IdVenta <= 0 || dto.Detalles == null || dto.Detalles.Count == 0)
        {
            return BadRequest(new { success = false, message = "COMPLETE LOS CAMPOS OBLIGATORIOS" });
        }

        try
        {
            var pago = await _pagoService.RegistrarPagoAsync(dto);
            return Ok(new
            {
                success = true,
                message = "Pago registrado correctamente.",
                data = pago
            });
        }
        catch (Exception ex) when (ex is InvalidOperationException or ArgumentException)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { success = false, message = "ERROR AL REGISTRAR PAGO" });
        }
    }

    [HttpGet("venta/{idVenta:long}")]
    public async Task<IActionResult> ObtenerPorVenta(long idVenta)
    {
        try
        {
            var pagos = await _pagoService.ObtenerPagosPorVentaAsync(idVenta);
            return Ok(new { success = true, data = pagos });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { success = false, message = "Ocurrió un error interno." });
        }
    }
}
