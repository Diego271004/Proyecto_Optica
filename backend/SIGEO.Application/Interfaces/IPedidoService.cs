using SIGEO.Application.DTOs;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Interfaces;

public interface IPedidoService
{
    Task<Pedido> GenerarPedidoAsync(CrearPedidoRequestDto dto);
    Task<List<Pedido>> ListarPedidosAsync();
    Task<List<VentaPendientePedidoResponseDto>> ListarVentasPendientesDePedidoAsync(short? idSede = null);
    Task<List<LaboratorioOptico>> ListarLaboratoriosAsync();
    Task<LaboratorioOptico> RegistrarLaboratorioAsync(LaboratorioRequestDto dto);
    Task EliminarLaboratorioAsync(int idLaboratorio);
    Task<Pedido?> ObtenerPedidoPorVentaAsync(long idVenta);
    Task<Pedido> ActualizarEstadoAsync(long idPedido, string nuevoEstado, short? idSede);
}
