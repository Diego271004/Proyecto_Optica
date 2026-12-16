using SIGEO.Application.Interfaces;

namespace SIGEO.API.Security;

/// <summary>Obtiene la IP y la sesión de la petición HTTP actual para la bitácora de seguridad.</summary>
public sealed class ContextoPeticionHttp : IContextoPeticion
{
    private readonly IHttpContextAccessor _accessor;

    public ContextoPeticionHttp(IHttpContextAccessor accessor)
    {
        _accessor = accessor;
    }

    public string Ip
    {
        get
        {
            var ip = _accessor.HttpContext?.Connection.RemoteIpAddress;
            if (ip == null) return "desconocida";
            return (ip.IsIPv4MappedToIPv6 ? ip.MapToIPv4() : ip).ToString();
        }
    }

    public SesionActiva? Sesion =>
        _accessor.HttpContext?.Items[AutorizarAttribute.ItemSesion] as SesionActiva;
}
