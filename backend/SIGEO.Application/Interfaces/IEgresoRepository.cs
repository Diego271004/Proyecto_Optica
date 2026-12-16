using SIGEO.Domain.Entities;

namespace SIGEO.Application.Interfaces;

public interface IEgresoRepository
{
    Task<Egreso> InsertarAsync(Egreso egreso);
    Task<List<Egreso>> ListarAsync(short? idSede, DateTime? desde, DateTime? hasta, string? categoria);
}
