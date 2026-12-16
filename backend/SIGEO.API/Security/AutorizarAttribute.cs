using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;
using SIGEO.Domain.Entities;

namespace SIGEO.API.Security;

/// <summary>
/// Exige una sesión válida (cabecera «Authorization: Bearer token») y, si se indican, uno de los roles permitidos.
/// Responde 401 si no hay sesión (MSG-04 de sesión) y 403 si el rol no tiene acceso (RNF-04).
/// </summary>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
public sealed class AutorizarAttribute : Attribute, IAsyncAuthorizationFilter
{
    public const string ItemSesion = "SesionActiva";
    private readonly string[] _roles;

    public AutorizarAttribute(params string[] roles)
    {
        _roles = roles;
    }

    public async Task OnAuthorizationAsync(AuthorizationFilterContext context)
    {
        var http = context.HttpContext;
        var store = http.RequestServices.GetRequiredService<ISesionStore>();
        var sesion = await store.ObtenerAsync(ObtenerToken(http.Request));
        if (sesion == null)
        {
            context.Result = new ObjectResult(new { success = false, message = "SESIÓN NO VÁLIDA. INICIE SESIÓN NUEVAMENTE" })
            { StatusCode = StatusCodes.Status401Unauthorized };
            return;
        }

        if (_roles.Length > 0 && !_roles.Contains(sesion.Rol, StringComparer.OrdinalIgnoreCase))
        {
            // RNF-21: cada acceso denegado por rol queda en la bitácora de seguridad
            var bitacora = http.RequestServices.GetRequiredService<IBitacoraSeguridadService>();
            await bitacora.RegistrarAsync(new NuevoEventoSeguridad(
                TipoEventoSeguridad.AccesoDenegado, ResultadoEventoSeguridad.Denegado,
                $"{http.Request.Method} {http.Request.Path}", sesion.IdUsuario, sesion.NombreUsuario));

            context.Result = new ObjectResult(new { success = false, message = "NO TIENE PERMISO PARA REALIZAR ESTA ACCIÓN" })
            { StatusCode = StatusCodes.Status403Forbidden };
            return;
        }

        http.Items[ItemSesion] = sesion;
    }

    /// <summary>Token de la cabecera «Authorization: Bearer token»; nulo si no viene.</summary>
    public static string? ObtenerToken(HttpRequest request)
    {
        string? cabecera = request.Headers.Authorization.FirstOrDefault();
        return cabecera != null && cabecera.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase)
            ? cabecera["Bearer ".Length..].Trim()
            : null;
    }
}

public static class SesionExtensions
{
    /// <summary>Sesión autenticada de la petición actual (solo disponible tras [Autorizar]).</summary>
    public static SesionActiva SesionActual(this ControllerBase controller) =>
        (SesionActiva)controller.HttpContext.Items[AutorizarAttribute.ItemSesion]!;
}
