using SIGEO.Application.DTOs;

namespace SIGEO.Application.Interfaces;

/// <summary>
/// Respaldos (HU-19). El respaldo y el simulacro los hace GitHub Actions y dejan su resultado en
/// registro_respaldo; la API los muestra y avisa si un respaldo falla o deja de hacerse.
/// </summary>
public interface IRespaldoService
{
    Task<List<RegistroRespaldoDto>> ListarUltimosAsync(int cantidad);

    /// <summary>
    /// Revisa registro_respaldo y crea la alerta RESPALDO_FALLIDO si hay un fallo sin alerta o, cuando
    /// <paramref name="vigilarAusencia"/> es true, si no hay un respaldo diario correcto en las últimas 26 horas.
    /// </summary>
    Task VerificarAsync(bool vigilarAusencia);
}

public interface IRegistroRespaldoRepository
{
    Task<List<RegistroRespaldoDto>> ListarUltimosAsync(int cantidad);
    Task<RegistroRespaldoDto?> ObtenerUltimoAsync(string? tipo, string resultado);
}
