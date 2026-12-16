using SIGEO.Application.DTOs;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Interfaces;

public interface IPagoService
{
    Task<Pago> RegistrarPagoAsync(RegistrarPagoRequestDto dto);
    Task<List<Pago>> ObtenerPagosPorVentaAsync(long idVenta);
}
