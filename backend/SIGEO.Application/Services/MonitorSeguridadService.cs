using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;
using SIGEO.Application.Validation;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Services;

/// <summary>
/// Monitor de seguridad (RNF-21, HU-18). Evalúa cada evento al registrarlo:
/// 10 o más inicios fallidos en 5 minutos; 5 o más accesos denegados de una usuaria en 5 minutos;
/// inicio de sesión fuera de 9:00–20:00 (hora de Lima). Un evento del mismo patrón dentro de
/// 15 minutos se suma a la alerta abierta en vez de crear otra.
/// </summary>
public class MonitorSeguridadService : IMonitorSeguridadService
{
    private const int UmbralIntentosFallidos = 10;
    private const int UmbralAccesosDenegados = 5;
    private static readonly TimeSpan VentanaDeteccion = TimeSpan.FromMinutes(5);
    private static readonly TimeSpan VentanaAgrupacion = TimeSpan.FromMinutes(15);
    private static readonly TimeSpan InicioHorario = TimeSpan.FromHours(9);
    private static readonly TimeSpan FinHorario = TimeSpan.FromHours(20);
    private const int LimiteListado = 200;
    private const string MensajeNoEncontrada = "ALERTA NO ENCONTRADA";

    private readonly IEventoSeguridadRepository _eventos;
    private readonly IAlertaSeguridadRepository _alertas;
    private readonly INotificadorSeguridad _notificador;

    public MonitorSeguridadService(
        IEventoSeguridadRepository eventos, IAlertaSeguridadRepository alertas, INotificadorSeguridad notificador)
    {
        _eventos = eventos;
        _alertas = alertas;
        _notificador = notificador;
    }

    // Una regla: qué patrón genera, a quién afecta y cómo se describe según los eventos desde una fecha
    private sealed record Regla(string TipoAlerta, Guid? Afectada, Func<DateTime, Task<string?>> Describir);

    public async Task EvaluarAsync(EventoSeguridad evento)
    {
        var regla = ReglaPara(evento);
        if (regla == null) return;

        string? descripcion = await regla.Describir(evento.Fecha - VentanaDeteccion);
        if (descripcion == null) return;

        var alerta = await _alertas.EnBloqueoAsync($"alerta:{regla.TipoAlerta}:{regla.Afectada}",
            () => CrearOAgruparAsync(regla, evento, descripcion));

        // El aviso en tiempo real es un extra: si SignalR falla, la alerta ya está guardada y la
        // pantalla la trae en su consulta de cada 60 s. No debe romper el inicio de sesión ni la operación.
        try
        {
            await _notificador.NotificarAsync(alerta);
        }
        catch (Exception)
        {
            // Sin aviso inmediato; la consulta periódica de la pantalla lo cubre
        }
    }

    private Regla? ReglaPara(EventoSeguridad e) => e.Tipo switch
    {
        TipoEventoSeguridad.LoginFallido => new Regla(TipoAlertaSeguridad.IntentosFallidos, null,
            async desde =>
            {
                int n = await _eventos.ContarAsync(TipoEventoSeguridad.LoginFallido, null, desde);
                return n >= UmbralIntentosFallidos ? $"{n} inicios de sesión fallidos en 5 minutos (último: {e.Usuario})" : null;
            }),
        TipoEventoSeguridad.AccesoDenegado when e.IdUsuario.HasValue => new Regla(TipoAlertaSeguridad.AccesosDenegados, e.IdUsuario,
            async desde =>
            {
                int n = await _eventos.ContarAsync(TipoEventoSeguridad.AccesoDenegado, e.IdUsuario, desde);
                return n >= UmbralAccesosDenegados ? $"{n} accesos denegados de {e.Usuario} en 5 minutos" : null;
            }),
        TipoEventoSeguridad.LoginOk when FueraDeHorario(e.Fecha) => new Regla(TipoAlertaSeguridad.FueraDeHorario, e.IdUsuario,
            _ => Task.FromResult<string?>(
                $"Inicio de sesión de {e.Usuario} fuera del horario de 9:00 a 20:00 (a las {HoraLima.DesdeUtc(e.Fecha):HH:mm})")),
        _ => null
    };

