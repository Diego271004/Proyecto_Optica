using Microsoft.EntityFrameworkCore;
using SIGEO.Application.Interfaces;
using SIGEO.Domain.Entities;
using SIGEO.Infrastructure.Data;

namespace SIGEO.Infrastructure.Repositories;

public class EntregaRepository : IEntregaRepository
{
    private readonly SigeoDbContext _context;

    public EntregaRepository(SigeoDbContext context)
    {
        _context = context;
    }

    public async Task<Entrega> InsertarAsync(Entrega entrega)
    {
        await _context.Entregas.AddAsync(entrega);
        await _context.SaveChangesAsync();
        return entrega;
    }

    public async Task<Entrega?> ObtenerPorIdAsync(long idEntrega)
    {
        return await _context.Entregas
            .Include(e => e.Pedido)
            .FirstOrDefaultAsync(e => e.IdEntrega == idEntrega);
    }

    public async Task<Entrega?> ObtenerPorPedidoAsync(long idPedido)
    {
        return await _context.Entregas
            .Include(e => e.Pedido)
            .FirstOrDefaultAsync(e => e.IdPedido == idPedido);
    }

    public async Task<List<Entrega>> ObtenerTodasAsync(short? idSede = null)
    {
        var query = _context.Entregas
            .Include(e => e.Pedido)
            .AsQueryable();

        if (idSede.HasValue)
        {
            query = query.Where(e => e.IdSede == idSede.Value);
        }

        return await query.OrderByDescending(e => e.FechaHora).ToListAsync();
    }
}
