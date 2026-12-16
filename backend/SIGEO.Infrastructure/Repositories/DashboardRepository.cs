using Microsoft.EntityFrameworkCore;
using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;
using SIGEO.Infrastructure.Data;

namespace SIGEO.Infrastructure.Repositories;

/// <summary>Consultas de agregación del panel. Todas son de solo lectura y asíncronas.</summary>
public class DashboardRepository : IDashboardRepository
{
    private readonly SigeoDbContext _context;
    private readonly IPedidoRepository _pedidoRepository;

    public DashboardRepository(SigeoDbContext context, IPedidoRepository pedidoRepository)
    {
        _context = context;
        _pedidoRepository = pedidoRepository;
    }

    public async Task<DashboardSedeResponseDto?> ObtenerPorSedeAsync(short idSede, DateTime desdeUtc, DateTime hastaUtc)
    {
        var sede = await _context.Sedes.AsNoTracking().FirstOrDefaultAsync(s => s.IdSede == idSede);
        if (sede == null) return null;

        var panel = new DashboardSedeResponseDto { IdSede = sede.IdSede, NombreSede = sede.Nombre, FechaConsultaUtc = DateTime.UtcNow };

        var ventasHoy = _context.Ventas.AsNoTracking()
            .Where(v => v.IdSede == idSede && v.FechaVenta >= desdeUtc && v.FechaVenta < hastaUtc && v.Estado != "ANULADO");
        panel.VentasHoyCantidad = await ventasHoy.CountAsync();
        panel.VentasHoyMonto = await ventasHoy.SumAsync(v => (decimal?)v.Total) ?? 0m;

        var pagosHoy = _context.Pagos.AsNoTracking()
            .Where(p => p.FechaPago >= desdeUtc && p.FechaPago < hastaUtc)
            .Join(_context.Ventas.Where(v => v.IdSede == idSede && v.Estado != "ANULADO"), p => p.IdVenta, v => v.IdVenta, (p, v) => p);
        panel.CobradoHoy = await pagosHoy.SumAsync(p => (decimal?)p.MontoTotal) ?? 0m;

        panel.CobradoPorMedio = await pagosHoy
            .SelectMany(p => p.Detalles)
            .Join(_context.MediosPago, d => d.IdMedioPago, m => m.IdMedioPago, (d, m) => new { m.Nombre, d.Monto })
            .GroupBy(x => x.Nombre)
            .Select(g => new CobroMedioDto { Medio = g.Key, Monto = g.Sum(x => x.Monto) })
            .OrderByDescending(c => c.Monto)
            .ToListAsync();

        var conSaldo = _context.Ventas.AsNoTracking().Where(v => v.IdSede == idSede && v.Saldo > 0 && v.Estado != "ANULADO");
        panel.SaldosPendientes = await conSaldo.SumAsync(v => (decimal?)v.Saldo) ?? 0m;
        panel.SaldosPendientesVentas = await conSaldo.CountAsync();

        panel.PedidosListosLista = await ConsultarPedidosAsync(new[] { "LISTO" }, soloVencidosHasta: null, idSede: idSede, limite: 10);
        panel.PedidosListos = await ContarPedidosAsync("LISTO", idSede, conSaldo: false);
        panel.PedidosListosConSaldo = await ContarPedidosAsync("LISTO", idSede, conSaldo: true);
        var pendientesPedido = await _pedidoRepository.ObtenerVentasPendientesDePedidoAsync(idSede);
        panel.VentasPendientesPedido = pendientesPedido.Count;
        panel.VentasPendientesPedidoLista = pendientesPedido.Take(5).ToList();

        var bajos = _context.Inventarios.AsNoTracking()
            .Where(i => i.IdSede == idSede && i.StockActual <= i.StockMinimo && i.Producto != null && i.Producto.Estado == "ACTIVO");
        panel.ProductosStockBajo = await bajos.CountAsync();
        panel.StockBajoLista = await bajos
            .OrderBy(i => i.StockActual)
            .Select(i => new StockBajoDto { Producto = i.Producto!.Nombre, StockActual = i.StockActual, StockMinimo = i.StockMinimo })
            .Take(10)
            .ToListAsync();

        await CargarGraficosAsync(panel, idSede, desdeUtc, hastaUtc);
        return panel;
    }

