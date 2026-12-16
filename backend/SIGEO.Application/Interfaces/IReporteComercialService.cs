using SIGEO.Application.DTOs;

namespace SIGEO.Application.Interfaces;

public interface IReporteComercialService
{
    Task<ReporteComercialResponseDto> GenerarAsync(
        string tipo,
        DateTime desde,
        DateTime hasta,
        short? idSede);
}
