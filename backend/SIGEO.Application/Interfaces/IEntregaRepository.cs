using SIGEO.Domain.Entities;

namespace SIGEO.Application.Interfaces;

public interface IEntregaRepository
{
    Task<Entrega> InsertarAsync(Entrega entrega);
    Task<Entrega?> ObtenerPorIdAsync(long idEntrega);
    Task<Entrega?> ObtenerPorPedidoAsync(long idPedido);
    Task<List<Entrega>> ObtenerTodasAsync(short? idSede = null);
}
