namespace SIGEO.Application.Interfaces;

/// <summary>Datos de la petición HTTP en curso que necesitan los servicios sin depender de ASP.NET.</summary>
public interface IContextoPeticion
{
    /// <summary>Dirección IP de origen (IPv4 o IPv6).</summary>
    string Ip { get; }

    /// <summary>Sesión validada por [Autorizar]; nula si la petición no la exige.</summary>
    SesionActiva? Sesion { get; }
}
