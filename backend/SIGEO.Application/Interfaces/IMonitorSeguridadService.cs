using SIGEO.Application.DTOs;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Interfaces;

/// <summary>Detección de patrones sospechosos en la bitácora y alertas para la Administradora (RNF-21).</summary>
public interface IMonitorSeguridadService
{
    Task EvaluarAsync(EventoSeguridad evento);
    Task<List<AlertaSeguridadDto>> ListarAlertasAsync(string? estado);
    Task MarcarRevisadaAsync(long idAlerta, Guid idUsuario);

    /// <summary>
    /// Crea la alerta RESPALDO_FALLIDO salvo que ya exista una desde <paramref name="desdeUtc"/>.
    /// Devuelve true si la creó. Varias instancias pueden llamarlo a la vez: solo una la crea.
    /// </summary>
    Task<bool> RegistrarRespaldoFallidoAsync(string descripcion, DateTime desdeUtc);
}

/// <summary>Aviso de alertas de seguridad a la pantalla (Observer); el servicio no conoce SignalR.</summary>
public interface INotificadorSeguridad
{
    Task NotificarAsync(AlertaSeguridadDto alerta);
}
