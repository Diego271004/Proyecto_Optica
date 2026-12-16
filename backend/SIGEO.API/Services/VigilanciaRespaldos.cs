using SIGEO.Application.Interfaces;

namespace SIGEO.API.Services;

/// <summary>
/// Revisa registro_respaldo cada 30 minutos (HU-19). Corre en las dos instancias; el bloqueo de la
/// alerta evita que se cree dos veces. La ausencia de respaldo diario se vigila según
/// Respaldos:VigilarAusencia (por defecto, fuera de Development).
/// </summary>
public sealed class VigilanciaRespaldos : BackgroundService
{
    private static readonly TimeSpan Intervalo = TimeSpan.FromMinutes(30);
    private static readonly TimeSpan EsperaInicial = TimeSpan.FromMinutes(1);

    private readonly IServiceScopeFactory _scopes;
    private readonly ILogger<VigilanciaRespaldos> _logger;
    private readonly bool _vigilarAusencia;

    public VigilanciaRespaldos(
        IServiceScopeFactory scopes, ILogger<VigilanciaRespaldos> logger, IConfiguration config, IHostEnvironment entorno)
    {
        _scopes = scopes;
        _logger = logger;
        _vigilarAusencia = config.GetValue("Respaldos:VigilarAusencia", !entorno.IsDevelopment());
    }

    protected override async Task ExecuteAsync(CancellationToken detener)
    {
        try
        {
            await Task.Delay(EsperaInicial, detener);
            using var reloj = new PeriodicTimer(Intervalo);
            do
            {
                try
                {
                    using var scope = _scopes.CreateScope();
                    await scope.ServiceProvider.GetRequiredService<IRespaldoService>().VerificarAsync(_vigilarAusencia);
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    _logger.LogError(ex, "No se pudo revisar el registro de respaldos");
                }
            } while (await reloj.WaitForNextTickAsync(detener));
        }
        catch (OperationCanceledException)
        {
            // La API se está deteniendo
        }
    }
}
