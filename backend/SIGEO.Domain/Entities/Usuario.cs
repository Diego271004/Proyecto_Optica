namespace SIGEO.Domain.Entities;

public class Usuario
{
    public Guid IdUsuario { get; set; }
    public short IdRol { get; set; }
    public short? IdSede { get; set; }
    public string NombreUsuario { get; set; } = string.Empty;
    public string Nombres { get; set; } = string.Empty;
    public string Apellidos { get; set; } = string.Empty;
    public string Correo { get; set; } = string.Empty;
    public string ClaveHash { get; set; } = string.Empty;
    public string Estado { get; set; } = "ACTIVO";
    public short IntentosFallidos { get; set; } = 0;
    public DateTime? BloqueadoHasta { get; set; }
    public DateTime FechaRegistro { get; set; } = DateTime.UtcNow;

    // Relaciones de navegación
    public Rol? Rol { get; set; }
    public Sede? Sede { get; set; }
}
