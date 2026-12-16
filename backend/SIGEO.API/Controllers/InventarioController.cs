using Microsoft.AspNetCore.Mvc;
using SIGEO.API.Security;
using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;

namespace SIGEO.API.Controllers;

[ApiController]
[Autorizar]
[Route("api/[controller]")]
public class InventarioController : ControllerBase
{
    private readonly IInventarioService _inventarioService;

    public InventarioController(IInventarioService inventarioService)
    {
        _inventarioService = inventarioService;
    }

    [HttpGet("sede/{idSede}")]
    public async Task<IActionResult> ListarPorSede(short idSede, [FromQuery] string? criterio = null)
    {
        try
        {
            var inventario = await _inventarioService.ListarPorSedeAsync(idSede, criterio);
            return Ok(new
            {
                success = true,
                data = inventario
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

    [HttpPut("stock-minimo")]
    [Autorizar(Roles.Administradora)]
    public async Task<IActionResult> ActualizarStockMinimo([FromBody] ActualizarStockMinimoRequestDto dto)
    {
        if (!ModelState.IsValid)
        {
            var errorMsg = ModelState.Values.SelectMany(v => v.Errors).FirstOrDefault()?.ErrorMessage
                           ?? "EL VALOR DEL STOCK MÍNIMO DEBE SER POSITIVO"; // MSG-18

            return BadRequest(new
            {
                success = false,
                message = errorMsg
            });
        }

        try
        {
            var actualizado = await _inventarioService.ActualizarStockMinimoAsync(dto);
            return Ok(new
            {
                success = true,
                message = "Umbral de stock mínimo actualizado correctamente.",
                data = new
                {
                    idInventario = actualizado.IdInventario,
                    idProducto = actualizado.IdProducto,
                    idSede = actualizado.IdSede,
                    stockMinimo = actualizado.StockMinimo,
                    stockActual = actualizado.StockActual,
                    fechaActualizacion = actualizado.FechaActualizacion
                }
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

    [HttpPut("agregar-stock")]
    [Autorizar(Roles.Administradora)]
    public async Task<IActionResult> AgregarStock([FromBody] AgregarStockRequestDto dto)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(new { success = false, message = "VALORES FUERA DE RANGO: La cantidad debe estar entre 1 y 10000" });
        }

        try
        {
            var actualizado = await _inventarioService.AgregarStockAsync(dto);
            return Ok(new
            {
                success = true,
                message = $"Se agregaron {dto.Cantidad} unidad(es). Stock actual: {actualizado.StockActual}.",
                data = new { idInventario = actualizado.IdInventario, stockActual = actualizado.StockActual }
            });
        }
        catch (Exception ex) when (ex is InvalidOperationException or ArgumentException)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
    }

    [HttpPut("ajustar-stock")]
    [Autorizar(Roles.Administradora)]
    public async Task<IActionResult> AjustarStock([FromBody] AjustarStockRequestDto dto)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(new
            {
                success = false,
                message = "VALORES FUERA DE RANGO: Verifique el stock ingresado"
            });
        }

        try
        {
            var actualizado = await _inventarioService.AjustarStockAsync(dto);
            return Ok(new
            {
                success = true,
                message = "Existencias de inventario ajustadas correctamente.",
                data = new
                {
                    idInventario = actualizado.IdInventario,
                    idProducto = actualizado.IdProducto,
                    idSede = actualizado.IdSede,
                    stockActual = actualizado.StockActual,
                    stockMinimo = actualizado.StockMinimo,
                    fechaActualizacion = actualizado.FechaActualizacion
                }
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
