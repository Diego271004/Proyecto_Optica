using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SIGEO.API.Security;
using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;

namespace SIGEO.API.Controllers;

/// <summary>Administración de usuarios y roles (HU-14). Solo recibe la solicitud y responde; las reglas están en el servicio.</summary>
[ApiController]
[Route("api/[controller]")]
[Autorizar(Roles.Administradora)]
public class UsuarioController : ControllerBase
{
    private readonly IUsuarioService _usuarioService;

    public UsuarioController(IUsuarioService usuarioService)
    {
        _usuarioService = usuarioService;
    }

    [HttpGet]
    public async Task<IActionResult> Listar()
    {
        return Ok(await _usuarioService.ListarAsync());
    }

    [HttpPost]
    public async Task<IActionResult> Crear([FromBody] GuardarUsuarioRequestDto dto)
    {
        return await EjecutarAsync(
            () => _usuarioService.CrearAsync(dto),
            "Usuario creado correctamente.",
            "No se pudo crear el usuario. Verifica que el nombre de usuario no esté registrado.");
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Actualizar(Guid id, [FromBody] GuardarUsuarioRequestDto dto)
    {
        return await EjecutarAsync(
            () => _usuarioService.ActualizarAsync(id, dto, this.SesionActual().IdUsuario),
            "Usuario actualizado correctamente.",
            "No se pudo actualizar el usuario. Verifica que el nombre de usuario no esté registrado.");
    }

    [HttpPatch("{id:guid}/estado")]
    public async Task<IActionResult> ActualizarEstado(Guid id, [FromBody] EstadoUsuarioRequestDto dto)
    {
        return await EjecutarAsync(
            () => _usuarioService.ActualizarEstadoAsync(id, dto.Estado, this.SesionActual().IdUsuario),
            (dto.Estado ?? string.Empty).Trim().ToUpperInvariant() == "ACTIVO" ? "Usuario activado correctamente." : "Usuario desactivado correctamente.",
            "No se pudo cambiar el estado del usuario.");
    }

    /// <summary>Ejecuta una operación del servicio y la traduce a la respuesta HTTP (400, 404 o 409).</summary>
    private async Task<IActionResult> EjecutarAsync(Func<Task> operacion, string mensajeExito, string mensajeConflicto)
    {
        try
        {
            await operacion();
            return Ok(new { message = mensajeExito });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (DbUpdateException)
        {
            return Conflict(new { message = mensajeConflicto });
        }
    }
}
