using Microsoft.EntityFrameworkCore;
using SIGEO.Application.Interfaces;
using SIGEO.Domain.Entities;
using SIGEO.Infrastructure.Data;

namespace SIGEO.Infrastructure.Repositories;

public class EgresoRepository : IEgresoRepository
{
    private readonly SigeoDbContext _context;

    public EgresoRepository(SigeoDbContext context)
    {
        _context = context;
    }

    public async Task<Egreso> InsertarAsync(Egreso egreso)
    {
        await _context.Egresos.AddAsync(egreso);
        await _context.SaveChangesAsync();
        return egreso;
    }

    public async Task<List<Egreso>> ListarAsync(short? idSede, DateTime? desde, DateTime? hasta, string? categoria)
    {
        var query = _context.Egresos.AsNoTracking().AsQueryable();
        if (idSede.HasValue) query = query.Where(e => e.IdSede == idSede.Value);
        if (desde.HasValue) query = query.Where(e => e.Fecha >= desde.Value);
        if (hasta.HasValue) query = query.Where(e => e.Fecha <= hasta.Value);
        if (!string.IsNullOrWhiteSpace(categoria)) query = query.Where(e => e.Categoria == categoria);

        return await query.OrderByDescending(e => e.Fecha)
            .ThenByDescending(e => e.IdEgreso)
            .ToListAsync();
    }
}
