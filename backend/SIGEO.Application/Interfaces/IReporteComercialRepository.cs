using SIGEO.Application.DTOs;

namespace SIGEO.Application.Interfaces;

public interface IReporteComercialRepository
{
    Task<ReporteComercialResponseDto> GenerarAsync(
        string tipo,
        DateTime desdeUtc,
        DateTime hastaUtc,
        short? idSede);
}