    private static bool FueraDeHorario(DateTime fechaUtc)
    {
        var hora = HoraLima.DesdeUtc(fechaUtc).TimeOfDay;
        return hora < InicioHorario || hora >= FinHorario;
    }

    /// <summary>Si hay una alerta NUEVA del mismo patrón en los últimos 15 minutos, se actualiza; si no, se crea.</summary>
    private async Task<AlertaSeguridadDto> CrearOAgruparAsync(Regla regla, EventoSeguridad evento, string descripcion)
    {
        var abierta = await _alertas.ObtenerAbiertaDesdeAsync(regla.TipoAlerta, regla.Afectada, evento.Fecha - VentanaAgrupacion);
        if (abierta != null)
        {
            // Los eventos sumados se cuentan desde el inicio de la ventana que abrió la alerta
            abierta.Descripcion = await regla.Describir(abierta.Fecha - VentanaDeteccion) ?? descripcion;
            await _alertas.ActualizarDescripcionAsync(abierta.IdAlerta, abierta.Descripcion);
            return ADto(abierta, evento);
        }

        var nueva = new AlertaSeguridad
        {
            Fecha = evento.Fecha,
            Tipo = regla.TipoAlerta,
            Descripcion = descripcion,
            Estado = EstadoAlertaSeguridad.Nueva,
            IdUsuarioAfectado = regla.Afectada
        };
        nueva.IdAlerta = await _alertas.InsertarAsync(nueva);
        return ADto(nueva, evento);
    }

    private static AlertaSeguridadDto ADto(AlertaSeguridad a, EventoSeguridad evento) => new()
    {
        IdAlerta = a.IdAlerta, Fecha = a.Fecha, Tipo = a.Tipo, Descripcion = a.Descripcion, Estado = a.Estado,
        UsuarioAfectado = a.IdUsuarioAfectado.HasValue ? evento.Usuario : null
    };

    public async Task<bool> RegistrarRespaldoFallidoAsync(string descripcion, DateTime desdeUtc)
    {
        var alerta = await _alertas.EnBloqueoAsync($"alerta:{TipoAlertaSeguridad.RespaldoFallido}", async () =>
        {
            var ultima = await _alertas.ObtenerFechaUltimaAsync(TipoAlertaSeguridad.RespaldoFallido);
            if (ultima.HasValue && ultima.Value >= desdeUtc) return null;

            var nueva = new AlertaSeguridad
            {
                Fecha = DateTime.UtcNow,
                Tipo = TipoAlertaSeguridad.RespaldoFallido,
                Descripcion = descripcion,
                Estado = EstadoAlertaSeguridad.Nueva
            };
            nueva.IdAlerta = await _alertas.InsertarAsync(nueva);
            return new AlertaSeguridadDto
            {
                IdAlerta = nueva.IdAlerta, Fecha = nueva.Fecha, Tipo = nueva.Tipo,
                Descripcion = nueva.Descripcion, Estado = nueva.Estado
            };
        });
        if (alerta == null) return false;

        try
        {
            await _notificador.NotificarAsync(alerta);
        }
        catch (Exception)
        {
            // La pantalla la trae en su consulta periódica
        }
        return true;
    }

    public Task<List<AlertaSeguridadDto>> ListarAlertasAsync(string? estado)
    {
        string? filtro = string.IsNullOrWhiteSpace(estado)
            ? null
            : Validador.ValidarOpcion(estado, new[] { EstadoAlertaSeguridad.Nueva, EstadoAlertaSeguridad.Revisada });
        return _alertas.ListarAsync(filtro, LimiteListado);
    }

    public async Task MarcarRevisadaAsync(long idAlerta, Guid idUsuario)
    {
        if (!await _alertas.MarcarRevisadaAsync(idAlerta, idUsuario, DateTime.UtcNow))
        {
            throw new KeyNotFoundException(MensajeNoEncontrada);
        }
    }
}
