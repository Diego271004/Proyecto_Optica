using Microsoft.AspNetCore.Mvc;
using SIGEO.API.Security;
using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;

namespace SIGEO.API.Controllers;

[ApiController]
[Autorizar]
[Route("api/[controller]")]
public class ClienteController : ControllerBase
{
    private readonly IClienteService _clienteService;

    public ClienteController(IClienteService clienteService)
    {
        _clienteService = clienteService;
    }

    [HttpPost]
    [Autorizar(Roles.Administradora, Roles.Vendedora)]
    public async Task<IActionResult> Registrar([FromBody] ClienteRequestDto dto)
    {
        if (!ModelState.IsValid)
        {
            var errorMsg = ModelState.Values.SelectMany(v => v.Errors).FirstOrDefault()?.ErrorMessage
                           ?? "COMPLETE LOS CAMPOS OBLIGATORIOS";

            return BadRequest(new
            {
                success = false,
                message = errorMsg,
                errors = ModelState
            });
        }

        try
        {
            dto.Dni = dto.Dni?.Trim() ?? string.Empty;
            dto.NombreCompleto = string.Join(' ', (dto.NombreCompleto ?? string.Empty)
                .Split(' ', StringSplitOptions.RemoveEmptyEntries));
            dto.Telefono = dto.Telefono?.Trim();

            var cliente = await _clienteService.RegistrarAsync(dto);

            return Ok(new
            {
                success = true,
                message = "Cliente registrado correctamente.",
                data = cliente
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
                message = "Ocurrió un error interno."
            });
        }
    }

    [HttpPut("{id:long}")]
    [Autorizar(Roles.Administradora, Roles.Vendedora)]
    public async Task<IActionResult> Actualizar(long id, [FromBody] ClienteRequestDto dto)
    {
        if (!ModelState.IsValid)
        {
            var errorMsg = ModelState.Values.SelectMany(v => v.Errors).FirstOrDefault()?.ErrorMessage
                           ?? "COMPLETE LOS CAMPOS OBLIGATORIOS";

            return BadRequest(new
            {
                success = false,
                message = errorMsg,
                errors = ModelState
            });
        }

        try
        {
            dto.Dni = dto.Dni?.Trim() ?? string.Empty;
            dto.NombreCompleto = string.Join(' ', (dto.NombreCompleto ?? string.Empty)
                .Split(' ', StringSplitOptions.RemoveEmptyEntries));
            dto.Telefono = dto.Telefono?.Trim();

            var actualizado = await _clienteService.ActualizarAsync(id, dto);

            return Ok(new
            {
                success = true,
                message = "Datos del cliente actualizados correctamente.",
                data = actualizado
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
                message = "Ocurrió un error interno."
            });
        }
    }

    [HttpGet]
    public async Task<IActionResult> Buscar([FromQuery] string criterio = "")
    {
        try
        {
            var clientes = await _clienteService.BuscarAsync(criterio?.Trim() ?? "");
            return Ok(clientes);
        }
        catch (Exception ex)
        {
            return StatusCode(500, new
            {
                success = false,
                message = "Ocurrió un error interno."
            });
        }
    }

    [HttpGet("{id:long}")]
    public async Task<IActionResult> ObtenerPorId(long id)
    {
        try
        {
            var cliente = await _clienteService.ObtenerPorIdAsync(id);
            if (cliente == null)
            {
                return NotFound(new { success = false, message = "CLIENTE NO ENCONTRADO" });
            }

            return Ok(new { success = true, data = cliente });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new
            {
                success = false,
                message = "Ocurrió un error interno."
            });
        }
    }

    [HttpGet("{id:long}/historial")]
    public async Task<IActionResult> ObtenerHistorial(long id)
    {
        try
        {
            var historial = await _clienteService.ObtenerHistorialAsync(id);
            return Ok(new { success = true, data = historial });
        }
        catch (Exception ex) when (ex is InvalidOperationException or ArgumentException)
        {
            return NotFound(new { success = false, message = ex.Message });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new
            {
                success = false,
                message = "Ocurrió un error interno."
            });
        }
    }
}
