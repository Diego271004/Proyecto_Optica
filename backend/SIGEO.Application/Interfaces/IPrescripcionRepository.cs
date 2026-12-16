using SIGEO.Domain.Entities;

namespace SIGEO.Application.Interfaces;

public interface IPrescripcionRepository
{
    Task<Prescripcion> InsertarAsync(Prescripcion prescripcion);
    Task<List<Prescripcion>> ObtenerPorClienteAsync(long idCliente);
    Task<Prescripcion?> ObtenerPorIdAsync(long idPrescripcion);
}
