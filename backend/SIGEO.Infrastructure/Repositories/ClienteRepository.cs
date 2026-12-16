using Microsoft.EntityFrameworkCore;
using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;
using SIGEO.Domain.Entities;
using SIGEO.Infrastructure.Data;

namespace SIGEO.Infrastructure.Repositories;

public class ClienteRepository : IClienteRepository
{
    private readonly SigeoDbContext _context;

    public ClienteRepository(SigeoDbContext context)
    {
        _context = context;
    }

    public async Task<Cliente> InsertarAsync(Cliente cliente)
    {
        await _context.Clientes.AddAsync(cliente);
        await _context.SaveChangesAsync();
        return cliente;
    }

    public async Task ActualizarAsync(Cliente cliente)
    {
        _context.Clientes.Update(cliente);
        await _context.SaveChangesAsync();
    }

    public async Task<bool> ExisteDniAsync(string dni)
    {
        return await _context.Clientes.AnyAsync(c => c.Dni == dni);
    }

    public async Task<List<Cliente>> BuscarPorDniONombreAsync(string criterio)
    {
        if (string.IsNullOrWhiteSpace(criterio))
        {
            return await _context.Clientes.OrderBy(c => c.NombreCompleto).ToListAsync();
        }

        var normalized = criterio.Trim().ToLower();

        return await _context.Clientes
            .Where(c => c.Dni.ToLower().Contains(normalized) ||
                        c.NombreCompleto.ToLower().Contains(normalized) ||
                        (c.Telefono != null && c.Telefono.ToLower().Contains(normalized)))
            .OrderBy(c => c.NombreCompleto)
            .ToListAsync();
    }

    public async Task<List<ClienteListadoResponseDto>> BuscarListadoAsync(string criterio)
    {
        var clientesQuery = _context.Clientes.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(criterio))
        {
            var normalized = criterio.Trim().ToLower();
            clientesQuery = clientesQuery.Where(c =>
                c.Dni.ToLower().Contains(normalized) ||
                c.NombreCompleto.ToLower().Contains(normalized) ||
                (c.Telefono != null && c.Telefono.ToLower().Contains(normalized)));
        }

        var clientes = await clientesQuery
            .OrderBy(c => c.NombreCompleto)
            .Select(c => new ClienteListadoResponseDto
            {
                IdCliente = c.IdCliente,
                Dni = c.Dni,
                NombreCompleto = c.NombreCompleto,
                Telefono = c.Telefono,
                FechaRegistro = c.FechaRegistro
            })
            .ToListAsync();

        if (clientes.Count == 0) return clientes;

        var ids = clientes.Select(c => c.IdCliente).ToArray();
        var compras = await _context.Ventas
            .AsNoTracking()
            .Where(v => ids.Contains(v.IdCliente) && v.Estado != "ANULADO")
            .GroupBy(v => v.IdCliente)
            .Select(g => new { IdCliente = g.Key, Fecha = g.Max(v => v.FechaVenta) })
            .ToDictionaryAsync(g => g.IdCliente, g => (DateTime?)g.Fecha);

        foreach (var cliente in clientes)
        {
            if (compras.TryGetValue(cliente.IdCliente, out var fecha))
            {
                cliente.UltimaCompra = fecha;
            }
        }

        return clientes;
    }

    public async Task<Cliente?> ObtenerPorIdAsync(long idCliente)
    {
        return await _context.Clientes.FirstOrDefaultAsync(c => c.IdCliente == idCliente);
    }
}
