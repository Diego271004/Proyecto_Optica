using SIGEO.Domain.Entities;

namespace SIGEO.Application.Interfaces;

public interface IPagoRepository
{
    Task<Pago> InsertarAsync(Pago pago);
    Task<List<Pago>> ObtenerPorVentaAsync(long idVenta);
    Task<decimal> ObtenerTotalPagadoPorVentaAsync(long idVenta);
}
