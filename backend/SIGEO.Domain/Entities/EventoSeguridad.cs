namespace SIGEO.Domain.Entities;

/// <summary>Registro inmutable de un evento de seguridad (RNF-21): tipo, fecha, usuaria, IP, resultado y detalle.</summary>
public class EventoSeguridad
{
    public long IdEvento { get; set; }
    public DateTime Fecha { get; set; } = DateTime.UtcNow;
    public string Tipo { get; set; } = string.Empty;
    public Guid? IdUsuario { get; set; } // Nulo si el usuario escrito no existe
    public string Usuario { get; set; } = string.Empty; // Usuario escrito o de la sesión
    public string Ip { get; set; } = string.Empty;
    public string Resultado { get; set; } = string.Empty;
    public string? Detalle { get; set; }
}

/// <summary>Tipos de evento de la bitácora (CHECK de evento_seguridad.tipo).</summary>
public static class TipoEventoSeguridad
{
    public const string LoginOk = "LOGIN_OK";
    public const string LoginFallido = "LOGIN_FALLIDO";
    public const string CuentaBloqueada = "CUENTA_BLOQUEADA";
    public const string Logout = "LOGOUT";
    public const string AccesoDenegado = "ACCESO_DENEGADO";
    public const string CuentaCreada = "CUENTA_CREADA";
    public const string CuentaEditada = "CUENTA_EDITADA";
    public const string RolCambiado = "ROL_CAMBIADO";
    public const string CuentaActivada = "CUENTA_ACTIVADA";
    public const string CuentaDesactivada = "CUENTA_DESACTIVADA";
    public const string ClaveRestablecida = "CLAVE_RESTABLECIDA";
    public const string SesionesRevocadas = "SESIONES_REVOCADAS";
    public const string VentaAnulada = "VENTA_ANULADA";

    public static readonly string[] Todos =
    {
        LoginOk, LoginFallido, CuentaBloqueada, Logout, AccesoDenegado, CuentaCreada, CuentaEditada,
        RolCambiado, CuentaActivada, CuentaDesactivada, ClaveRestablecida, SesionesRevocadas, VentaAnulada
    };
}

/// <summary>Resultado del evento (CHECK de evento_seguridad.resultado).</summary>
public static class ResultadoEventoSeguridad
{
    public const string Exito = "EXITO";
    public const string Fallo = "FALLO";
    public const string Denegado = "DENEGADO";
}
