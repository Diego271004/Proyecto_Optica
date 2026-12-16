using Microsoft.EntityFrameworkCore;
using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;
using SIGEO.Infrastructure.Data;

namespace SIGEO.Infrastructure.Repositories;

public class ReporteComercialRepository : IReporteComercialRepository
{
    private static readonly TimeSpan DesfaseLima = TimeSpan.FromHours(-5);
    // Con más días que esto, la evolución de ventas se agrupa por mes para que el gráfico se lea
    private const int MaximoDiasPorDia = 62;
    private readonly SigeoDbContext _context;

    public ReporteComercialRepository(SigeoDbContext context)
    {
        _context = context;
    }

    public async Task<ReporteComercialResponseDto> GenerarAsync(
        string tipo,
        DateTime desdeUtc,
        DateTime hastaUtc,
        short? idSede)
    {
        var resultado = new ReporteComercialResponseDto
        {
            Tipo = tipo,
            Desde = desdeUtc.AddHours(-5),
            Hasta = hastaUtc.AddHours(-5).AddDays(-1),
            Sedes = await _context.Sedes
                .AsNoTracking()
                .Where(s => s.Estado == "ACTIVA" && (!idSede.HasValue || s.IdSede == idSede.Value))
                .OrderBy(s => s.IdSede)
                .Select(s => new SedeReporteDto { IdSede = s.IdSede, Nombre = s.Nombre })
                .ToListAsync()
        };

        if (tipo.Equals("ventas-consolidadas", StringComparison.OrdinalIgnoreCase))
        {
            await CargarVentasAsync(resultado, desdeUtc, hastaUtc, idSede);
        }
        else if (tipo.Equals("recaudacion-medios", StringComparison.OrdinalIgnoreCase))
        {
            await CargarRecaudacionAsync(resultado, desdeUtc, hastaUtc, idSede);
        }
        else if (tipo.Equals("pedidos-laboratorio", StringComparison.OrdinalIgnoreCase))
        {
            await CargarPedidosAsync(resultado, desdeUtc, hastaUtc, idSede);
        }
        else if (tipo.Equals("ventas-vendedora", StringComparison.OrdinalIgnoreCase))
        {
            await CargarVentasPorVendedoraAsync(resultado, desdeUtc, hastaUtc, idSede);
        }
        else if (tipo.Equals("productos-vendidos", StringComparison.OrdinalIgnoreCase))
        {
            await CargarProductosVendidosAsync(resultado, desdeUtc, hastaUtc, idSede);
        }
        else if (tipo.Equals("ingresos-egresos", StringComparison.OrdinalIgnoreCase))
        {
            await CargarIngresosEgresosAsync(resultado, desdeUtc, hastaUtc, idSede);
        }
        else
        {
            await CargarSaldosAsync(resultado, desdeUtc, hastaUtc, idSede);
        }

        return resultado;
    }

