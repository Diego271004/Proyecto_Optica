using System.Net;
using System.Text.Json;

namespace SIGEO.API.Middleware;

/// <summary>
/// Última red de seguridad de la API (Semana 07): si una excepción llega hasta aquí sin haber
/// sido atendida por un controlador, responde un JSON con la misma forma que el resto de
/// respuestas (<c>success</c> y <c>message</c>) en lugar de una página de error con la traza.
/// Los datos mal formados se responden 400; cualquier otro fallo, 500 con un mensaje genérico
/// (el detalle técnico queda solo en el registro del servidor).
/// </summary>
public sealed class ManejadorErroresMiddleware
{
    private const string MensajeDatosInvalidos = "LOS DATOS ENVIADOS NO TIENEN EL FORMATO ESPERADO. REVISE LA INFORMACIÓN E INTENTE NUEVAMENTE";
    private const string MensajeErrorInterno = "OCURRIÓ UN ERROR INESPERADO. INTENTE NUEVAMENTE O COMUNÍQUESE CON LA ADMINISTRADORA GENERAL";

    private readonly RequestDelegate _siguiente;
    private readonly ILogger<ManejadorErroresMiddleware> _logger;

    public ManejadorErroresMiddleware(RequestDelegate siguiente, ILogger<ManejadorErroresMiddleware> logger)
    {
        _siguiente = siguiente;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext contexto)
    {
        try
        {
            await _siguiente(contexto);
        }
        catch (Exception ex) when (!contexto.Response.HasStarted)
        {
            await ResponderAsync(contexto, ex);
        }
    }

    private async Task ResponderAsync(HttpContext contexto, Exception ex)
    {
        var (estado, mensaje) = ClasificarError(ex);
        if (estado is HttpStatusCode.InternalServerError or HttpStatusCode.ServiceUnavailable)
        {
            _logger.LogError(ex, "Error no controlado en {Metodo} {Ruta}", contexto.Request.Method, contexto.Request.Path);
        }

        contexto.Response.Clear();
        contexto.Response.StatusCode = (int)estado;
        contexto.Response.ContentType = "application/json; charset=utf-8";
        await contexto.Response.WriteAsync(JsonSerializer.Serialize(new { success = false, message = mensaje }));
    }

    private static (HttpStatusCode Estado, string Mensaje) ClasificarError(Exception ex)
    {
        // RNF-04: va primero porque EF envuelve los fallos de conexión en InvalidOperationException
        if (FalloConexionBaseDatos.EsFalloDeConexion(ex)) return (HttpStatusCode.ServiceUnavailable, FalloConexionBaseDatos.Mensaje);
        return ex switch
        {
            ArgumentException => (HttpStatusCode.BadRequest, ex.Message),
            InvalidOperationException => (HttpStatusCode.BadRequest, ex.Message),
            KeyNotFoundException => (HttpStatusCode.NotFound, ex.Message),
            BadHttpRequestException or JsonException => (HttpStatusCode.BadRequest, MensajeDatosInvalidos),
            _ => (HttpStatusCode.InternalServerError, MensajeErrorInterno)
        };
    }
}
