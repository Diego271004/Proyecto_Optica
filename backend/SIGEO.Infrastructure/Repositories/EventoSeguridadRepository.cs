using Microsoft.EntityFrameworkCore;
using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;
using SIGEO.Domain.Entities;
using SIGEO.Infrastructure.Data;

namespace SIGEO.Infrastructure.Repositories;

public class EventoSeguridadRepository : IEventoSeguridadRepository
{
    private readonly SigeoDbContext _context;

    public EventoSeguridadRepository(SigeoDbContext context)
    {
        _context = context;
    }

    /// <summary>
    /// INSERT directo: no pasa por el seguimiento de cambios de EF, así que no guarda por accidente
    /// otras entidades modificadas en la misma petición (por ejemplo, tras una validación fallida).
    /// </summary>
    public async Task InsertarAsync(EventoSeguridad e)
    {
        await _context.Database.ExecuteSqlInterpolatedAsync($@"
            INSERT INTO evento_seguridad (fecha, tipo, id_usuario, usuario, ip, resultado, detalle)
            VALUES ({e.Fecha}, {e.Tipo}, {e.IdUsuario}, {e.Usuario}, {e.Ip}, {e.Resultado}, {e.Detalle})");
    }

    public Task<int> ContarAsync(string tipo, Guid? idUsuario, DateTime desdeUtc)
    {
        var query = _context.EventosSeguridad.AsNoTracking().Where(e => e.Tipo == tipo && e.Fecha >= desdeUtc);
        if (idUsuario.HasValue) query = query.Where(e => e.IdUsuario == idUsuario.Value);
        return query.CountAsync();
    }

    public async Task<List<EventoSeguridadDto>> ConsultarAsync(FiltroEventoSeguridadDto filtro, int limite)
    {
        var query = _context.EventosSeguridad.AsNoTracking().AsQueryable();
        if (filtro.Desde.HasValue) query = query.Where(e => e.Fecha >= filtro.Desde.Value);
        if (filtro.Hasta.HasValue) query = query.Where(e => e.Fecha <= filtro.Hasta.Value);
        if (filtro.Usuario != null) query = query.Where(e => e.Usuario.ToLower() == filtro.Usuario.ToLower());
        if (filtro.Tipo != null) query = query.Where(e => e.Tipo == filtro.Tipo);

        return await query
            .OrderByDescending(e => e.Fecha).ThenByDescending(e => e.IdEvento)
            .Take(limite)
            .Select(e => new EventoSeguridadDto
            {
                IdEvento = e.IdEvento, Fecha = e.Fecha, Tipo = e.Tipo, Usuario = e.Usuario,
                Ip = e.Ip, Resultado = e.Resultado, Detalle = e.Detalle
            })
            .ToListAsync();
    }
}
