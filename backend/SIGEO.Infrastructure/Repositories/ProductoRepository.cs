using Microsoft.EntityFrameworkCore;
using SIGEO.Application.Interfaces;
using SIGEO.Domain.Entities;
using SIGEO.Infrastructure.Data;

namespace SIGEO.Infrastructure.Repositories;

public class ProductoRepository : IProductoRepository
{
    private readonly SigeoDbContext _context;

    public ProductoRepository(SigeoDbContext context)
    {
        _context = context;
    }

    public async Task<List<Producto>> ObtenerCatalogoAsync(string? criterio = null)
    {
        var query = _context.Productos.Where(p => p.Estado == "ACTIVO").AsQueryable();

        if (!string.IsNullOrWhiteSpace(criterio))
        {
            var norm = criterio.Trim().ToLower();
            query = query.Where(p => p.Codigo.ToLower().Contains(norm) || p.Nombre.ToLower().Contains(norm));
        }

        return await query.OrderBy(p => p.Nombre).ToListAsync();
    }

    public async Task<List<Producto>> ObtenerTodosAsync(string? criterio = null, string? categoria = null, bool incluirDeBaja = false)
    {
        var query = _context.Productos.AsQueryable();

        if (!incluirDeBaja)
        {
            query = query.Where(p => p.Estado != "DE_BAJA");
        }

        if (!string.IsNullOrWhiteSpace(categoria) && categoria != "TODAS")
        {
            var catNorm = categoria.Trim().ToUpper();
            query = query.Where(p => p.Categoria.ToUpper() == catNorm);
        }

        if (!string.IsNullOrWhiteSpace(criterio))
        {
            var norm = criterio.Trim().ToLower();
            query = query.Where(p => p.Codigo.ToLower().Contains(norm) || p.Nombre.ToLower().Contains(norm));
        }

        return await query.OrderByDescending(p => p.IdProducto).ToListAsync();
    }

    public async Task<Producto?> ObtenerPorIdAsync(long idProducto)
    {
        return await _context.Productos.FirstOrDefaultAsync(p => p.IdProducto == idProducto);
    }

    public async Task<Producto?> ObtenerPorCodigoAsync(string codigo)
    {
        var norm = codigo.Trim().ToUpper();
        return await _context.Productos.FirstOrDefaultAsync(p => p.Codigo.ToUpper() == norm);
    }

    public async Task<Producto> InsertarAsync(Producto producto)
    {
        await _context.Productos.AddAsync(producto);
        await _context.SaveChangesAsync();
        return producto;
    }

    public async Task ActualizarAsync(Producto producto)
    {
        _context.Productos.Update(producto);
        await _context.SaveChangesAsync();
    }

    public async Task DarDeBajaAsync(long idProducto)
    {
        var prod = await _context.Productos.FirstOrDefaultAsync(p => p.IdProducto == idProducto);
        if (prod == null) return;

        bool tieneVentas = await _context.DetallesVenta.AnyAsync(d => d.IdProducto == idProducto);
        if (tieneVentas)
        {
            prod.Estado = "DE_BAJA";
            prod.FechaBaja = DateTime.UtcNow;
        }
        else
        {
            var inventarios = await _context.Inventarios.Where(i => i.IdProducto == idProducto).ToListAsync();
            if (inventarios.Count > 0)
            {
                _context.Inventarios.RemoveRange(inventarios);
            }
            _context.Productos.Remove(prod);
        }
        await _context.SaveChangesAsync();
    }

    public async Task DescontarStockAsync(long idProducto, int cantidad)
    {
        var prod = await _context.Productos.FirstOrDefaultAsync(p => p.IdProducto == idProducto);
        if (prod != null)
        {
            prod.Stock = Math.Max(0, prod.Stock - cantidad);
            await _context.SaveChangesAsync();
        }
    }
}
