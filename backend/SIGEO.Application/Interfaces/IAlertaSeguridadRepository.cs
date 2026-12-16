using SIGEO.Application.DTOs;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Interfaces;

public interface IAlertaSeguridadRepository
{
    /// <summary>
    /// Ejecuta la acción con un bloqueo de la base por patrón, para que dos instancias de la API
    /// no creen dos alertas del mismo patrón al mismo tiempo.
    /// </summary>
    Task<T> EnBloqueoAsync<T>(string clave, Func<Task<T>> accion);

    /// <summary>Alerta NUEVA del mismo tipo y usuaria detectada desde la fecha indicada.</summary>
    Task<AlertaSeguridad?> ObtenerAbiertaDesdeAsync(string tipo, Guid? idUsuarioAfectado, DateTime desdeUtc);

    Task<long> InsertarAsync(AlertaSeguridad alerta);

    /// <summary>Fecha de la alerta más reciente de ese tipo, revisada o no.</summary>
    Task<DateTime?> ObtenerFechaUltimaAsync(string tipo);
    Task ActualizarDescripcionAsync(long idAlerta, string descripcion);
    Task<bool> MarcarRevisadaAsync(long idAlerta, Guid idRevisadaPor, DateTime fechaUtc);
    Task<List<AlertaSeguridadDto>> ListarAsync(string? estado, int limite);
}
