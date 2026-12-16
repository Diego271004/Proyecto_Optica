using Microsoft.EntityFrameworkCore;
using SIGEO.Application.Interfaces;
using SIGEO.Infrastructure.Data;

namespace SIGEO.Infrastructure.Repositories;

/// <summary>Tabla solicitud_idempotente (SDD 5.6.5). SQL directo: la reserva es atómica con ON CONFLICT.</summary>
public class SolicitudIdempotenteRepository : ISolicitudIdempotenteRepository
{
    private readonly SigeoDbContext _context;

    public SolicitudIdempotenteRepository(SigeoDbContext context)
    {
        _context = context;
    }

    public async Task<bool> ReservarAsync(Guid clave, Guid idUsuario, string ruta)
    {
        // Purga de las claves de más de 48 horas (usa el índice por fecha)
        await _context.Database.ExecuteSqlRawAsync(
            "DELETE FROM solicitud_idempotente WHERE fecha < CURRENT_TIMESTAMP - interval '48 hours'");

        int filas = await _context.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO solicitud_idempotente (clave, id_usuario, ruta, codigo_estado, respuesta)
            VALUES ({clave}, {idUsuario}, {ruta}, 0, 'null'::jsonb)
            ON CONFLICT (clave) DO NOTHING
            """);
        return filas == 1;
    }

    public async Task<SolicitudIdempotente?> ObtenerAsync(Guid clave)
    {
        var filas = await _context.Database.SqlQuery<Fila>($"""
            SELECT clave AS "Clave", id_usuario AS "IdUsuario", ruta AS "Ruta", codigo_estado::int AS "CodigoEstado",
                   respuesta::text AS "Respuesta", fecha AS "Fecha"
              FROM solicitud_idempotente WHERE clave = {clave}
            """).ToListAsync();

        var f = filas.FirstOrDefault();
        return f == null ? null : new SolicitudIdempotente(f.Clave, f.IdUsuario, f.Ruta, f.CodigoEstado, f.Respuesta, f.Fecha);
    }

    public async Task<bool> RetomarAbandonadaAsync(Guid clave, DateTime abandonadaAntesUtc)
    {
        int filas = await _context.Database.ExecuteSqlInterpolatedAsync($"""
            UPDATE solicitud_idempotente SET fecha = CURRENT_TIMESTAMP
             WHERE clave = {clave} AND codigo_estado = 0 AND fecha < {abandonadaAntesUtc}
            """);
        return filas == 1;
    }

    public Task GuardarRespuestaAsync(Guid clave, int codigoEstado, string respuestaJson) =>
        _context.Database.ExecuteSqlInterpolatedAsync($"""
            UPDATE solicitud_idempotente SET codigo_estado = {(short)codigoEstado}, respuesta = {respuestaJson}::jsonb
             WHERE clave = {clave}
            """);

    public Task LiberarAsync(Guid clave) =>
        _context.Database.ExecuteSqlInterpolatedAsync(
            $"DELETE FROM solicitud_idempotente WHERE clave = {clave} AND codigo_estado = 0");

    private sealed class Fila
    {
        public Guid Clave { get; set; }
        public Guid IdUsuario { get; set; }
        public string Ruta { get; set; } = "";
        public int CodigoEstado { get; set; }
        public string Respuesta { get; set; } = "null";
        public DateTime Fecha { get; set; }
    }
}
