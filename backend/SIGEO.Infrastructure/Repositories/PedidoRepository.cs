using Microsoft.EntityFrameworkCore;
using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;
using SIGEO.Domain.Entities;
using SIGEO.Infrastructure.Data;

namespace SIGEO.Infrastructure.Repositories;

public class PedidoRepository : IPedidoRepository
{
    private readonly SigeoDbContext _context;

    public PedidoRepository(SigeoDbContext context)
    {
        _context = context;
    }

    public async Task<Pedido> InsertarAsync(Pedido pedido)
    {
        await using var transaction = await _context.Database.BeginTransactionAsync();
        try
        {
            await _context.Database.ExecuteSqlRawAsync("LOCK TABLE pedido IN SHARE ROW EXCLUSIVE MODE");
            pedido.NumeroPedido = await GenerarNumeroPedidoCorrelativoAsync();
            await _context.Pedidos.AddAsync(pedido);
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();
            return pedido;
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

    public async Task<Pedido?> ObtenerPorIdAsync(long idPedido)
    {
        return await _context.Pedidos.FirstOrDefaultAsync(p => p.IdPedido == idPedido);
    }

    public async Task<Pedido?> ObtenerPorVentaAsync(long idVenta)
    {
        return await _context.Pedidos.FirstOrDefaultAsync(p => p.IdVenta == idVenta);
    }

    public async Task<List<Pedido>> ObtenerPorClienteAsync(long idCliente)
    {
        var idsVentasCliente = await _context.Ventas
            .Where(v => v.IdCliente == idCliente)
            .Select(v => v.IdVenta)
            .ToListAsync();

        return await _context.Pedidos
            .Where(p => idsVentasCliente.Contains(p.IdVenta))
            .OrderByDescending(p => p.FechaPedido)
            .ToListAsync();
    }

    public async Task<List<Pedido>> ObtenerTodosAsync()
    {
        return await _context.Pedidos.OrderByDescending(p => p.FechaPedido).ToListAsync();
    }

    public async Task<List<VentaPendientePedidoResponseDto>> ObtenerVentasPendientesDePedidoAsync(short? idSede = null)
    {
        // El anticipo se calcula con una subconsulta (SUM con COALESCE): una venta de lunas que
        // todavía no tiene pagos muestra anticipo 0 en lugar de provocar un error de valor nulo.
        var consulta =
            from venta in _context.Ventas.AsNoTracking()
            join cliente in _context.Clientes.AsNoTracking() on venta.IdCliente equals cliente.IdCliente
            where venta.TieneLunas
                && venta.Estado != "ANULADO"
                && (!idSede.HasValue || venta.IdSede == idSede.Value)
                && !_context.Pedidos.Any(pedido => pedido.IdVenta == venta.IdVenta)
            orderby venta.FechaVenta descending
            select new VentaPendientePedidoResponseDto
            {
                IdVenta = venta.IdVenta,
                IdCliente = venta.IdCliente,
                NumeroVenta = venta.NumeroVenta,
                ClienteNombre = cliente.NombreCompleto,
                ClienteDni = cliente.Dni,
                FechaVenta = venta.FechaVenta,
                Total = venta.Total,
                Anticipo = _context.Pagos
                    .Where(pago => pago.IdVenta == venta.IdVenta)
                    .Sum(pago => (decimal?)pago.MontoTotal) ?? 0m,
                Saldo = venta.Saldo,
                TieneLunas = venta.TieneLunas
            };

        return await consulta.ToListAsync();
    }

    /// <summary>
    /// Pedidos con los datos que muestran Pedidos y Entregas, en dos consultas: los pedidos con su venta,
    /// cliente, laboratorio y entrega, y luego la descripción de las lunas. No carga las ventas
    /// completas ni consulta la entrega pedido por pedido, para que el tiempo no crezca con el historial.
    /// </summary>
    public async Task<List<PedidoParaEntregaResponseDto>> ListarParaEntregaAsync(short? idSede = null, string? estado = null)
    {
        var consulta =
            from pedido in _context.Pedidos.AsNoTracking()
            join venta in _context.Ventas.AsNoTracking() on pedido.IdVenta equals venta.IdVenta
            join cliente in _context.Clientes.AsNoTracking() on venta.IdCliente equals cliente.IdCliente into clientes
            from cliente in clientes.DefaultIfEmpty()
            join laboratorio in _context.LaboratoriosOpticos.AsNoTracking() on pedido.IdLaboratorio equals laboratorio.IdLaboratorio into laboratorios
            from laboratorio in laboratorios.DefaultIfEmpty()
            where !idSede.HasValue || venta.IdSede == idSede.Value
            select new { pedido, venta, cliente, laboratorio };

        if (!string.IsNullOrWhiteSpace(estado))
        {
            var estadoNormalizado = estado.Trim().ToUpperInvariant();
            consulta = consulta.Where(x => x.pedido.Estado == estadoNormalizado);
        }

        var pedidos = await consulta
            .OrderByDescending(x => x.pedido.FechaPedido)
            .Select(x => new PedidoParaEntregaResponseDto
            {
                IdPedido = x.pedido.IdPedido,
                NumeroPedido = x.pedido.NumeroPedido,
                IdVenta = x.pedido.IdVenta,
                NumeroVenta = x.venta.NumeroVenta,
                IdCliente = x.venta.IdCliente,
                ClienteNombre = x.cliente != null ? x.cliente.NombreCompleto : "Cliente",
                ClienteDni = x.cliente != null ? x.cliente.Dni : string.Empty,
                LaboratorioNombre = x.laboratorio != null ? x.laboratorio.Nombre : "Laboratorio Óptico",
                FechaPedido = x.pedido.FechaPedido,
                FechaEstimada = x.pedido.FechaEstimada,
                Total = x.pedido.Total,
                Saldo = x.venta.Saldo, // saldo actual de la venta
                Estado = x.pedido.Estado,
                FechaEntrega = _context.Entregas
                    .Where(e => e.IdPedido == x.pedido.IdPedido)
                    .OrderByDescending(e => e.FechaHora)
                    .Select(e => (DateTime?)e.FechaHora)
                    .FirstOrDefault(),
                Observaciones = _context.Entregas
                    .Where(e => e.IdPedido == x.pedido.IdPedido)
                    .OrderByDescending(e => e.FechaHora)
                    .Select(e => e.Observaciones)
                    .FirstOrDefault() ?? x.pedido.Observaciones
            })
            .ToListAsync();

        var idsVenta = pedidos.Select(p => p.IdVenta).Distinct().ToList();
        var lunasPorVenta = (await _context.DetallesVenta.AsNoTracking()
                .Where(d => idsVenta.Contains(d.IdVenta) && d.TipoItem == "LUNAS_LABORATORIO")
                .OrderBy(d => d.IdDetalleVenta)
                .Select(d => new { d.IdVenta, d.Descripcion })
                .ToListAsync())
            .GroupBy(d => d.IdVenta)
            .ToDictionary(g => g.Key, g => string.Join(" + ", g.Select(d => d.Descripcion)));

        foreach (var p in pedidos)
        {
            p.Descripcion = lunasPorVenta.TryGetValue(p.IdVenta, out var descripcion) ? descripcion : string.Empty;
        }
        return pedidos;
    }

    private async Task<string> GenerarNumeroPedidoCorrelativoAsync()
    {
        var numeros = await _context.Pedidos
            .AsNoTracking()
            .Select(p => p.NumeroPedido)
            .ToListAsync();

        long mayorNumero = 0;
        foreach (var numero in numeros)
        {
            if (numero.StartsWith("PED-", StringComparison.Ordinal) &&
                long.TryParse(numero.AsSpan(4), out long correlativo))
            {
                mayorNumero = Math.Max(mayorNumero, correlativo);
            }
        }

        return $"PED-{mayorNumero + 1:D6}";
    }

    public async Task ActualizarAsync(Pedido pedido)
    {
        _context.Pedidos.Update(pedido);
        await _context.SaveChangesAsync();
    }
}