    private async Task CargarVentasAsync(ReporteComercialResponseDto resultado, DateTime desdeUtc, DateTime hastaUtc, short? idSede)
    {
        var query =
            from venta in _context.Ventas.AsNoTracking()
            join sede in _context.Sedes.AsNoTracking() on venta.IdSede equals sede.IdSede
            where venta.FechaVenta >= desdeUtc && venta.FechaVenta < hastaUtc
                && venta.Estado != "ANULADO"
                && (!idSede.HasValue || venta.IdSede == idSede.Value)
            group new { venta.Total, venta.Saldo } by new { sede.IdSede, sede.Nombre } into grupo
            select new VentaPorSedeReporteDto
            {
                IdSede = grupo.Key.IdSede,
                Sede = grupo.Key.Nombre,
                Cantidad = grupo.Count(),
                TotalVentas = grupo.Sum(x => x.Total),
                Saldo = grupo.Sum(x => x.Saldo),
                Cobrado = grupo.Sum(x => x.Total - x.Saldo)
            };

        var ventas = await query.ToListAsync();
        foreach (var sede in resultado.Sedes)
        {
            resultado.VentasPorSede.Add(ventas.FirstOrDefault(v => v.IdSede == sede.IdSede)
                ?? new VentaPorSedeReporteDto { IdSede = sede.IdSede, Sede = sede.Nombre });
        }

        resultado.CantidadVentas = resultado.VentasPorSede.Sum(v => v.Cantidad);
        resultado.TotalVentas = resultado.VentasPorSede.Sum(v => v.TotalVentas);
        resultado.TotalCobrado = resultado.VentasPorSede.Sum(v => v.Cobrado);
        resultado.SaldoPendiente = resultado.VentasPorSede.Sum(v => v.Saldo);
        foreach (var venta in resultado.VentasPorSede)
        {
            venta.Participacion = resultado.TotalVentas == 0
                ? 0
                : Math.Round(venta.TotalVentas * 100m / resultado.TotalVentas, 1);
        }

        // Detalle de cada venta del período (con cliente y vendedora) y su evolución por día
        var ventasPeriodo = await (
            from venta in _context.Ventas.AsNoTracking()
            join cliente in _context.Clientes.AsNoTracking() on venta.IdCliente equals cliente.IdCliente
            where venta.FechaVenta >= desdeUtc && venta.FechaVenta < hastaUtc
                && venta.Estado != "ANULADO"
                && (!idSede.HasValue || venta.IdSede == idSede.Value)
            orderby venta.FechaVenta descending
            select new { venta.NumeroVenta, venta.FechaVenta, cliente.NombreCompleto, venta.IdUsuario, venta.Total, venta.Saldo })
            .ToListAsync();

        var nombres = await NombresDeUsuariosAsync(ventasPeriodo.Select(v => v.IdUsuario));
        resultado.Ventas = ventasPeriodo.Select(v => new VentaReporteDto
        {
            NumeroVenta = v.NumeroVenta,
            FechaVenta = v.FechaVenta,
            Cliente = v.NombreCompleto,
            Vendedora = NombreDe(nombres, v.IdUsuario),
            Total = v.Total,
            Saldo = v.Saldo
        }).ToList();

        var inicioLima = (desdeUtc + DesfaseLima).Date;
        var finLima = (hastaUtc + DesfaseLima).Date; // exclusivo
        resultado.AgrupadoPorMes = (finLima - inicioLima).TotalDays > MaximoDiasPorDia;
        var porPeriodo = ventasPeriodo
            .GroupBy(v => ClavePeriodo((v.FechaVenta + DesfaseLima).Date, resultado.AgrupadoPorMes))
            .ToDictionary(g => g.Key, g => (Cantidad: g.Count(), Monto: g.Sum(x => x.Total)));
        for (var dia = inicioLima; dia < finLima; dia = resultado.AgrupadoPorMes ? dia.AddMonths(1) : dia.AddDays(1))
        {
            if (resultado.AgrupadoPorMes) dia = new DateTime(dia.Year, dia.Month, 1);
            string clave = ClavePeriodo(dia, resultado.AgrupadoPorMes);
            porPeriodo.TryGetValue(clave, out var datos);
            resultado.VentasPorDia.Add(new VentaDiaDto { Fecha = clave, Cantidad = datos.Cantidad, Monto = datos.Monto });
        }
    }

    private static string ClavePeriodo(DateTime fechaLima, bool porMes) =>
        porMes ? fechaLima.ToString("yyyy-MM") : fechaLima.ToString("yyyy-MM-dd");

    /// <summary>Cuánto vendió y cobró cada vendedora en el período.</summary>
    private async Task CargarVentasPorVendedoraAsync(ReporteComercialResponseDto resultado, DateTime desdeUtc, DateTime hastaUtc, short? idSede)
    {
        var ventas = await _context.Ventas.AsNoTracking()
            .Where(v => v.FechaVenta >= desdeUtc && v.FechaVenta < hastaUtc && v.Estado != "ANULADO"
                && (!idSede.HasValue || v.IdSede == idSede.Value))
            .Select(v => new { v.IdUsuario, v.Total, v.Saldo })
            .ToListAsync();

        var nombres = await NombresDeUsuariosAsync(ventas.Select(v => v.IdUsuario));
        resultado.VentasPorVendedora = ventas
            .GroupBy(v => NombreDe(nombres, v.IdUsuario))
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

        resultado.CantidadVentas = ventas.Count;
        resultado.TotalVentas = ventas.Sum(v => v.Total);
        resultado.TotalCobrado = ventas.Sum(v => v.Total - v.Saldo);
    }

