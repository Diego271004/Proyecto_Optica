using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;
using SIGEO.Application.Validation;

namespace SIGEO.Application.Services;

/// <summary>
/// Respaldos (HU-19, RNF-02, RNF-20). Lee registro_respaldo, que escriben los flujos de GitHub Actions,
/// y avisa a la Administradora con la alerta RESPALDO_FALLIDO si un respaldo o simulacro falla o si
/// pasan más de 26 horas sin un respaldo diario correcto (el respaldo es diario: 2 horas de margen).
/// </summary>
public class RespaldoService : IRespaldoService
{
    private const string Exito = "EXITO";
    private const string Fallo = "FALLO";
    private const string Diario = "DIARIO";
    private const int MaxListado = 100;
    private static readonly TimeSpan PlazoRespaldoDiario = TimeSpan.FromHours(26);
    private static readonly TimeSpan RepetirAvisoAusencia = TimeSpan.FromHours(24);

    private readonly IRegistroRespaldoRepository _registros;
    private readonly IMonitorSeguridadService _monitor;

    public RespaldoService(IRegistroRespaldoRepository registros, IMonitorSeguridadService monitor)
    {
        _registros = registros;
        _monitor = monitor;
    }

    public Task<List<RegistroRespaldoDto>> ListarUltimosAsync(int cantidad) =>
        _registros.ListarUltimosAsync(Math.Clamp(cantidad, 1, MaxListado));

    public async Task VerificarAsync(bool vigilarAusencia)
    {
        // Un fallo genera una sola alerta: solo si no hay otra RESPALDO_FALLIDO posterior a ese fallo
        var fallo = await _registros.ObtenerUltimoAsync(null, Fallo);
        if (fallo != null)
        {
            string detalle = string.IsNullOrWhiteSpace(fallo.Detalle) ? string.Empty : $": {Recortar(fallo.Detalle)}";
            await _monitor.RegistrarRespaldoFallidoAsync(
                $"Falló el {Nombre(fallo.Tipo)} del {HoraLima.DesdeUtc(fallo.Fecha):dd/MM/yyyy HH:mm}{detalle}", fallo.Fecha);
        }

        if (!vigilarAusencia) return;

        DateTime ahora = DateTime.UtcNow;
        var ultimoDiario = await _registros.ObtenerUltimoAsync(Diario, Exito);
        if (ultimoDiario != null && ultimoDiario.Fecha >= ahora - PlazoRespaldoDiario) return;

        string desde = ultimoDiario == null
            ? "No hay ningún respaldo diario correcto registrado"
            : $"No hay respaldo diario correcto desde el {HoraLima.DesdeUtc(ultimoDiario.Fecha):dd/MM/yyyy HH:mm}";
        // Mientras siga sin respaldo, se recuerda una vez al día
        await _monitor.RegistrarRespaldoFallidoAsync($"{desde}. Revise el flujo de respaldo en GitHub Actions.",
            ahora - RepetirAvisoAusencia);
    }

    private static string Nombre(string tipo) => tipo switch
    {
        "SIMULACRO" => "simulacro de restauración",
        "RESTAURACION" => "restauración",
        _ => "respaldo diario"
    };

    private static string Recortar(string texto) => texto.Length <= 200 ? texto : texto[..200] + "…";
}
