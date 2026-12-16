namespace SIGEO.Application.Interfaces;

/// <summary>Respuesta guardada para una clave Idempotency-Key. CodigoEstado 0 = la primera petición sigue en curso.</summary>
public sealed record SolicitudIdempotente(Guid Clave, Guid IdUsuario, string Ruta, int CodigoEstado, string Respuesta, DateTime Fecha);

/// <summary>Tabla solicitud_idempotente (RNF-19, RN-15): las claves se eliminan a las 48 horas.</summary>
public interface ISolicitudIdempotenteRepository
{
    /// <summary>Reserva la clave para esta usuaria y ruta. False si ya existía.</summary>
    Task<bool> ReservarAsync(Guid clave, Guid idUsuario, string ruta);

    Task<SolicitudIdempotente?> ObtenerAsync(Guid clave);

    /// <summary>Retoma una reserva en curso que quedó abandonada (sin respuesta antes de la fecha dada).</summary>
    Task<bool> RetomarAbandonadaAsync(Guid clave, DateTime abandonadaAntesUtc);

    Task GuardarRespuestaAsync(Guid clave, int codigoEstado, string respuestaJson);

    /// <summary>Quita la reserva cuando la operación no se completó, para que un reintento pueda hacerla.</summary>
    Task LiberarAsync(Guid clave);
}