    /// <summary>Productos y lunas más vendidos del período, por cantidad.</summary>
    private async Task CargarProductosVendidosAsync(ReporteComercialResponseDto resultado, DateTime desdeUtc, DateTime hastaUtc, short? idSede)
    {
        var lineas = await (
            from detalle in _context.DetallesVenta.AsNoTracking()
            join venta in _context.Ventas.AsNoTracking() on detalle.IdVenta equals venta.IdVenta
            where venta.FechaVenta >= desdeUtc && venta.FechaVenta < hastaUtc
                && venta.Estado != "ANULADO"
                && (!idSede.HasValue || venta.IdSede == idSede.Value)
            select new { detalle.TipoItem, detalle.Descripcion, detalle.Cantidad, detalle.Subtotal })
            .ToListAsync();

        resultado.ProductosVendidos = lineas
            .GroupBy(l => new { l.TipoItem, Descripcion = l.Descripcion.Trim() })
            .Select(g => new ProductoVendidoReporteDto
            {
                Descripcion = g.Key.Descripcion,
                Tipo = g.Key.TipoItem == "LUNAS_LABORATORIO" ? "Lunas" : "Producto",
                Cantidad = g.Sum(x => x.Cantidad),
                Monto = g.Sum(x => x.Subtotal)
            })
            .OrderByDescending(p => p.Cantidad)
            .ThenByDescending(p => p.Monto)
            .Take(20)
            .ToList();

        resultado.TotalVentas = lineas.Sum(l => l.Subtotal);
    }

    /// <summary>Lo cobrado en el período frente a los gastos registrados: la ganancia.</summary>
    private async Task CargarIngresosEgresosAsync(ReporteComercialResponseDto resultado, DateTime desdeUtc, DateTime hastaUtc, short? idSede)
    {
        resultado.TotalCobrado = await (
            from pago in _context.Pagos.AsNoTracking()
            join venta in _context.Ventas.AsNoTracking() on pago.IdVenta equals venta.IdVenta
            where pago.FechaPago >= desdeUtc && pago.FechaPago < hastaUtc
                && venta.Estado != "ANULADO"
                && (!idSede.HasValue || venta.IdSede == idSede.Value)
            select (decimal?)pago.MontoTotal).SumAsync() ?? 0m;

        // La fecha del egreso es un día de Lima (sin hora)
        var inicioLima = DateTime.SpecifyKind((desdeUtc + DesfaseLima).Date, DateTimeKind.Unspecified);
        var finLima = DateTime.SpecifyKind((hastaUtc + DesfaseLima).Date, DateTimeKind.Unspecified);
        resultado.EgresosPorCategoria = await _context.Egresos.AsNoTracking()
            .Where(e => e.Fecha >= inicioLima && e.Fecha < finLima && (!idSede.HasValue || e.IdSede == idSede.Value))
            .GroupBy(e => e.Categoria)
            .Select(g => new EgresoCategoriaReporteDto { Categoria = g.Key, Cantidad = g.Count(), Monto = g.Sum(e => e.Monto) })
            .OrderByDescending(e => e.Monto)
            .ToListAsync();

        resultado.TotalEgresos = resultado.EgresosPorCategoria.Sum(e => e.Monto);
        resultado.Ganancia = resultado.TotalCobrado - resultado.TotalEgresos;
    }

    private async Task<Dictionary<Guid, string>> NombresDeUsuariosAsync(IEnumerable<Guid?> ids)
    {
        var lista = ids.Where(id => id.HasValue).Select(id => id!.Value).Distinct().ToList();
        var usuarios = await _context.Usuarios.AsNoTracking()
            .Where(u => lista.Contains(u.IdUsuario))
            .Select(u => new { u.IdUsuario, u.NombreUsuario, u.Nombres, u.Apellidos })
            .ToListAsync();
        return usuarios.ToDictionary(
            u => u.IdUsuario,
            u => $"{u.Nombres} {u.Apellidos}".Trim() is { Length: > 0 } nombre ? nombre : u.NombreUsuario);
    }

