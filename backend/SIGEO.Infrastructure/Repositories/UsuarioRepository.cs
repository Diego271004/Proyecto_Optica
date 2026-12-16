using Microsoft.EntityFrameworkCore;
using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;
using SIGEO.Domain.Entities;
using SIGEO.Infrastructure.Data;

namespace SIGEO.Infrastructure.Repositories;

/// <summary>
/// Acceso a la tabla usuario en PostgreSQL. Sin datos simulados: si la base no responde, la excepción se propaga
/// y la API responde ERROR DE CONEXIÓN (MSG-04).
/// </summary>
public class UsuarioRepository : IUsuarioRepository
{
    private readonly SigeoDbContext _context;

    public UsuarioRepository(SigeoDbContext context)
    {
        _context = context;
    }

    public async Task<Usuario?> ObtenerPorUsuarioAsync(string usuario)
    {
        return await _context.Usuarios
            .Include(u => u.Rol)
            .Include(u => u.Sede)
            .FirstOrDefaultAsync(u => u.NombreUsuario.ToLower() == usuario.ToLower());
    }

    public Task<Usuario?> ObtenerPorIdAsync(Guid idUsuario)
    {
        return _context.Usuarios
            .Include(u => u.Rol)
            .Include(u => u.Sede)
            .FirstOrDefaultAsync(u => u.IdUsuario == idUsuario);
    }

    public Task<List<UsuarioAdministracionResponseDto>> ListarParaAdministracionAsync()
    {
        return _context.Usuarios
            .AsNoTracking()
            .OrderBy(u => u.Nombres)
            .ThenBy(u => u.Apellidos)
            .Select(u => new UsuarioAdministracionResponseDto
            {
                IdUsuario = u.IdUsuario,
                Usuario = u.NombreUsuario,
                Nombres = u.Nombres,
                Apellidos = u.Apellidos,
                Correo = u.Correo,
                IdRol = u.IdRol,
                Rol = u.Rol!.Nombre,
                IdSede = u.IdSede,
                Sede = u.Sede != null ? u.Sede.Nombre : null,
                Estado = u.Estado
            })
            .ToListAsync();
    }

    public Task<List<RolAdministracionDto>> ListarRolesAsync()
    {
        return _context.Roles
            .AsNoTracking()
            .OrderBy(r => r.IdRol)
            .Select(r => new RolAdministracionDto { IdRol = r.IdRol, Nombre = r.Nombre })
            .ToListAsync();
    }

    public Task<List<SedeAdministracionDto>> ListarSedesActivasAsync()
    {
        return _context.Sedes
            .AsNoTracking()
            .Where(s => s.Estado == "ACTIVA")
            .OrderBy(s => s.Nombre)
            .Select(s => new SedeAdministracionDto { IdSede = s.IdSede, Nombre = s.Nombre })
            .ToListAsync();
    }

    public Task<bool> ExisteNombreUsuarioAsync(string usuario, Guid? excluirId = null)
    {
        var consulta = _context.Usuarios.Where(u => u.NombreUsuario.ToLower() == usuario.ToLower());
        if (excluirId.HasValue)
            consulta = consulta.Where(u => u.IdUsuario != excluirId.Value);
        return consulta.AnyAsync();
    }

    public Task<bool> RolExisteAsync(short idRol) =>
        _context.Roles.AnyAsync(r => r.IdRol == idRol);

    public Task<bool> SedeActivaExisteAsync(short idSede) =>
        _context.Sedes.AnyAsync(s => s.IdSede == idSede && s.Estado == "ACTIVA");

    public Task<int> ContarAdministradorasActivasAsync() =>
        _context.Usuarios.CountAsync(u => u.Rol!.Nombre == "ADMINISTRADORA_GENERAL" && u.Estado == "ACTIVO");

    public async Task ActualizarAsync(Usuario usuario)
    {
        _context.Usuarios.Update(usuario);
        await _context.SaveChangesAsync();
    }

    public async Task<(int Intentos, DateTime? BloqueadoHasta)> SumarIntentoFallidoAsync(
        Guid idUsuario, int maxIntentos, DateTime bloqueoHastaUtc)
    {
        // Un solo UPDATE ... RETURNING: dos intentos simultáneos no pueden leer el mismo contador
        var filas = await _context.Database.SqlQuery<IntentoFallido>($"""
            UPDATE usuario
               SET intentos_fallidos = intentos_fallidos + 1,
                   bloqueado_hasta = CASE WHEN intentos_fallidos + 1 >= {maxIntentos}
                                          THEN COALESCE(bloqueado_hasta, {bloqueoHastaUtc})
                                          ELSE bloqueado_hasta END
             WHERE id_usuario = {idUsuario}
            RETURNING intentos_fallidos::int AS "Intentos", bloqueado_hasta AS "BloqueadoHasta"
            """).ToListAsync();

        var fila = filas.Single();
        return (fila.Intentos, fila.BloqueadoHasta);
    }

    private sealed class IntentoFallido
    {
        public int Intentos { get; set; }
        public DateTime? BloqueadoHasta { get; set; }
    }

    public async Task<Usuario> InsertarAsync(Usuario usuario)
    {
        await _context.Usuarios.AddAsync(usuario);
        await _context.SaveChangesAsync();
        return usuario;
    }
}
