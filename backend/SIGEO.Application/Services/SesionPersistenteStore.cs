using System.Collections.Concurrent;
using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.DependencyInjection;
using SIGEO.Application.Interfaces;

namespace SIGEO.Application.Services;

/// <summary>
/// Sesiones guardadas en la tabla sesion (RNF-08, RNF-19): sobreviven a un reinicio y valen en las dos
/// instancias de la API. El token es un valor aleatorio de 256 bits; en la base solo queda su SHA-256.
/// Singleton con una caché de 60 segundos para no consultar la base en cada petición; por eso una
/// revocación hecha en la otra instancia tarda como máximo 60 segundos en verse aquí.
/// </summary>
public class SesionPersistenteStore : ISesionStore
{
    private static readonly TimeSpan Duracion = TimeSpan.FromHours(8);
    private static readonly TimeSpan VigenciaCache = TimeSpan.FromSeconds(60);
    private const int MaxEntradasCache = 5000;

    private readonly IServiceScopeFactory _scopes;
    private readonly ConcurrentDictionary<string, (SesionActiva Sesion, DateTime ValidaHasta)> _cache = new();

    public SesionPersistenteStore(IServiceScopeFactory scopes)
    {
        _scopes = scopes;
    }

    public async Task<string> CrearAsync(Guid idUsuario, string nombreUsuario, string rol, short? idSede)
    {
        string token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32)).ToLowerInvariant();
        string hash = Hash(token);
        var expira = DateTime.UtcNow.Add(Duracion);

        await using (var scope = _scopes.CreateAsyncScope())
        {
            var ip = scope.ServiceProvider.GetService<IContextoPeticion>()?.Ip;
            await scope.ServiceProvider.GetRequiredService<ISesionRepository>().InsertarAsync(hash, idUsuario, expira, ip);
        }

        Guardar(hash, new SesionActiva(idUsuario, nombreUsuario, rol, idSede, expira));
        return token;
    }

    public async Task<SesionActiva?> ObtenerAsync(string? token)
    {
        if (string.IsNullOrWhiteSpace(token)) return null;
        string hash = Hash(token);
        var ahora = DateTime.UtcNow;

        if (_cache.TryGetValue(hash, out var entrada) && entrada.ValidaHasta > ahora)
        {
            return entrada.Sesion.ExpiraUtc > ahora ? entrada.Sesion : null;
        }

        var sesion = await UsarRepositorioAsync(r => r.ObtenerVigenteAsync(hash));
        if (sesion == null)
        {
            _cache.TryRemove(hash, out _);
            return null;
        }

        Guardar(hash, sesion);
        return sesion;
    }

    public async Task RevocarAsync(string? token)
    {
        if (string.IsNullOrWhiteSpace(token)) return;
        string hash = Hash(token);
        _cache.TryRemove(hash, out _);
        await UsarRepositorioAsync(async r => { await r.RevocarAsync(hash); return 0; });
    }

    public async Task RevocarUsuarioAsync(Guid idUsuario)
    {
        foreach (var (hash, entrada) in _cache)
        {
            if (entrada.Sesion.IdUsuario == idUsuario) _cache.TryRemove(hash, out _);
        }
        await UsarRepositorioAsync(async r => { await r.RevocarUsuarioAsync(idUsuario); return 0; });
    }

    public async Task<int> RevocarTodasAsync(string? exceptoToken)
    {
        string? excepto = string.IsNullOrWhiteSpace(exceptoToken) ? null : Hash(exceptoToken);
        foreach (var hash in _cache.Keys)
        {
            if (hash != excepto) _cache.TryRemove(hash, out _);
        }
        return await UsarRepositorioAsync(r => r.RevocarTodasAsync(excepto));
    }

    private void Guardar(string hash, SesionActiva sesion)
    {
        if (_cache.Count >= MaxEntradasCache) _cache.Clear(); // límite de memoria: se recarga desde la base
        _cache[hash] = (sesion, DateTime.UtcNow.Add(VigenciaCache));
    }

    private async Task<T> UsarRepositorioAsync<T>(Func<ISesionRepository, Task<T>> accion)
    {
        await using var scope = _scopes.CreateAsyncScope();
        return await accion(scope.ServiceProvider.GetRequiredService<ISesionRepository>());
    }

    private static string Hash(string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token))).ToLowerInvariant();
}
