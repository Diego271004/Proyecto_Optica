using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;

namespace SIGEO.Application.Services;

/// <summary>
/// Arma los indicadores del día del panel de la tienda. «Hoy» se calcula en hora de Lima (UTC-5,
/// sin horario de verano).
/// </summary>
public class DashboardService : IDashboardService
{
    private static readonly TimeSpan DesfaseLima = TimeSpan.FromHours(-5);
    private readonly IDashboardRepository _panelRepository;

    public DashboardService(IDashboardRepository panelRepository)
    {
        _panelRepository = panelRepository;
    }

    /// <summary>Límites del día actual de Lima expresados en UTC.</summary>
    public static (DateTime DesdeUtc, DateTime HastaUtc) LimitesDeHoy(DateTime ahoraUtc)
    {
        DateTime ahoraLima = ahoraUtc + DesfaseLima;
        DateTime inicioLima = ahoraLima.Date;
        DateTime desdeUtc = DateTime.SpecifyKind(inicioLima - DesfaseLima, DateTimeKind.Utc);
        return (desdeUtc, desdeUtc.AddDays(1));
    }

    public async Task<DashboardSedeResponseDto> ObtenerPorSedeAsync(short idSede)
    {
        var (desde, hasta) = LimitesDeHoy(DateTime.UtcNow);
        var panel = await _panelRepository.ObtenerPorSedeAsync(idSede, desde, hasta);
        if (panel == null)
        {
            throw new KeyNotFoundException("SEDE NO ENCONTRADA");
        }
        return panel;
    }
}