    /// <summary>
    /// Ventas de los últimos 7 días (hoy incluido), día por día en hora de Lima, y ventas de hoy
    /// por vendedora. «desdeUtc» es el inicio del día de hoy en Lima expresado en UTC.
    /// </summary>
    private async Task CargarGraficosAsync(DashboardSedeResponseDto panel, short idSede, DateTime desdeUtc, DateTime hastaUtc)
    {
        var desfaseLima = TimeSpan.FromHours(-5);
        var ventas = await _context.Ventas.AsNoTracking()
            .Where(v => v.IdSede == idSede && v.FechaVenta >= desdeUtc.AddDays(-6) && v.FechaVenta < hastaUtc && v.Estado != "ANULADO")
            .Select(v => new { v.FechaVenta, v.Total, v.Saldo, v.IdUsuario })
            .ToListAsync();

        var hoyLima = (desdeUtc + desfaseLima).Date;
        for (int atras = 6; atras >= 0; atras--)
        {
            var dia = hoyLima.AddDays(-atras);
            var delDia = ventas.Where(v => (v.FechaVenta + desfaseLima).Date == dia).ToList();
            panel.VentasUltimosDias.Add(new VentaDiaDto
            {
                Fecha = dia.ToString("yyyy-MM-dd"),
                Cantidad = delDia.Count,
                Monto = delDia.Sum(v => v.Total)
            });
        }

        var deHoy = ventas.Where(v => v.FechaVenta >= desdeUtc).ToList();
        var ids = deHoy.Where(v => v.IdUsuario.HasValue).Select(v => v.IdUsuario!.Value).Distinct().ToList();
        var usuarios = await _context.Usuarios.AsNoTracking()
            .Where(u => ids.Contains(u.IdUsuario))
            .Select(u => new { u.IdUsuario, u.NombreUsuario, u.Nombres, u.Apellidos })
            .ToListAsync();
        var nombres = usuarios.ToDictionary(u => u.IdUsuario, u => $"{u.Nombres} {u.Apellidos}".Trim() is { Length: > 0 } n ? n : u.NombreUsuario);

        panel.VentasHoyPorVendedora = deHoy
            .GroupBy(v => v.IdUsuario.HasValue && nombres.TryGetValue(v.IdUsuario.Value, out var nombre) ? nombre : "Sin registrar")
            .Select(g => new VentaVendedoraDto
            {
                Vendedora = g.Key,
                Cantidad = g.Count(),
                Monto = g.Sum(x => x.Total),
                Cobrado = g.Sum(x => x.Total - x.Saldo),
                TicketPromedio = Math.Round(g.Sum(x => x.Total) / g.Count(), 2)
            })
            .OrderByDescending(v => v.Monto)
            .ToList();
    }

    private async Task<int> ContarPedidosAsync(string estado, short idSede, bool conSaldo)
    {
        var pedidos = from p in _context.Pedidos.AsNoTracking()
                join v in _context.Ventas on p.IdVenta equals v.IdVenta
                where v.IdSede == idSede && v.Estado != "ANULADO" && p.Estado == estado
                select p;
        if (conSaldo) pedidos = pedidos.Where(p => p.Saldo > 0);
        return await pedidos.CountAsync();
    }

    private async Task<List<PedidoPanelDto>> ConsultarPedidosAsync(
        string[] estados, DateTime? soloVencidosHasta, short? idSede, int limite)
    {
        var consulta = from p in _context.Pedidos.AsNoTracking()
                join v in _context.Ventas on p.IdVenta equals v.IdVenta
                join s in _context.Sedes on v.IdSede equals s.IdSede
                join c in _context.Clientes on v.IdCliente equals c.IdCliente
                join l in _context.LaboratoriosOpticos on p.IdLaboratorio equals l.IdLaboratorio
                where estados.Contains(p.Estado) && v.Estado != "ANULADO"
                select new { p, v.IdSede, Sede = s.Nombre, Cliente = c.NombreCompleto, Laboratorio = l.Nombre };

        if (idSede.HasValue) consulta = consulta.Where(x => x.IdSede == idSede.Value);
        if (soloVencidosHasta.HasValue) consulta = consulta.Where(x => x.p.FechaEstimada < soloVencidosHasta.Value);

        return await consulta
            .OrderBy(x => x.p.FechaEstimada)
            .Take(limite)
            .Select(x => new PedidoPanelDto
            {
                IdPedido = x.p.IdPedido,
                NumeroPedido = x.p.NumeroPedido,
                Sede = x.Sede,
                Cliente = x.Cliente,
                Laboratorio = x.Laboratorio,
                FechaEstimada = x.p.FechaEstimada,
                Saldo = x.p.Saldo,
                Estado = x.p.Estado
            })
            .ToListAsync();
    }
}
