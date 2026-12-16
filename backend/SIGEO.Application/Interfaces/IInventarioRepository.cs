using SIGEO.Domain.Entities;

namespace SIGEO.Application.Interfaces;

public interface IInventarioRepository
{
    Task<List<Inventario>> ObtenerPorSedeAsync(short idSede, string? criterio = null);
    Task<List<Inventario>> ObtenerPorProductoAsync(long idProducto);
    Task<Inventario?> ObtenerPorIdAsync(long idInventario);
    Task<Inventario?> ObtenerPorProductoSedeAsync(long idProducto, short idSede);
    Task<Inventario> InsertarAsync(Inventario inventario);
    Task ActualizarAsync(Inventario inventario);
    Task DescontarStockSedeAsync(long idProducto, short idSede, int cantidad);
}
