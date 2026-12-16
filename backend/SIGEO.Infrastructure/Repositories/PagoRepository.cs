using Microsoft.EntityFrameworkCore;
using SIGEO.Application.Interfaces;
using SIGEO.Domain.Entities;
using SIGEO.Infrastructure.Data;

namespace SIGEO.Infrastructure.Repositories;

public class PagoRepository : IPagoRepository
{
    private readonly SigeoDbContext _context;

    public PagoRepository(SigeoDbContext context)
    {
        _context = context;
    }

    public async Task<Pago> InsertarAsync(Pago pago)
    {
        await _context.Pagos.AddAsync(pago);
        await _context.SaveChangesAsync();
        return pago;
    }

    public async Task<List<Pago>> ObtenerPorVentaAsync(long idVenta)
    {
        return await _context.Pagos
            .Include(p => p.Detalles)
            .Where(p => p.IdVenta == idVenta)
            .OrderBy(p => p.FechaPago)
            .ToListAsync();
    }

    public async Task<decimal> ObtenerTotalPagadoPorVentaAsync(long idVenta)
    {
        return await _context.Pagos
            .Where(p => p.IdVenta == idVenta)
            .SumAsync(p => (decimal?)p.MontoTotal) ?? 0m;
    }
}
