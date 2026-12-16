using Microsoft.AspNetCore.Mvc;
using SIGEO.API.Security;
using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;

namespace SIGEO.API.Controllers;

[ApiController]
[Autorizar]
[Route("api/[controller]")]
public class ProductoController : ControllerBase
{
    private readonly IProductoService _productoService;

    public ProductoController(IProductoService productoService)
    {
        _productoService = productoService;
    }

    [HttpGet]
    public async Task<IActionResult> Listar(
        [FromQuery] string? criterio = null,
        [FromQuery] string? categoria = null,
        [FromQuery] bool incluirDeBaja = false)
    {
        try
        {
            var productos = await _productoService.ListarProductosAsync(criterio, categoria, incluirDeBaja);
            if (Roles.EsVendedora(this.SesionActual().Rol))
            {
                foreach (var p in productos) p.CostoAdquisicion = null; // RN-10: el costo solo lo ve la Administradora
            }
            return Ok(new
            {
                success = true,
                data = productos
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

    [HttpGet("{id}")]
    public async Task<IActionResult> ObtenerPorId(long id)
    {
        try
        {
            var producto = await _productoService.ObtenerPorIdAsync(id);
            if (producto == null)
            {
                return NotFound(new
                {
                    success = false,
                    message = "PRODUCTO NO ENCONTRADO"
                });
            }

            if (Roles.EsVendedora(this.SesionActual().Rol)) producto.CostoAdquisicion = null; // RN-10
            return Ok(new
            {
                success = true,
                data = producto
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

    [HttpPost]
    [Autorizar(Roles.Administradora)]
    public async Task<IActionResult> Registrar([FromBody] CrearProductoRequestDto dto)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(new
            {
                success = false,
                message = "COMPLETE LOS CAMPOS OBLIGATORIOS",
                errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage)
            });
        }

        try
        {
            var producto = await _productoService.RegistrarProductoAsync(dto);
            return StatusCode(201, new
            {
                success = true,
                message = "Producto registrado correctamente en el catálogo.",
                data = producto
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

    [HttpPut("{id}")]
    [Autorizar(Roles.Administradora)]
    public async Task<IActionResult> Actualizar(long id, [FromBody] ActualizarProductoRequestDto dto)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(new
            {
                success = false,
                message = "COMPLETE LOS CAMPOS OBLIGATORIOS",
                errors = ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage)
            });
        }

        try
        {
            var producto = await _productoService.ActualizarProductoAsync(id, dto);
            return Ok(new
            {
                success = true,
                message = "Producto actualizado correctamente.",
                data = producto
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

    [HttpDelete("{id}")]
    [Autorizar(Roles.Administradora)]
    public async Task<IActionResult> DarDeBaja(long id)
    {
        try
        {
            await _productoService.DarDeBajaAsync(id);
            return Ok(new
            {
                success = true,
                message = "Producto retirado del catálogo comercial (eliminación lógica con fecha de baja)."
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
