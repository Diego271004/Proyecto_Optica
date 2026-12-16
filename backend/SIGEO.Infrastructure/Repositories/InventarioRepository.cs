using Microsoft.EntityFrameworkCore;
using SIGEO.Application.Interfaces;
using SIGEO.Domain.Entities;
using SIGEO.Infrastructure.Data;

namespace SIGEO.Infrastructure.Repositories;

public class InventarioRepository : IInventarioRepository
{
    private readonly SigeoDbContext _context;

    public InventarioRepository(SigeoDbContext context)
    {
        _context = context;
    }

    public async Task<List<Inventario>> ObtenerPorSedeAsync(short idSede, string? criterio = null)
    {
        var query = _context.Inventarios
            .Include(i => i.Producto)
            .Where(i => i.IdSede == idSede && i.Producto != null && i.Producto.Estado != "DE_BAJA")
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(criterio))
        {
            var norm = criterio.Trim().ToLower();
            query = query.Where(i => i.Producto!.Codigo.ToLower().Contains(norm) || i.Producto.Nombre.ToLower().Contains(norm));
        }

        return await query.OrderBy(i => i.Producto!.Nombre).ToListAsync();
    }

    public async Task<List<Inventario>> ObtenerPorProductoAsync(long idProducto)
    {
        return await _context.Inventarios.Where(i => i.IdProducto == idProducto).ToListAsync();
    }

    public async Task<Inventario?> ObtenerPorIdAsync(long idInventario)
    {
        return await _context.Inventarios
            .Include(i => i.Producto)
            .FirstOrDefaultAsync(i => i.IdInventario == idInventario);
    }

    public async Task<Inventario?> ObtenerPorProductoSedeAsync(long idProducto, short idSede)
    {
        return await _context.Inventarios
            .Include(i => i.Producto)
            .FirstOrDefaultAsync(i => i.IdProducto == idProducto && i.IdSede == idSede);
    }

    public async Task<Inventario> InsertarAsync(Inventario inventario)
    {
        await _context.Inventarios.AddAsync(inventario);
        await _context.SaveChangesAsync();
        return inventario;
    }

    public async Task ActualizarAsync(Inventario inventario)
    {
        _context.Inventarios.Update(inventario);
        await _context.SaveChangesAsync();
    }

    public async Task DescontarStockSedeAsync(long idProducto, short idSede, int cantidad)
    {
        var inv = await _context.Inventarios
            .FirstOrDefaultAsync(i => i.IdProducto == idProducto && i.IdSede == idSede);

        if (inv != null)
        {
            inv.StockActual = Math.Max(0, inv.StockActual - cantidad);
            inv.FechaActualizacion = DateTime.UtcNow;
            await _context.SaveChangesAsync();
        }
    }
}
