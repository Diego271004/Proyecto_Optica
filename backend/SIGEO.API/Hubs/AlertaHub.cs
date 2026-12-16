using Microsoft.AspNetCore.SignalR;
using SIGEO.API.Security;
using SIGEO.Application.Interfaces;

namespace SIGEO.API.Hubs;

public class AlertaHub : Hub
{
    public const string GrupoSeguridad = "Seguridad";
    public const string GrupoStock = "AlertasStock";

    private readonly ISesionStore _sesionStore;

    public AlertaHub(ISesionStore sesionStore)
    {
        _sesionStore = sesionStore;
    }

    /// <summary>
    /// Alertas de stock (RF-24): llegan solo a la Administradora General. Devuelve false si el token
    /// no corresponde a una sesión válida de la Administradora.
    /// </summary>
    public Task<bool> SuscribirStock(string token) => SuscribirAdministradoraAsync(token, GrupoStock);

    /// <summary>
    /// Alertas de seguridad (RNF-21): solo se suscribe una sesión válida de la Administradora General.
    /// Devuelve false si el token no corresponde a una Administradora.
    /// </summary>
    public Task<bool> SuscribirSeguridad(string token) => SuscribirAdministradoraAsync(token, GrupoSeguridad);

    // Los dos grupos son solo de la Administradora: la conexión sin sesión válida no recibe nada
    private async Task<bool> SuscribirAdministradoraAsync(string token, string grupo)
    {
        var sesion = await _sesionStore.ObtenerAsync(token);
        if (sesion == null || !string.Equals(sesion.Rol, Roles.Administradora, StringComparison.OrdinalIgnoreCase))
        {
            return false;
        }

        await Groups.AddToGroupAsync(Context.ConnectionId, grupo);
        return true;
    }
}
