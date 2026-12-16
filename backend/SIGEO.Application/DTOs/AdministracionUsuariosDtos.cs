namespace SIGEO.Application.DTOs;

public sealed class UsuarioAdministracionResponseDto
{
    public Guid IdUsuario { get; set; }
    public string Usuario { get; set; } = string.Empty;
    public string Nombres { get; set; } = string.Empty;
    public string Apellidos { get; set; } = string.Empty;
    public string Correo { get; set; } = string.Empty;
    public short IdRol { get; set; }
    public string Rol { get; set; } = string.Empty;
    public short? IdSede { get; set; }
    public string? Sede { get; set; }
    public string Estado { get; set; } = string.Empty;
}

public sealed class RolAdministracionDto
{
    public short IdRol { get; set; }
    public string Nombre { get; set; } = string.Empty;
}

public sealed class SedeAdministracionDto
{
    public short IdSede { get; set; }
    public string Nombre { get; set; } = string.Empty;
}

public sealed class GuardarUsuarioRequestDto
{
    public string Usuario { get; set; } = string.Empty;
    public string Nombres { get; set; } = string.Empty;
    public string Apellidos { get; set; } = string.Empty;
    public string Correo { get; set; } = string.Empty;
    public short IdRol { get; set; }
    public short? IdSede { get; set; }
    public string? Clave { get; set; }
}

public sealed class EstadoUsuarioRequestDto
{
    public string Estado { get; set; } = string.Empty;
}

/// <summary>Respuesta del listado de administración: usuarios y las listas para los selectores.</summary>
public sealed class AdministracionUsuariosResponseDto
{
    public List<UsuarioAdministracionResponseDto> Usuarios { get; set; } = new();
    public List<RolAdministracionDto> Roles { get; set; } = new();
    public List<SedeAdministracionDto> Sedes { get; set; } = new();
}
