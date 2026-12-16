using SIGEO.Application.DTOs;

namespace SIGEO.Application.Interfaces;

public interface IDashboardService
{
    Task<DashboardSedeResponseDto> ObtenerPorSedeAsync(short idSede);
}
