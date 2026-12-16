namespace SIGEO.Application.Interfaces;

/// <summary>Datos de la sesión activa asociada a un token (RF-32, RNF-04).</summary>
public sealed record SesionActiva(
    Guid IdUsuario,
    string NombreUsuario,
    string Rol,
    short? IdSede,
    DateTime ExpiraUtc);

/// <summary>
/// Almacén de sesiones: el token entregado en el login debe poder validarse en cada petición,
/// en cualquiera de las dos instancias de la API (RNF-08, RNF-19).
/// </summary>
public interface ISesionStore
{
    Task<string> CrearAsync(Guid idUsuario, string nombreUsuario, string rol, short? idSede);
    Task<SesionActiva?> ObtenerAsync(string? token);
    Task RevocarAsync(string? token);
    Task RevocarUsuarioAsync(Guid idUsuario);

    /// <summary>Revoca todas las sesiones abiertas salvo la del token indicado. Devuelve cuántas cerró.</summary>
    Task<int> RevocarTodasAsync(string? exceptoToken);
}

/// <summary>Tabla sesion: guarda solo el hash SHA-256 del token, nunca el token.</summary>
public interface ISesionRepository
{
    Task InsertarAsync(string tokenHash, Guid idUsuario, DateTime expiraUtc, string? ip);

    /// <summary>Sesión no revocada, no vencida y de una cuenta activa; nula en otro caso.</summary>
    Task<SesionActiva?> ObtenerVigenteAsync(string tokenHash);

    Task RevocarAsync(string tokenHash);
    Task RevocarUsuarioAsync(Guid idUsuario);
    Task<int> RevocarTodasAsync(string? exceptoTokenHash);
}
