using SIGEO.Application.DTOs;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Interfaces;

public interface IVentaService
{
    Task<Venta> RegistrarVentaAsync(CrearVentaRequestDto dto);
    Task<Venta> ActualizarVentaAsync(long idVenta, ActualizarVentaRequestDto dto, short idSede);
    Task AnularVentaAsync(long idVenta, short idSede);
    Task<Venta?> ObtenerPorIdAsync(long idVenta);
    Task<PaginaVentasDto> ListarVentasAsync(FiltroVentasDto filtro);
    Task<List<Producto>> ListarProductosAsync(string? criterio = null);
}
