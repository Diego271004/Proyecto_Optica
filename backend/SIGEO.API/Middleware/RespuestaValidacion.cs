using Microsoft.AspNetCore.Mvc;

namespace SIGEO.API.Middleware;

/// <summary>
/// RNF-04 y RNF-12: cuando los datos de una petición no pasan la validación, la respuesta trae en
/// «message» el primer error en español (el que muestra la pantalla). Los mensajes en inglés que
/// genera el marco (JSON mal formado, tipos que no se pueden convertir…) se cambian por uno general.
/// </summary>
public static class RespuestaValidacion
{
    private const string MensajeGeneral = "COMPLETE LOS CAMPOS OBLIGATORIOS CON VALORES VÁLIDOS";

    public static IActionResult Crear(ActionContext contexto)
    {
        var errores = contexto.ModelState
            .Where(campo => campo.Value?.Errors.Count > 0)
            .ToDictionary(
                campo => campo.Key.TrimStart('$', '.'),
                campo => campo.Value!.Errors.Select(e => EnEspanol(e.ErrorMessage)).Distinct().ToArray());

        string mensaje = errores.Values.SelectMany(m => m).FirstOrDefault(m => m != MensajeGeneral) ?? MensajeGeneral;
        return new BadRequestObjectResult(new { success = false, message = mensaje, errors = errores });
    }

    private static string EnEspanol(string mensaje) =>
        string.IsNullOrWhiteSpace(mensaje) || EsDelMarco(mensaje) ? MensajeGeneral : mensaje;

    // Los mensajes propios del sistema están en español; los del marco empiezan en inglés
    private static bool EsDelMarco(string mensaje) =>
        mensaje.StartsWith("The ", StringComparison.Ordinal)
        || mensaje.StartsWith("'", StringComparison.Ordinal)
        || mensaje.Contains(" field ", StringComparison.Ordinal)
        || mensaje.Contains("JSON", StringComparison.Ordinal)
        || mensaje.Contains("could not", StringComparison.Ordinal)
        || mensaje.Contains("is invalid", StringComparison.Ordinal);
}
