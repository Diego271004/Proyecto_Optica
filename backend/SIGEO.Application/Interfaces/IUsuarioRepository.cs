using SIGEO.Domain.Entities;
using SIGEO.Application.DTOs;

namespace SIGEO.Application.Interfaces;

public interface IUsuarioRepository
{
    Task<Usuario?> ObtenerPorUsuarioAsync(string usuario);
    Task<Usuario?> ObtenerPorIdAsync(Guid idUsuario);
    Task<List<UsuarioAdministracionResponseDto>> ListarParaAdministracionAsync();
    Task<List<RolAdministracionDto>> ListarRolesAsync();
    Task<List<SedeAdministracionDto>> ListarSedesActivasAsync();
    Task<bool> ExisteNombreUsuarioAsync(string usuario, Guid? excluirId = null);
    Task<bool> RolExisteAsync(short idRol);
    Task<bool> SedeActivaExisteAsync(short idSede);
    Task<int> ContarAdministradorasActivasAsync();
    Task ActualizarAsync(Usuario usuario);

    /// <summary>
    /// Suma un intento fallido en la base en una sola sentencia (sin carreras entre peticiones ni
    /// instancias) y, si llega al máximo, fija el bloqueo. Devuelve el contador y el bloqueo resultantes.
    /// </summary>
    Task<(int Intentos, DateTime? BloqueadoHasta)> SumarIntentoFallidoAsync(Guid idUsuario, int maxIntentos, DateTime bloqueoHastaUtc);
    Task<Usuario> InsertarAsync(Usuario usuario);
}
