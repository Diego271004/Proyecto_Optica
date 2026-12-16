using SIGEO.Application.DTOs;

namespace SIGEO.Application.Interfaces;

public interface IDashboardRepository
{
    Task<DashboardSedeResponseDto?> ObtenerPorSedeAsync(short idSede, DateTime desdeUtc, DateTime hastaUtc);
}
