using System.Data.Common;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace SIGEO.API.Middleware;

/// <summary>
/// RNF-04: si se pierde la conexión con la base de datos, la usuaria ve «ERROR DE CONEXIÓN. INTENTE MÁS
/// TARDE» y no un error técnico. Los controladores atrapan sus propias excepciones, así que el fallo se
/// detecta donde ocurre (EF Core) y se marca en la petición; el filtro reemplaza la respuesta de error.
/// </summary>
public static class FalloConexionBaseDatos
{
    public const string Mensaje = "ERROR DE CONEXIÓN. INTENTE MÁS TARDE";
    private const string Marca = "sigeo:fallo-conexion-bd";

    public static bool EsFalloDeConexion(Exception? ex)
    {
        for (; ex != null; ex = ex.InnerException)
        {
            if (ex is Npgsql.NpgsqlException { IsTransient: true } or TimeoutException
                or System.Net.Sockets.SocketException or System.IO.IOException) return true;
        }
        return false;
    }

    internal static void Marcar(IHttpContextAccessor accesor, Exception ex)
    {
        if (EsFalloDeConexion(ex) && accesor.HttpContext is { } http) http.Items[Marca] = true;
    }

    internal static bool EstaMarcada(HttpContext http) => http.Items.ContainsKey(Marca);
}

/// <summary>Marca la petición cuando no se puede abrir la conexión o un comando falla por la conexión.</summary>
public sealed class FalloConexionInterceptor : DbConnectionInterceptor
{
    private readonly IHttpContextAccessor _accesor;

    public FalloConexionInterceptor(IHttpContextAccessor accesor) => _accesor = accesor;

    public override void ConnectionFailed(DbConnection connection, ConnectionErrorEventData eventData) =>
        FalloConexionBaseDatos.Marcar(_accesor, eventData.Exception);

    public override Task ConnectionFailedAsync(
        DbConnection connection, ConnectionErrorEventData eventData, CancellationToken cancellationToken = default)
    {
        FalloConexionBaseDatos.Marcar(_accesor, eventData.Exception);
        return Task.CompletedTask;
    }
}

/// <inheritdoc cref="FalloConexionInterceptor"/>
public sealed class FalloComandoInterceptor : DbCommandInterceptor
{
    private readonly IHttpContextAccessor _accesor;

    public FalloComandoInterceptor(IHttpContextAccessor accesor) => _accesor = accesor;

    public override void CommandFailed(DbCommand command, CommandErrorEventData eventData) =>
        FalloConexionBaseDatos.Marcar(_accesor, eventData.Exception);

    public override Task CommandFailedAsync(
        DbCommand command, CommandErrorEventData eventData, CancellationToken cancellationToken = default)
    {
        FalloConexionBaseDatos.Marcar(_accesor, eventData.Exception);
        return Task.CompletedTask;
    }
}

/// <summary>Cambia cualquier respuesta de error de una petición marcada por 503 con el mensaje de RNF-04.</summary>
public sealed class FalloConexionFiltro : IAsyncAlwaysRunResultFilter
{
    public Task OnResultExecutionAsync(ResultExecutingContext contexto, ResultExecutionDelegate siguiente)
    {
        int? estado = contexto.Result switch
        {
            ObjectResult o => o.StatusCode,
            StatusCodeResult s => s.StatusCode,
            _ => null
        };
        // Con la petición marcada, cualquier error se debe a la conexión: algunos controladores
        // responden 400 con el texto técnico porque EF lo envuelve en InvalidOperationException
        if (estado >= 400 && FalloConexionBaseDatos.EstaMarcada(contexto.HttpContext))
        {
            contexto.Result = new ObjectResult(new { success = false, message = FalloConexionBaseDatos.Mensaje })
            {
                StatusCode = StatusCodes.Status503ServiceUnavailable
            };
        }
        return siguiente();
    }
}
