using SIGEO.Application.DTOs;

namespace SIGEO.Application.Interfaces;

/// <summary>Administración de usuarios y roles (HU-14): lógica de negocio que usa el controlador.</summary>
public interface IUsuarioService
{
    Task<AdministracionUsuariosResponseDto> ListarAsync();
    Task CrearAsync(GuardarUsuarioRequestDto dto);
    Task ActualizarAsync(Guid idUsuario, GuardarUsuarioRequestDto dto, Guid idUsuarioSesion);
    Task ActualizarEstadoAsync(Guid idUsuario, string estado, Guid idUsuarioSesion);
}
