using SIGEO.Application.DTOs;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Interfaces;

public interface IProductoService
{
    Task<List<Producto>> ListarProductosAsync(string? criterio = null, string? categoria = null, bool incluirDeBaja = false);
    Task<Producto?> ObtenerPorIdAsync(long idProducto);
    Task<Producto> RegistrarProductoAsync(CrearProductoRequestDto dto);
    Task<Producto> ActualizarProductoAsync(long idProducto, ActualizarProductoRequestDto dto);
    Task DarDeBajaAsync(long idProducto);
}
