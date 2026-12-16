using Microsoft.EntityFrameworkCore;
using SIGEO.Application.Interfaces;
using SIGEO.Domain.Entities;
using SIGEO.Infrastructure.Data;

namespace SIGEO.Infrastructure.Repositories;

public class AlertaStockRepository : IAlertaStockRepository
{
    private readonly SigeoDbContext _context;

    public AlertaStockRepository(SigeoDbContext context)
    {
        _context = context;
    }

    public async Task<List<AlertaStock>> ObtenerAlertasAsync(short? idSede = null, string? estado = "ACTIVA")
    {
        var query = _context.AlertasStock
            .Include(a => a.Inventario)
                .ThenInclude(i => i!.Producto)
            .AsQueryable();

        if (idSede.HasValue)
        {
            query = query.Where(a => a.Inventario != null && a.Inventario.IdSede == idSede.Value);
        }

        if (!string.IsNullOrWhiteSpace(estado) && estado != "TODAS")
        {
            query = query.Where(a => a.Estado == estado);
        }

        return await query.OrderByDescending(a => a.FechaGeneracion).ToListAsync();
    }

    public async Task<AlertaStock?> ObtenerPorIdAsync(long idAlerta)
    {
        return await _context.AlertasStock
            .Include(a => a.Inventario)
                .ThenInclude(i => i!.Producto)
            .FirstOrDefaultAsync(a => a.IdAlerta == idAlerta);
    }

    public async Task<AlertaStock?> ObtenerActivaPorInventarioAsync(long idInventario)
    {
        return await _context.AlertasStock
            .Include(a => a.Inventario)
                .ThenInclude(i => i!.Producto)
            .FirstOrDefaultAsync(a => a.IdInventario == idInventario && a.Estado == "ACTIVA");
    }

    public async Task<AlertaStock> InsertarAsync(AlertaStock alerta)
    {
        await _context.AlertasStock.AddAsync(alerta);
        await _context.SaveChangesAsync();
        return alerta;
    }

    public async Task ActualizarAsync(AlertaStock alerta)
    {
        _context.AlertasStock.Update(alerta);
        await _context.SaveChangesAsync();
    }

    public async Task<int> ContarAlertasActivasAsync(short? idSede = null)
    {
        var query = _context.AlertasStock
            .Include(a => a.Inventario)
            .Where(a => a.Estado == "ACTIVA");

        if (idSede.HasValue)
        {
            query = query.Where(a => a.Inventario != null && a.Inventario.IdSede == idSede.Value);
        }

        return await query.CountAsync();
    }
}
