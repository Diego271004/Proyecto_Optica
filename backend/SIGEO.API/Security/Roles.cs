namespace SIGEO.API.Security;

/// <summary>
/// Roles de SIGEO y qué grupos de operaciones puede ejecutar cada uno. Los controladores usan
/// estas listas en [Autorizar] para que el permiso se aplique en el backend, no solo en la interfaz.
///
/// - Administradora: control total. Atiende y vende como una vendedora y, además, edita y anula
///   ventas, registra egresos, gestiona catálogo, stock y alertas, ve reportes y administra cuentas.
/// - Vendedora: atiende clientes, registra ventas, cobros, pedidos y entregas; consulta el catálogo
///   y las existencias, pero no los modifica.
/// Ambas trabajan en la tienda (sede única), por eso sus consultas se limitan a su sede.
/// </summary>
public static class Roles
{
    public const string Administradora = "ADMINISTRADORA_GENERAL";
    public const string Vendedora = "VENDEDORA";

    /// <summary>Tareas de atención en tienda: clientes, ventas, cobros, pedidos y entregas.</summary>
    public static readonly string[] Tienda = { Administradora, Vendedora };

    /// <summary>Supervisión: catálogo, stock, alertas, egresos, correcciones de ventas, reportes y cuentas.</summary>
    public static readonly string[] Supervision = { Administradora };

    /// <summary>Consultas que necesitan ambos roles.</summary>
    public static readonly string[] Todos = { Administradora, Vendedora };

    /// <summary>Usuarios que trabajan en la tienda: sus consultas se limitan a su sede.</summary>
    public static bool EsTienda(string? rol) =>
        string.Equals(rol, Administradora, StringComparison.OrdinalIgnoreCase)
        || string.Equals(rol, Vendedora, StringComparison.OrdinalIgnoreCase);

    /// <summary>La vendedora no ve el costo de adquisición (RN-10) y en el historial solo ve sus ventas (RF-18).</summary>
    public static bool EsVendedora(string? rol) => string.Equals(rol, Vendedora, StringComparison.OrdinalIgnoreCase);
}
