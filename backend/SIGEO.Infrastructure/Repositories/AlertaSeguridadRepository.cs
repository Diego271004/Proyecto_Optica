using Microsoft.EntityFrameworkCore;
using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;
using SIGEO.Domain.Entities;
using SIGEO.Infrastructure.Data;

namespace SIGEO.Infrastructure.Repositories;

/// <summary>
/// alerta_seguridad. Las escrituras son SQL directo: no pasan por el seguimiento de cambios de EF,
/// así que no guardan otras entidades pendientes de la misma petición.
/// </summary>
public class AlertaSeguridadRepository : IAlertaSeguridadRepository
{
    private readonly SigeoDbContext _context;

    public AlertaSeguridadRepository(SigeoDbContext context)
    {
        _context = context;
    }

    public async Task<T> EnBloqueoAsync<T>(string clave, Func<Task<T>> accion)
    {
        // Si la petición ya está dentro de una transacción, el bloqueo se une a ella
        if (_context.Database.CurrentTransaction != null)
        {
            await BloquearAsync(clave);
            return await accion();
        }

        await using var transaccion = await _context.Database.BeginTransactionAsync();
        await BloquearAsync(clave);
        var resultado = await accion();
        await transaccion.CommitAsync();
        return resultado;
    }

    private Task BloquearAsync(string clave) =>
        _context.Database.ExecuteSqlInterpolatedAsync($"SELECT pg_advisory_xact_lock(hashtext({clave}))");

    public Task<AlertaSeguridad?> ObtenerAbiertaDesdeAsync(string tipo, Guid? idUsuarioAfectado, DateTime desdeUtc)
    {
        return _context.AlertasSeguridad.AsNoTracking()
            .Where(a => a.Tipo == tipo && a.Estado == EstadoAlertaSeguridad.Nueva && a.Fecha >= desdeUtc
                        && a.IdUsuarioAfectado == idUsuarioAfectado)
            .OrderByDescending(a => a.Fecha)
            .FirstOrDefaultAsync();
    }

    public Task<DateTime?> ObtenerFechaUltimaAsync(string tipo) =>
        _context.AlertasSeguridad.AsNoTracking()
            .Where(a => a.Tipo == tipo)
            .MaxAsync(a => (DateTime?)a.Fecha);

    public async Task<long> InsertarAsync(AlertaSeguridad a)
    {
        var ids = await _context.Database.SqlQuery<long>($@"
            INSERT INTO alerta_seguridad (fecha, tipo, descripcion, estado, id_usuario_afectado)
            VALUES ({a.Fecha}, {a.Tipo}, {a.Descripcion}, {a.Estado}, {a.IdUsuarioAfectado})
            RETURNING id_alerta AS ""Value""").ToListAsync();
        return ids[0];
    }

    public Task ActualizarDescripcionAsync(long idAlerta, string descripcion) =>
        _context.Database.ExecuteSqlInterpolatedAsync(
            $"UPDATE alerta_seguridad SET descripcion = {descripcion} WHERE id_alerta = {idAlerta}");

    public async Task<bool> MarcarRevisadaAsync(long idAlerta, Guid idRevisadaPor, DateTime fechaUtc)
    {
        int filas = await _context.Database.ExecuteSqlInterpolatedAsync($@"
            UPDATE alerta_seguridad
               SET estado = {EstadoAlertaSeguridad.Revisada}, id_revisada_por = {idRevisadaPor}, fecha_revision = {fechaUtc}
             WHERE id_alerta = {idAlerta} AND estado = {EstadoAlertaSeguridad.Nueva}");
        return filas == 1;
    }

    public Task<List<AlertaSeguridadDto>> ListarAsync(string? estado, int limite)
    {
        var query = _context.AlertasSeguridad.AsNoTracking();
        if (estado != null) query = query.Where(a => a.Estado == estado);

        return query
            .OrderByDescending(a => a.Fecha).ThenByDescending(a => a.IdAlerta)
            .Take(limite)
            .Select(a => new AlertaSeguridadDto
            {
                IdAlerta = a.IdAlerta, Fecha = a.Fecha, Tipo = a.Tipo, Descripcion = a.Descripcion, Estado = a.Estado,
                UsuarioAfectado = _context.Usuarios.Where(u => u.IdUsuario == a.IdUsuarioAfectado).Select(u => u.NombreUsuario).FirstOrDefault(),
                RevisadaPor = _context.Usuarios.Where(u => u.IdUsuario == a.IdRevisadaPor).Select(u => u.NombreUsuario).FirstOrDefault(),
                FechaRevision = a.FechaRevision
            })
            .ToListAsync();
    }
}
