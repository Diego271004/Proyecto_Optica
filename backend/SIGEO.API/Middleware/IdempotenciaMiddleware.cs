using System.Text;
using System.Text.Json;
using SIGEO.API.Security;
using SIGEO.Application.Interfaces;

namespace SIGEO.API.Middleware;

/// <summary>
/// Idempotencia de las operaciones que registran datos (RNF-19, RN-15; SDD 4.8.9). El formulario genera
/// una sola vez la cabecera Idempotency-Key (UUID). Si la misma petición llega otra vez —por un reintento
/// o por la conmutación a la otra instancia— se devuelve la respuesta guardada sin repetir la operación.
/// <list type="bullet">
/// <item>Primera vez: se reserva la clave (INSERT … ON CONFLICT), se ejecuta y se guarda la respuesta 2xx.</item>
/// <item>Si la operación no termina bien (4xx, 5xx o excepción) se libera la clave: el reintento la vuelve a intentar.</item>
/// <item>Si la primera petición sigue en curso: 409 SOLICITUD EN PROCESO.</item>
/// </list>
/// Sin cabecera, la petición sigue igual que antes.
/// </summary>
public sealed class IdempotenciaMiddleware
{
    public const string Cabecera = "Idempotency-Key";
    private const string CabeceraRepetida = "Idempotent-Replayed";

    // Una reserva sin respuesta pasado este tiempo se considera abandonada (la instancia se cayó)
    private static readonly TimeSpan Abandono = TimeSpan.FromMinutes(2);

    private static readonly HashSet<string> RutasProtegidas = new(StringComparer.OrdinalIgnoreCase)
    {
        "/api/venta", "/api/pago", "/api/cobranza", "/api/entrega", "/api/egreso", "/api/pedido"
    };

    private readonly RequestDelegate _siguiente;

    public IdempotenciaMiddleware(RequestDelegate siguiente)
    {
        _siguiente = siguiente;
    }

    public async Task InvokeAsync(HttpContext http)
    {
        string ruta = (http.Request.Path.Value ?? "").TrimEnd('/');
        if (!HttpMethods.IsPost(http.Request.Method) || !RutasProtegidas.Contains(ruta)
            || !http.Request.Headers.TryGetValue(Cabecera, out var valor))
        {
            await _siguiente(http);
            return;
        }

        if (!Guid.TryParse(valor.ToString(), out Guid clave))
        {
            await ResponderAsync(http, StatusCodes.Status400BadRequest, Mensaje("IDEMPOTENCY-KEY NO VÁLIDA: DEBE SER UN UUID"));
            return;
        }

        // Sin sesión válida no se reserva nada: [Autorizar] responderá 401
        var sesion = await http.RequestServices.GetRequiredService<ISesionStore>()
            .ObtenerAsync(AutorizarAttribute.ObtenerToken(http.Request));
        if (sesion == null)
        {
            await _siguiente(http);
            return;
        }

        var repositorio = http.RequestServices.GetRequiredService<ISolicitudIdempotenteRepository>();
        string rutaNormalizada = ruta.ToLowerInvariant();

        if (!await repositorio.ReservarAsync(clave, sesion.IdUsuario, rutaNormalizada)
            && !await ResolverExistenteAsync(http, repositorio, clave, sesion.IdUsuario, rutaNormalizada))
        {
            return; // ya se respondió con la respuesta guardada o con el conflicto
        }

        await EjecutarYGuardarAsync(http, repositorio, clave);
    }

    /// <summary>
    /// La clave ya existía. Devuelve true solo si se pudo retomar una reserva abandonada;
    /// en otro caso responde (respuesta guardada o 409) y devuelve false.
    /// </summary>
    private static async Task<bool> ResolverExistenteAsync(
        HttpContext http, ISolicitudIdempotenteRepository repositorio, Guid clave, Guid idUsuario, string ruta)
    {
        var guardada = await repositorio.ObtenerAsync(clave);
        if (guardada == null)
        {
            // Se liberó entre la reserva fallida y la lectura: este intento la toma
            if (await repositorio.ReservarAsync(clave, idUsuario, ruta)) return true;
            guardada = await repositorio.ObtenerAsync(clave);
        }

        if (guardada == null || guardada.IdUsuario != idUsuario || guardada.Ruta != ruta)
        {
            await ResponderAsync(http, StatusCodes.Status409Conflict,
                Mensaje("LA CLAVE IDEMPOTENCY-KEY YA SE USÓ EN OTRA OPERACIÓN"));
            return false;
        }

        if (guardada.CodigoEstado == 0)
        {
            if (await repositorio.RetomarAbandonadaAsync(clave, DateTime.UtcNow - Abandono)) return true;
            await ResponderAsync(http, StatusCodes.Status409Conflict, Mensaje("SOLICITUD EN PROCESO"));
            return false;
        }

        http.Response.Headers[CabeceraRepetida] = "true";
        await ResponderAsync(http, guardada.CodigoEstado, guardada.Respuesta);
        return false;
    }

    private async Task EjecutarYGuardarAsync(HttpContext http, ISolicitudIdempotenteRepository repositorio, Guid clave)
    {
        var original = http.Response.Body;
        await using var copia = new MemoryStream();
        http.Response.Body = copia;
        bool guardada = false;

        try
        {
            await _siguiente(http);

            copia.Position = 0;
            string cuerpo = await new StreamReader(copia, Encoding.UTF8).ReadToEndAsync();
            if (http.Response.StatusCode is >= 200 and < 300 && EsJson(cuerpo))
            {
                await repositorio.GuardarRespuestaAsync(clave, http.Response.StatusCode, cuerpo);
                guardada = true;
            }

            copia.Position = 0;
            await copia.CopyToAsync(original);
        }
        finally
        {
            http.Response.Body = original;
            if (!guardada) await repositorio.LiberarAsync(clave);
        }
    }

    private static bool EsJson(string texto)
    {
        if (string.IsNullOrWhiteSpace(texto)) return false;
        try
        {
            using var _ = JsonDocument.Parse(texto);
            return true;
        }
        catch (JsonException)
        {
            return false;
        }
    }

    private static string Mensaje(string texto) => JsonSerializer.Serialize(new { success = false, message = texto });

    private static async Task ResponderAsync(HttpContext http, int estado, string json)
    {
        http.Response.StatusCode = estado;
        http.Response.ContentType = "application/json; charset=utf-8";
        await http.Response.WriteAsync(json);
    }
}
