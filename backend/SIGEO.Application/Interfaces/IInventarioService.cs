using SIGEO.Application.DTOs;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Interfaces;

public interface IInventarioService
{
    Task<List<InventarioResponseDto>> ListarPorSedeAsync(short idSede, string? criterio = null);
    Task<Inventario> ActualizarStockMinimoAsync(ActualizarStockMinimoRequestDto dto);
    Task<Inventario> AjustarStockAsync(AjustarStockRequestDto dto);
    Task<Inventario> AgregarStockAsync(AgregarStockRequestDto dto);
    Task DescontarStockVentaAsync(long idProducto, short idSede, int cantidad);

    /// <summary>RF-24: genera, actualiza o cierra la alerta de stock de los productos que cambiaron por una venta.</summary>
    Task EvaluarAlertasAsync(IEnumerable<long> idsProducto, short idSede);
}
