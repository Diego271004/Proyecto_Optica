using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;
using SIGEO.Application.Validation;

namespace SIGEO.Application.Services;

public class ReporteComercialService : IReporteComercialService
{
    private static readonly HashSet<string> TiposValidos = new(StringComparer.OrdinalIgnoreCase)
    {
        "ventas-consolidadas",
        "recaudacion-medios",
        "pedidos-laboratorio",
        "saldos-pendientes",
        "ventas-vendedora",
        "productos-vendidos",
        "ingresos-egresos"
    };

    private static readonly TimeSpan DesfaseLima = TimeSpan.FromHours(-5);
    private readonly IReporteComercialRepository _repository;

    public ReporteComercialService(IReporteComercialRepository repository)
    {
        _repository = repository;
    }

    public Task<ReporteComercialResponseDto> GenerarAsync(string tipo, DateTime desde, DateTime hasta, short? idSede)
    {
        Validador.ValidarCondicion(TiposValidos.Contains(tipo), "SELECCIONE UN TIPO DE REPORTE VÁLIDO");
        Validador.ValidarCondicion(desde.Date <= hasta.Date, "LA FECHA DESDE NO PUEDE SER POSTERIOR A LA FECHA HASTA");
        Validador.ValidarCondicion(!(idSede <= 0), "SELECCIONE UNA SEDE VÁLIDA");

        var inicioLima = DateTime.SpecifyKind(desde.Date, DateTimeKind.Unspecified);
        var finLima = DateTime.SpecifyKind(hasta.Date.AddDays(1), DateTimeKind.Unspecified);
        var desdeUtc = DateTime.SpecifyKind(inicioLima - DesfaseLima, DateTimeKind.Utc);
        var hastaUtc = DateTime.SpecifyKind(finLima - DesfaseLima, DateTimeKind.Utc);

        return _repository.GenerarAsync(tipo, desdeUtc, hastaUtc, idSede);
    }
}
