using Microsoft.AspNetCore.Mvc;
using SIGEO.API.Security;
using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;

namespace SIGEO.API.Controllers;

[ApiController]
[Autorizar]
[Route("api/[controller]")]
public class PedidoController : ControllerBase
{
    private readonly IPedidoService _pedidoService;
    private readonly ILogger<PedidoController> _logger;

    public PedidoController(IPedidoService pedidoService, ILogger<PedidoController> logger)
    {
        _pedidoService = pedidoService;
        _logger = logger;
    }

    [HttpPost]
    [Autorizar(Roles.Administradora, Roles.Vendedora)]
    public async Task<IActionResult> GenerarPedido([FromBody] CrearPedidoRequestDto dto)
    {
        try
        {
            var pedido = await _pedidoService.GenerarPedidoAsync(dto);
            return Ok(new
            {
                success = true,
                message = "Pedido a laboratorio generado correctamente.",
                data = pedido
            });
        }
        catch (Exception ex) when (ex is InvalidOperationException or ArgumentException)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error inesperado al generar un pedido para la venta {IdVenta}", dto.IdVenta);
            return StatusCode(500, new { success = false, message = "ERROR AL GENERAR PEDIDO" });
        }
    }

    [HttpGet("venta/{idVenta:long}")]
    public async Task<IActionResult> ObtenerPorVenta(long idVenta)
    {
        try
        {
            var pedido = await _pedidoService.ObtenerPedidoPorVentaAsync(idVenta);
            return Ok(new { success = true, data = pedido });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { success = false, message = "ERROR AL OBTENER PEDIDO" });
        }
    }

    [HttpGet]
    public async Task<IActionResult> ListarPedidos()
    {
        try
        {
            var pedidos = await _pedidoService.ListarPedidosAsync();
            return Ok(new { success = true, data = pedidos });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { success = false, message = "Ocurrió un error interno." });
        }
    }

    [HttpGet("ventas-pendientes")]
    public async Task<IActionResult> ListarVentasPendientesDePedido()
    {
        try
        {
            var sesion = this.SesionActual();
            if (Roles.EsTienda(sesion.Rol) && !sesion.IdSede.HasValue)
            {
                return StatusCode(403, new { success = false, message = "NO TIENE UNA SEDE ASIGNADA" });
            }

            short? idSede = sesion.Rol == Roles.Administradora ? null : sesion.IdSede;
            var ventas = await _pedidoService.ListarVentasPendientesDePedidoAsync(idSede);
            return Ok(new { success = true, data = ventas });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error al listar ventas pendientes de pedido");
            return StatusCode(500, new { success = false, message = "NO SE PUDIERON CARGAR LAS VENTAS PENDIENTES DE PEDIDO" });
        }
    }

    [HttpGet("laboratorios")]
    public async Task<IActionResult> ListarLaboratorios()
    {
        try
        {
            var laboratorios = await _pedidoService.ListarLaboratoriosAsync();
            return Ok(new { success = true, data = laboratorios });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { success = false, message = "Ocurrió un error interno." });
        }
    }

    [HttpPost("laboratorios")]
    [Autorizar(Roles.Administradora, Roles.Vendedora)]
    public async Task<IActionResult> RegistrarLaboratorio([FromBody] LaboratorioRequestDto dto)
    {
        if (!ModelState.IsValid)
        {
            var mensaje = ModelState.Values.SelectMany(v => v.Errors).FirstOrDefault()?.ErrorMessage;
            return BadRequest(new { success = false, message = mensaje ?? "COMPLETE LOS CAMPOS OBLIGATORIOS" });
        }

        try
        {
            var laboratorio = await _pedidoService.RegistrarLaboratorioAsync(dto);
            return Ok(new { success = true, message = "Laboratorio agregado.", data = laboratorio });
        }
        catch (Exception ex) when (ex is InvalidOperationException or ArgumentException)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error al registrar laboratorio");
            return StatusCode(500, new { success = false, message = "NO SE PUDO REGISTRAR EL LABORATORIO" });
        }
    }

    [HttpDelete("laboratorios/{idLaboratorio:int}")]
    [Autorizar(Roles.Administradora, Roles.Vendedora)]
    public async Task<IActionResult> EliminarLaboratorio(int idLaboratorio)
    {
        try
        {
            await _pedidoService.EliminarLaboratorioAsync(idLaboratorio);
            return Ok(new { success = true, message = "Laboratorio eliminado de la lista." });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { success = false, message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error al eliminar laboratorio {IdLaboratorio}", idLaboratorio);
            return StatusCode(500, new { success = false, message = "NO SE PUDO ELIMINAR EL LABORATORIO" });
        }
    }

    [HttpPut("{idPedido:long}/estado")]
    [Autorizar(Roles.Administradora, Roles.Vendedora)]
    public async Task<IActionResult> ActualizarEstado(long idPedido, [FromBody] ActualizarEstadoPedidoRequestDto dto)
    {
        try
        {
            var sesion = this.SesionActual();
            if (Roles.EsTienda(sesion.Rol) && !sesion.IdSede.HasValue)
            {
                return StatusCode(403, new { success = false, message = "NO TIENE UNA SEDE ASIGNADA" });
            }
            short? idSede = sesion.Rol == Roles.Administradora ? null : sesion.IdSede;
            var pedido = await _pedidoService.ActualizarEstadoAsync(idPedido, dto.Estado, idSede);
            return Ok(new
            {
                success = true,
                message = $"El pedido ahora está {pedido.Estado}.",
                data = pedido
            });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { success = false, message = ex.Message });
        }
        catch (Exception ex) when (ex is InvalidOperationException or ArgumentException)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error al actualizar estado del pedido {IdPedido}", idPedido);
            return StatusCode(500, new { success = false, message = "NO SE PUDO ACTUALIZAR EL ESTADO DEL PEDIDO" });
        }
    }
}
