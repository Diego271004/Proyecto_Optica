using Microsoft.AspNetCore.Mvc;
using SIGEO.API.Security;
using SIGEO.Application.Interfaces;

namespace SIGEO.API.Controllers;

/// <summary>
/// Panel de inicio de la tienda (sede única): lo consultan la administradora y las vendedoras
/// de su propia sede.
/// </summary>
[ApiController]
[Route("api/panel")] // la ruta pública se mantiene: el frontend usa /api/panel
[Autorizar]
public class DashboardController : ControllerBase
{
    private readonly IDashboardService _panelService;

    public DashboardController(IDashboardService panelService)
    {
        _panelService = panelService;
    }

    [HttpGet("sede/{idSede:int}")]
    public async Task<IActionResult> PorSede(int idSede)
    {
        var sesion = this.SesionActual();

        // Cada usuaria ve solo el panel de su propia sede (RNF-04)
        if (Roles.EsTienda(sesion.Rol) && sesion.IdSede != idSede)
        {
            return StatusCode(403, new { success = false, message = "NO TIENE PERMISO PARA REALIZAR ESTA ACCIÓN" });
        }

        try
        {
            var data = await _panelService.ObtenerPorSedeAsync((short)idSede);
            // RF-33: las ventas por vendedora son solo para la Administradora General
            if (Roles.EsVendedora(sesion.Rol))
            {
                data.VentasHoyPorVendedora = new();
            }
            return Ok(new { success = true, data });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { success = false, message = ex.Message });
        }
        catch (Exception ex) when (EsErrorDeConexion(ex))
        {
            return StatusCode(503, new { success = false, message = "ERROR DE CONEXIÓN. INTENTE MÁS TARDE" });
        }
    }

    private static bool EsErrorDeConexion(Exception ex) =>
        ex is Npgsql.NpgsqlException || ex.InnerException is Npgsql.NpgsqlException || ex is TimeoutException;
}
