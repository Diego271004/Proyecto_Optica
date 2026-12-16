using Microsoft.AspNetCore.Mvc;
using SIGEO.API.Security;
using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;

namespace SIGEO.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Autorizar]
public class VentaController : ControllerBase
{
    private readonly IVentaService _ventaService;
    private readonly ILogger<VentaController> _logger;

    public VentaController(IVentaService ventaService, ILogger<VentaController> logger)
    {
        _ventaService = ventaService;
        _logger = logger;
    }

    private IActionResult ErrorInterno(Exception ex, string mensajeGenerico)
    {
        _logger.LogError(ex, "Error en el flujo de ventas");
        bool conexion = EsErrorDeConexion(ex);
        return StatusCode(conexion ? 503 : 500, new
        {
            success = false,
            message = conexion ? "ERROR DE CONEXIÓN. INTENTE MÁS TARDE" : mensajeGenerico
        });
    }

    private static bool EsErrorDeConexion(Exception? ex)
    {
        while (ex != null)
        {
            if (ex is TimeoutException) return true;
            if (ex is Npgsql.PostgresException postgres)
            {
                if (postgres.SqlState.StartsWith("08", StringComparison.Ordinal)) return true;
            }
            else if (ex is Npgsql.NpgsqlException)
            {
                return true;
            }

            ex = ex.InnerException;
        }

        return false;
    }

    /// <summary>Registra una venta (HU-04, RF-09). La registran la administradora y las vendedoras; la sede y el usuario salen de la sesión.</summary>
    [HttpPost]
    [Autorizar(Roles.Administradora, Roles.Vendedora)]
    public async Task<IActionResult> RegistrarVenta([FromBody] CrearVentaRequestDto dto)
    {
        var sesion = this.SesionActual();
        if (sesion.IdSede == null)
        {
            return StatusCode(403, new { success = false, message = "NO TIENE PERMISO PARA REALIZAR ESTA ACCIÓN" });
        }

        // La sede y el usuario no se aceptan del cliente web (RNF-04)
        dto.IdSede = sesion.IdSede.Value;
        dto.IdUsuario = sesion.IdUsuario;

        try
        {
            var venta = await _ventaService.RegistrarVentaAsync(dto);
            return Ok(new { success = true, message = "Venta registrada correctamente.", data = venta });
        }
        catch (Exception ex) when (ex is InvalidOperationException or ArgumentException)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
        catch (Exception ex)
        {
            return ErrorInterno(ex, "ERROR AL REGISTRAR VENTA");
        }
    }

    [HttpPut("{id:long}")]
    [Autorizar(Roles.Administradora)]
    public async Task<IActionResult> ActualizarVenta(long id, [FromBody] ActualizarVentaRequestDto dto)
    {
        var sesion = this.SesionActual();
        if (sesion.IdSede == null)
        {
            return StatusCode(403, new { success = false, message = "NO TIENE PERMISO PARA REALIZAR ESTA ACCIÓN" });
        }

        try
        {
            var venta = await _ventaService.ActualizarVentaAsync(id, dto, sesion.IdSede.Value);
            return Ok(new { success = true, message = "Venta actualizada correctamente.", data = venta });
        }
        catch (Exception ex) when (ex is InvalidOperationException or ArgumentException)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
        catch (Exception ex)
        {
            return ErrorInterno(ex, "ERROR AL ACTUALIZAR VENTA");
        }
    }

    [HttpDelete("{id:long}")]
    [Autorizar(Roles.Administradora)]
    public async Task<IActionResult> AnularVenta(long id)
    {
        var sesion = this.SesionActual();
        if (sesion.IdSede == null)
        {
            return StatusCode(403, new { success = false, message = "NO TIENE PERMISO PARA REALIZAR ESTA ACCIÓN" });
        }

        try
        {
            await _ventaService.AnularVentaAsync(id, sesion.IdSede.Value);
            return Ok(new { success = true, message = "Venta anulada correctamente. El historial se conservó." });
        }
        catch (Exception ex) when (ex is InvalidOperationException or ArgumentException)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
        catch (Exception ex)
        {
            return ErrorInterno(ex, "ERROR AL ANULAR VENTA");
        }
    }

    /// <summary>
    /// Historial de ventas de la sede de la usuaria, filtrado y paginado (máximo 100 por página).
    /// RF-18: cada vendedora ve solo las ventas que registró.
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> Listar([FromQuery] FiltroVentasDto filtro)
    {
        var sesion = this.SesionActual();
        if (Roles.EsTienda(sesion.Rol)) filtro.IdSede = sesion.IdSede;
        filtro.IdUsuario = Roles.EsVendedora(sesion.Rol) ? sesion.IdUsuario : null;

        try
        {
            var pagina = await _ventaService.ListarVentasAsync(filtro);
            return Ok(new { success = true, data = pagina.Ventas, total = pagina.Total, pagina = pagina.Pagina, tamano = pagina.Tamano });
        }
        catch (Exception ex)
        {
            return ErrorInterno(ex, "OCURRIÓ UN ERROR INTERNO");
        }
    }

    [HttpGet("{id:long}")]
    public async Task<IActionResult> ObtenerPorId(long id)
    {
        var sesion = this.SesionActual();
        try
        {
            var venta = await _ventaService.ObtenerPorIdAsync(id);
            if (venta == null || (Roles.EsTienda(sesion.Rol) && venta.IdSede != sesion.IdSede))
            {
                return NotFound(new { success = false, message = "VENTA NO ENCONTRADA" });
            }
            return Ok(new { success = true, data = venta });
        }
        catch (Exception ex)
        {
            return ErrorInterno(ex, "OCURRIÓ UN ERROR INTERNO");
        }
    }

    [HttpGet("productos")]
    public async Task<IActionResult> ListarProductos([FromQuery] string? criterio = null)
    {
        try
        {
            var productos = await _ventaService.ListarProductosAsync(criterio);
            if (Roles.EsVendedora(this.SesionActual().Rol))
            {
                // RN-10: la vendedora solo ve el precio de venta (no se guarda: la petición no llama a SaveChanges)
                foreach (var p in productos) p.CostoAdquisicion = null;
            }
            return Ok(new { success = true, data = productos });
        }
        catch (Exception ex)
        {
            return ErrorInterno(ex, "OCURRIÓ UN ERROR INTERNO");
        }
    }
}
