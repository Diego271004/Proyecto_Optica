using SIGEO.Application.DTOs;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Interfaces;

public interface IVentaRepository
{
    Task<Venta> InsertarAsync(Venta venta);
    Task<Venta> RegistrarVentaTransaccionalAsync(Venta venta, List<(long IdProducto, int Cantidad)> deduccionesStock);
    Task<Venta?> ObtenerPorIdAsync(long idVenta);    Task<List<Venta>> ObtenerPorClienteAsync(long idCliente);
    Task<PaginaVentasDto> ListarPaginaAsync(FiltroVentasDto filtro);
    Task ActualizarAsync(Venta venta);
    Task ActualizarVentaTransaccionalAsync(Venta venta, List<DetalleVenta> nuevosDetalles, List<(long IdProducto, int Cambio)> cambiosStock);
    Task AnularVentaTransaccionalAsync(Venta venta, List<(long IdProducto, int Cambio)> cambiosStock, Pedido? pedidoAnulado = null);
}
