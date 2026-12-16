using Microsoft.Extensions.Logging;
using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;
using SIGEO.Application.Validation;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Services;

/// <summary>
/// Bitácora de seguridad (RNF-21, HU-18). Registra accesos, cambios de cuentas y roles y anulaciones
/// de ventas con fecha, usuaria, IP y resultado; la Administradora la consulta con filtros.
/// </summary>
public class BitacoraSeguridadService : IBitacoraSeguridadService
{
    private const int MaxUsuario = 50;
    private const int MaxDetalle = 250;
    private const int MaxIp = 45;
    private const int LimiteConsulta = 500;
    private const string MensajeRangoNoValido = "RANGO DE FECHAS NO VÁLIDO";

    private readonly IEventoSeguridadRepository _repository;
    private readonly IContextoPeticion _contexto;
    private readonly IMonitorSeguridadService _monitor;
    private readonly ILogger<BitacoraSeguridadService> _logger;

    public BitacoraSeguridadService(
        IEventoSeguridadRepository repository, IContextoPeticion contexto, IMonitorSeguridadService monitor,
        ILogger<BitacoraSeguridadService> logger)
    {
        _repository = repository;
        _contexto = contexto;
        _monitor = monitor;
        _logger = logger;
    }

    /// <summary>
    /// Registrar nunca corta la operación que se audita: el inicio de sesión, el cambio de cuenta o la
    /// anulación ya ocurrieron o deben ocurrir. Si la base o el monitor fallan, el evento completo queda
    /// en el registro del servidor (nivel Error) para reconstruirlo, y la operación sigue.
    /// </summary>
    public async Task RegistrarAsync(NuevoEventoSeguridad nuevo)
    {
        try
        {
            await RegistrarYEvaluarAsync(nuevo);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex,
                "No se pudo guardar el evento de seguridad {Tipo} ({Resultado}) de {Usuario} desde {Ip}: {Detalle}",
                nuevo.Tipo, nuevo.Resultado, nuevo.Usuario ?? _contexto.Sesion?.NombreUsuario, _contexto.Ip, nuevo.Detalle);
        }
    }

    private async Task RegistrarYEvaluarAsync(NuevoEventoSeguridad nuevo)
    {
        var sesion = _contexto.Sesion;
        var evento = new EventoSeguridad
        {
            Fecha = DateTime.UtcNow,
            Tipo = nuevo.Tipo,
            IdUsuario = nuevo.IdUsuario ?? sesion?.IdUsuario,
            Usuario = Recortar(nuevo.Usuario ?? sesion?.NombreUsuario ?? "(sin sesión)", MaxUsuario)!,
            Ip = Recortar(_contexto.Ip, MaxIp)!,
            Resultado = nuevo.Resultado,
            Detalle = Recortar(nuevo.Detalle, MaxDetalle)
        };

        await _repository.InsertarAsync(evento);

        // Cada evento se evalúa al registrarlo: la alerta llega sin esperar una tarea periódica
        await _monitor.EvaluarAsync(evento);
    }

    public async Task<List<EventoSeguridadDto>> ConsultarAsync(FiltroEventoSeguridadDto filtro)
    {
        Validador.ValidarCondicion(
            !(filtro.Desde.HasValue && filtro.Hasta.HasValue && filtro.Desde.Value > filtro.Hasta.Value),
            MensajeRangoNoValido);

        if (!string.IsNullOrWhiteSpace(filtro.Tipo))
        {
            filtro.Tipo = Validador.ValidarOpcion(filtro.Tipo, TipoEventoSeguridad.Todos);
        }

        // Las fechas del filtro llegan en hora de Lima; «hasta» sin hora incluye todo ese día
        var normalizado = new FiltroEventoSeguridadDto
        {
            Desde = filtro.Desde.HasValue ? HoraLima.AUtc(filtro.Desde.Value) : null,
            Hasta = filtro.Hasta.HasValue ? HoraLima.AUtc(FinDelDia(filtro.Hasta.Value)) : null,
            Usuario = string.IsNullOrWhiteSpace(filtro.Usuario) ? null : filtro.Usuario.Trim(),
            Tipo = filtro.Tipo
        };

        return await _repository.ConsultarAsync(normalizado, LimiteConsulta);
    }

    private static DateTime FinDelDia(DateTime fecha) =>
        fecha.TimeOfDay == TimeSpan.Zero ? fecha.Date.AddDays(1).AddTicks(-1) : fecha;

    private static string? Recortar(string? texto, int maximo) =>
        texto is { Length: > 0 } && texto.Length > maximo ? texto[..maximo] : texto;
}
