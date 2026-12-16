using SIGEO.Domain.Entities;
using SIGEO.Application.DTOs;

namespace SIGEO.Application.Interfaces;

public interface IPedidoRepository
{
    Task<Pedido> InsertarAsync(Pedido pedido);
    Task<Pedido?> ObtenerPorIdAsync(long idPedido);
    Task<Pedido?> ObtenerPorVentaAsync(long idVenta);
    Task<List<Pedido>> ObtenerPorClienteAsync(long idCliente);
    Task<List<Pedido>> ObtenerTodosAsync();
    Task<List<VentaPendientePedidoResponseDto>> ObtenerVentasPendientesDePedidoAsync(short? idSede = null);
    Task<List<PedidoParaEntregaResponseDto>> ListarParaEntregaAsync(short? idSede = null, string? estado = null);
    Task ActualizarAsync(Pedido pedido);
}
