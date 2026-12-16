using Microsoft.EntityFrameworkCore;
using SIGEO.Application.Interfaces;
using SIGEO.Infrastructure.Data;

namespace SIGEO.Infrastructure.Repositories;

/// <summary>Tabla sesion (SDD 5.6.5). SQL directo: cada operación es una sola sentencia.</summary>
public class SesionRepository : ISesionRepository
{
    private readonly SigeoDbContext _context;

    public SesionRepository(SigeoDbContext context)
    {
        _context = context;
    }

    public async Task InsertarAsync(string tokenHash, Guid idUsuario, DateTime expiraUtc, string? ip)
    {
        await _context.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO sesion (token_hash, id_usuario, expira, ip)
            VALUES ({tokenHash}, {idUsuario}, {expiraUtc}, {ip})
            """);

        // Limpieza: las sesiones vencidas hace más de 30 días ya no sirven ni para consulta
        await _context.Database.ExecuteSqlRawAsync(
            "DELETE FROM sesion WHERE expira < CURRENT_TIMESTAMP - interval '30 days'");
    }

    public async Task<SesionActiva?> ObtenerVigenteAsync(string tokenHash)
    {
        var filas = await _context.Database.SqlQuery<FilaSesion>($"""
            SELECT u.id_usuario AS "IdUsuario", u.usuario AS "NombreUsuario", r.nombre AS "Rol",
                   u.id_sede AS "IdSede", s.expira AS "Expira"
              FROM sesion s
              JOIN usuario u ON u.id_usuario = s.id_usuario
              JOIN rol r ON r.id_rol = u.id_rol
             WHERE s.token_hash = {tokenHash}
               AND NOT s.revocada
               AND s.expira > CURRENT_TIMESTAMP
               AND upper(u.estado) = 'ACTIVO'
            """).ToListAsync();

        var f = filas.FirstOrDefault();
        return f == null ? null : new SesionActiva(f.IdUsuario, f.NombreUsuario, f.Rol, f.IdSede, f.Expira);
    }

    public Task RevocarAsync(string tokenHash) =>
        _context.Database.ExecuteSqlInterpolatedAsync(
            $"UPDATE sesion SET revocada = true WHERE token_hash = {tokenHash} AND NOT revocada");

    public Task RevocarUsuarioAsync(Guid idUsuario) =>
        _context.Database.ExecuteSqlInterpolatedAsync(
            $"UPDATE sesion SET revocada = true WHERE id_usuario = {idUsuario} AND NOT revocada");

    public Task<int> RevocarTodasAsync(string? exceptoTokenHash) =>
        _context.Database.ExecuteSqlInterpolatedAsync($"""
            UPDATE sesion SET revocada = true
             WHERE NOT revocada AND expira > CURRENT_TIMESTAMP
               AND token_hash IS DISTINCT FROM {exceptoTokenHash}
            """);

    private sealed class FilaSesion
    {
        public Guid IdUsuario { get; set; }
        public string NombreUsuario { get; set; } = "";
        public string Rol { get; set; } = "";
        public short? IdSede { get; set; }
        public DateTime Expira { get; set; }
    }
}
