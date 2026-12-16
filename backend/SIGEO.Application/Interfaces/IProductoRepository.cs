using SIGEO.Domain.Entities;

namespace SIGEO.Application.Interfaces;

public interface IProductoRepository
{
    Task<List<Producto>> ObtenerCatalogoAsync(string? criterio = null);
    Task<List<Producto>> ObtenerTodosAsync(string? criterio = null, string? categoria = null, bool incluirDeBaja = false);
    Task<Producto?> ObtenerPorIdAsync(long idProducto);
    Task<Producto?> ObtenerPorCodigoAsync(string codigo);
    Task<Producto> InsertarAsync(Producto producto);
    Task ActualizarAsync(Producto producto);
    Task DarDeBajaAsync(long idProducto);
    Task DescontarStockAsync(long idProducto, int cantidad);
}