    private static string NombreDe(Dictionary<Guid, string> nombres, Guid? idUsuario) =>
        idUsuario.HasValue && nombres.TryGetValue(idUsuario.Value, out var nombre) ? nombre : "Sin registrar";

    private async Task CargarRecaudacionAsync(ReporteComercialResponseDto resultado, DateTime desdeUtc, DateTime hastaUtc, short? idSede)
    {
        var query =
            from detalle in _context.DetallesPago.AsNoTracking()
            join pago in _context.Pagos.AsNoTracking() on detalle.IdPago equals pago.IdPago
            join venta in _context.Ventas.AsNoTracking() on pago.IdVenta equals venta.IdVenta
            join medio in _context.MediosPago.AsNoTracking() on detalle.IdMedioPago equals medio.IdMedioPago
            where pago.FechaPago >= desdeUtc && pago.FechaPago < hastaUtc
                && venta.Estado != "ANULADO"
                && (!idSede.HasValue || venta.IdSede == idSede.Value)
            group new { detalle.Monto, pago.IdPago } by new { medio.IdMedioPago, medio.Nombre } into grupo
            select new RecaudacionPorMedioReporteDto
            {
                IdMedioPago = grupo.Key.IdMedioPago,
                Medio = grupo.Key.Nombre,
                Monto = grupo.Sum(x => x.Monto),
                CantidadPagos = grupo.Select(x => x.IdPago).Distinct().Count()
            };

        resultado.RecaudacionPorMedio = await query.OrderByDescending(x => x.Monto).ToListAsync();
        resultado.TotalCobrado = resultado.RecaudacionPorMedio.Sum(r => r.Monto);
    }

    private async Task CargarPedidosAsync(ReporteComercialResponseDto resultado, DateTime desdeUtc, DateTime hastaUtc, short? idSede)
    {
        var query =
            from pedido in _context.Pedidos.AsNoTracking()
            join venta in _context.Ventas.AsNoTracking() on pedido.IdVenta equals venta.IdVenta
            join sede in _context.Sedes.AsNoTracking() on venta.IdSede equals sede.IdSede
            where pedido.FechaPedido >= desdeUtc && pedido.FechaPedido < hastaUtc
                && (!idSede.HasValue || venta.IdSede == idSede.Value)
            group pedido by new { sede.IdSede, sede.Nombre, pedido.Estado } into grupo
            select new PedidoPorEstadoReporteDto
            {
                IdSede = grupo.Key.IdSede,
                Sede = grupo.Key.Nombre,
                Estado = grupo.Key.Estado,
                Cantidad = grupo.Count()
            };

        resultado.PedidosPorEstado = await query
            .OrderBy(x => x.IdSede)
            .ThenBy(x => x.Estado)
            .ToListAsync();
        resultado.TotalPedidos = resultado.PedidosPorEstado.Sum(p => p.Cantidad);
    }

    private async Task CargarSaldosAsync(ReporteComercialResponseDto resultado, DateTime desdeUtc, DateTime hastaUtc, short? idSede)
    {
        resultado.SaldosPendientes = await (
            from venta in _context.Ventas.AsNoTracking()
            join cliente in _context.Clientes.AsNoTracking() on venta.IdCliente equals cliente.IdCliente
            join sede in _context.Sedes.AsNoTracking() on venta.IdSede equals sede.IdSede
            where venta.FechaVenta >= desdeUtc && venta.FechaVenta < hastaUtc
                && venta.Saldo > 0
                && venta.Estado != "ANULADO"
                && (!idSede.HasValue || venta.IdSede == idSede.Value)
            orderby venta.FechaVenta descending
            select new SaldoPendienteReporteDto
            {
                NumeroVenta = venta.NumeroVenta,
                Cliente = cliente.NombreCompleto,
                Dni = cliente.Dni,
                Sede = sede.Nombre,
                FechaVenta = venta.FechaVenta,
                Total = venta.Total,
                Saldo = venta.Saldo
            }).ToListAsync();

        resultado.CantidadSaldosPendientes = resultado.SaldosPendientes.Count;
        resultado.TotalVentas = resultado.SaldosPendientes.Sum(v => v.Total);
        resultado.SaldoPendiente = resultado.SaldosPendientes.Sum(v => v.Saldo);
    }
}
