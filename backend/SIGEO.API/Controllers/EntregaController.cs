using Microsoft.AspNetCore.Mvc;
using SIGEO.API.Security;
using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;

namespace SIGEO.API.Controllers;

[ApiController]
[Autorizar]
[Route("api/[controller]")]
public class EntregaController : ControllerBase
{
    private readonly IEntregaService _entregaService;

    public EntregaController(IEntregaService entregaService)
    {
        _entregaService = entregaService;
    }

    [HttpGet("pedidos-pendientes")]
    public async Task<IActionResult> ListarPedidosPendientes(
        [FromQuery] short? idSede = null,
        [FromQuery] string? estado = null)
    {
        try
        {
            var sesion = this.SesionActual();
            if (Roles.EsTienda(sesion.Rol))
            {
                if (!sesion.IdSede.HasValue)
                {
                    return StatusCode(403, new { success = false, message = "NO TIENE UNA SEDE ASIGNADA" });
                }
                idSede = sesion.IdSede;
            }
            var pedidos = await _entregaService.ListarPedidosParaEntregaAsync(idSede, estado);
            return Ok(new
            {
                success = true,
                data = pedidos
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

    [HttpGet("pedido/{idPedido}")]
    public async Task<IActionResult> ObtenerEntregaPorPedido(long idPedido)
    {
        try
        {
            var entrega = await _entregaService.ObtenerEntregaPorPedidoAsync(idPedido);
            if (entrega == null)
            {
                return NotFound(new
                {
                    success = false,
                    message = "EL PEDIDO AÚN NO HA SIDO ENTREGADO"
                });
            }

            return Ok(new
            {
                success = true,
                data = entrega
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
    [Autorizar(Roles.Administradora, Roles.Vendedora)]
    public async Task<IActionResult> RegistrarEntrega([FromBody] RegistrarEntregaRequestDto dto)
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
            var sesion = this.SesionActual();
            if (Roles.EsTienda(sesion.Rol) && !sesion.IdSede.HasValue)
            {
                return StatusCode(403, new { success = false, message = "NO TIENE UNA SEDE ASIGNADA" });
            }
            dto.IdUsuario = sesion.IdUsuario;
            short? idSede = Roles.EsTienda(sesion.Rol) ? sesion.IdSede : null;
            var entrega = await _entregaService.RegistrarEntregaAsync(dto, idSede);
            return StatusCode(201, new
            {
                success = true,
                message = "Entrega registrada exitosamente. El pedido ha sido marcado como ENTREGADO.",
                data = entrega
            });
        }
        catch (Exception ex) when (ex is InvalidOperationException or ArgumentException)
        {
            // Retorna mensajes oficiales: MSG-15 ("NO SE PUEDE ENTREGAR EL PEDIDO PORQUE TIENE UN SALDO PENDIENTE") o MSG-16 ("EL PEDIDO YA FUE ENTREGADO")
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
