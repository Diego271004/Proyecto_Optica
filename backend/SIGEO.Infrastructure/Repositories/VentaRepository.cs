using SIGEO.Application.DTOs;
using Microsoft.EntityFrameworkCore;
using SIGEO.Application.Interfaces;
using SIGEO.Application.Validation;
using SIGEO.Domain.Entities;
using SIGEO.Infrastructure.Data;

namespace SIGEO.Infrastructure.Repositories;

/// <summary>
/// Acceso a datos de ventas (HU-04). Todo el acceso es asíncrono de extremo a extremo y
/// los errores de base de datos se propagan: no existe respaldo en memoria (semana 6).
/// </summary>
public class VentaRepository : IVentaRepository
{
    private readonly SigeoDbContext _context;

    public VentaRepository(SigeoDbContext context)
    {
        _context = context;
    }

    /// <summary>
    /// RN-15: cada sede registra las ventas de su cuaderno de contingencia en orden. Se comprueba dentro de la
    /// transacción y después del bloqueo de la tabla venta, así dos instancias no pueden colar una fuera de orden.
    /// </summary>
    private async Task ExigirOrdenContingenciaAsync(Venta venta)
    {
        if (venta.Origen != "CONTINGENCIA" || !venta.FechaOperacion.HasValue) return;

        var delCuaderno = _context.Ventas.AsNoTracking()
            .Where(v => v.Origen == "CONTINGENCIA" && v.Estado != "ANULADO" && v.IdSede == venta.IdSede);

        // Sin duplicados: la misma anotación (cliente, hora anotada y total) no se registra dos veces
        var repetida = await delCuaderno
            .Where(v => v.FechaOperacion == venta.FechaOperacion && v.IdCliente == venta.IdCliente && v.Total == venta.Total)
            .Select(v => v.NumeroVenta)
            .FirstOrDefaultAsync();
        if (repetida != null)
        {
            throw new ArgumentException($"ESTA VENTA DEL CUADERNO YA FUE REGISTRADA ({repetida})");
        }

        var ultima = await delCuaderno.MaxAsync(v => v.FechaOperacion);
        if (ultima.HasValue && venta.FechaOperacion.Value < ultima.Value)
        {
            throw new ArgumentException(
                $"REGISTRE LAS VENTAS DEL CUADERNO EN ORDEN: LA ÚLTIMA REGISTRADA EN ESTA SEDE ES DEL {HoraLima.DesdeUtc(ultima.Value):dd/MM/yyyy HH:mm}");
        }
    }

    public async Task<Venta> InsertarAsync(Venta venta)
    {
        await _context.Ventas.AddAsync(venta);
        await _context.SaveChangesAsync();
        return venta;
    }

    /// <summary>
    /// Descuenta el stock de la sede y registra la venta en una sola transacción.
    /// Si falta stock lanza <see cref="InvalidOperationException"/> (MSG de stock insuficiente) y revierte.
    /// </summary>
    public async Task<Venta> RegistrarVentaTransaccionalAsync(Venta venta, List<(long IdProducto, int Cantidad)> deduccionesStock)
    {
        await using var transaction = await _context.Database.BeginTransactionAsync();
        try
        {
            await _context.Database.ExecuteSqlRawAsync("LOCK TABLE venta IN SHARE ROW EXCLUSIVE MODE");
            await ExigirOrdenContingenciaAsync(venta);
            venta.NumeroVenta = await GenerarNumeroVentaCorrelativoAsync();

            foreach (var (idProducto, cantidad) in deduccionesStock)
            {
                var inventario = await _context.Inventarios
                    .Include(i => i.Producto)
                    .FirstOrDefaultAsync(i => i.IdProducto == idProducto && i.IdSede == venta.IdSede);

                if (inventario == null)
                {
                    var prod = await _context.Productos.FirstOrDefaultAsync(p => p.IdProducto == idProducto);
                    string nombre = prod?.Nombre ?? $"Producto #{idProducto}";
                    throw new InvalidOperationException($"STOCK INSUFICIENTE: No existe inventario registrado para '{nombre}' en la sede {venta.IdSede}.");
                }

                if (inventario.StockActual < cantidad)
                {
                    string nombre = inventario.Producto?.Nombre ?? $"Producto #{idProducto}";
                    throw new InvalidOperationException($"STOCK INSUFICIENTE: El producto '{nombre}' solo cuenta con {inventario.StockActual} unidades disponibles en la sede.");
                }

                inventario.StockActual -= cantidad;
                inventario.FechaActualizacion = DateTime.UtcNow;

                var producto = await _context.Productos.FirstOrDefaultAsync(p => p.IdProducto == idProducto);
                if (producto != null)
                {
                    producto.Stock = Math.Max(0, producto.Stock - cantidad);
                }
            }

            await _context.Ventas.AddAsync(venta);
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();
            return venta;
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

    public async Task<Venta?> ObtenerPorIdAsync(long idVenta)
    {
        return await _context.Ventas
            .Include(v => v.Detalles)
            .Include(v => v.Pagos)
                .ThenInclude(p => p.Detalles)
            .FirstOrDefaultAsync(v => v.IdVenta == idVenta);
    }

    public async Task<List<Venta>> ObtenerPorClienteAsync(long idCliente)
    {
        return await _context.Ventas
            .Include(v => v.Detalles)
            .Where(v => v.IdCliente == idCliente)
            .OrderByDescending(v => v.FechaVenta)
            .ToListAsync();
    }

    /// <summary>
    /// Historial de ventas filtrado y paginado en la base (RNF-05, RNF-15): devuelve solo las columnas
    /// de la tabla y una página, con el total para el paginador.
    /// </summary>
    public async Task<PaginaVentasDto> ListarPaginaAsync(FiltroVentasDto filtro)
    {
        var ventas = _context.Ventas.AsNoTracking();
        if (filtro.IdSede.HasValue) ventas = ventas.Where(v => v.IdSede == filtro.IdSede.Value);
        if (filtro.IdUsuario.HasValue) ventas = ventas.Where(v => v.IdUsuario == filtro.IdUsuario.Value);
        if (filtro.Desde.HasValue)
        {
            var desde = HoraLima.AUtc(filtro.Desde.Value.Date);
            ventas = ventas.Where(v => v.FechaVenta >= desde);
        }
        if (filtro.Hasta.HasValue)
        {
            var hasta = HoraLima.AUtc(filtro.Hasta.Value.Date.AddDays(1));
            ventas = ventas.Where(v => v.FechaVenta < hasta);
        }
        ventas = (filtro.EstadoPago ?? "TODAS").ToUpperInvariant() switch
        {
            "CON_SALDO" => ventas.Where(v => v.Estado != "ANULADO" && v.Saldo > 0),
            "PENDIENTE" => ventas.Where(v => v.Estado != "ANULADO" && v.Saldo > 0 && v.Saldo >= v.Total),
            "PARCIAL" => ventas.Where(v => v.Estado != "ANULADO" && v.Saldo > 0 && v.Saldo < v.Total),
            "PAGADA" => ventas.Where(v => v.Estado != "ANULADO" && v.Saldo <= 0),
            "ANULADA" => ventas.Where(v => v.Estado == "ANULADO"),
            _ => ventas,
        };

        var filas =
            from v in ventas
            join c in _context.Clientes on v.IdCliente equals c.IdCliente into cs
            from c in cs.DefaultIfEmpty()
            join u in _context.Usuarios on v.IdUsuario equals (Guid?)u.IdUsuario into us
            from u in us.DefaultIfEmpty()
            select new { v, c, u };

        if (!string.IsNullOrWhiteSpace(filtro.Vendedora))
        {
            string vendedora = filtro.Vendedora.Trim();
            filas = filas.Where(f => f.u != null && f.u.NombreUsuario == vendedora);
        }
        if (!string.IsNullOrWhiteSpace(filtro.Texto))
        {
            // Se escapan los comodines para buscar el texto tal como lo escribió la usuaria
            string patron = "%" + filtro.Texto.Trim().Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_") + "%";
            filas = filas.Where(f =>
                EF.Functions.ILike(f.v.NumeroVenta, patron) ||
                (f.c != null && (EF.Functions.ILike(f.c.NombreCompleto, patron) || EF.Functions.ILike(f.c.Dni, patron))));
        }

        int tamano = Math.Clamp(filtro.Tamano, 1, FiltroVentasDto.TamanoMaximo);
        int total = await filas.CountAsync();
        int ultima = Math.Max(1, (int)Math.Ceiling(total / (double)tamano));
        int pagina = Math.Clamp(filtro.Pagina, 1, ultima);

        var pagina_ = await filas
            .OrderByDescending(f => f.v.FechaVenta).ThenByDescending(f => f.v.IdVenta)
            .Skip((pagina - 1) * tamano).Take(tamano)
            .Select(f => new VentaListadoDto
            {
                IdVenta = f.v.IdVenta,
                IdCliente = f.v.IdCliente,
                NombreCliente = f.c != null ? f.c.NombreCompleto : "",
                DniCliente = f.c != null ? f.c.Dni : "",
                NumeroVenta = f.v.NumeroVenta,
                FechaVenta = f.v.FechaVenta,
                FechaOperacion = f.v.FechaOperacion,
                Total = f.v.Total,
                Saldo = f.v.Saldo,
                Estado = f.v.Estado,
                TieneLunas = f.v.TieneLunas,
                TienePedido = _context.Pedidos.Any(p => p.IdVenta == f.v.IdVenta),
                Origen = f.v.Origen,
                VendedoraUsuario = f.u != null ? f.u.NombreUsuario : null,
                VendedoraNombre = f.u != null ? (f.u.Nombres + " " + f.u.Apellidos).Trim() : null,
            })
            .ToListAsync();

        foreach (var fila in pagina_)
        {
            if (string.IsNullOrEmpty(fila.VendedoraNombre)) fila.VendedoraNombre = fila.VendedoraUsuario;
        }
        return new PaginaVentasDto { Ventas = pagina_, Total = total, Pagina = pagina, Tamano = tamano };
    }

    private async Task<string> GenerarNumeroVentaCorrelativoAsync()
    {
        var numeros = await _context.Ventas
            .AsNoTracking()
            .Select(v => v.NumeroVenta)
            .ToListAsync();

        long mayorNumero = 1850;
        foreach (var numero in numeros)
        {
            if (numero.StartsWith("V-", StringComparison.Ordinal) &&
                long.TryParse(numero.AsSpan(2), out long correlativo))
            {
                mayorNumero = Math.Max(mayorNumero, correlativo);
            }
        }

        return $"V-{mayorNumero + 1:D6}";
    }

    public async Task ActualizarAsync(Venta venta)
    {
        _context.Ventas.Update(venta);
        await _context.SaveChangesAsync();
    }

    public async Task ActualizarVentaTransaccionalAsync(
        Venta venta,
        List<DetalleVenta> nuevosDetalles,
        List<(long IdProducto, int Cambio)> cambiosStock)
    {
        await using var transaction = await _context.Database.BeginTransactionAsync();
        try
        {
            await AplicarCambiosStockAsync(venta.IdSede, cambiosStock);
            _context.DetallesVenta.RemoveRange(venta.Detalles);
            venta.Detalles = nuevosDetalles;
            _context.Ventas.Update(venta);
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

    public async Task AnularVentaTransaccionalAsync(
        Venta venta,
        List<(long IdProducto, int Cambio)> cambiosStock,
        Pedido? pedidoAnulado = null)
    {
        await using var transaction = await _context.Database.BeginTransactionAsync();
        try
        {
            await AplicarCambiosStockAsync(venta.IdSede, cambiosStock);
            _context.Ventas.Update(venta);
            if (pedidoAnulado != null)
            {
                _context.Pedidos.Update(pedidoAnulado);
            }
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

    private async Task AplicarCambiosStockAsync(short idSede, List<(long IdProducto, int Cambio)> cambiosStock)
    {
        foreach (var (idProducto, cambio) in cambiosStock.Where(c => c.Cambio != 0))
        {
            var inventario = await _context.Inventarios
                .Include(i => i.Producto)
                .FirstOrDefaultAsync(i => i.IdProducto == idProducto && i.IdSede == idSede);

            if (inventario == null)
            {
                throw new InvalidOperationException($"NO EXISTE INVENTARIO PARA EL PRODUCTO #{idProducto} EN ESTA SEDE");
            }

            if (cambio > 0 && inventario.StockActual < cambio)
            {
                string nombre = inventario.Producto?.Nombre ?? $"Producto #{idProducto}";
                throw new InvalidOperationException($"STOCK INSUFICIENTE: El producto '{nombre}' solo cuenta con {inventario.StockActual} unidades disponibles en la sede.");
            }

            inventario.StockActual -= cambio;
            inventario.FechaActualizacion = DateTime.UtcNow;
            if (inventario.Producto != null)
            {
                inventario.Producto.Stock = Math.Max(0, inventario.Producto.Stock - cambio);
            }
        }
    }
}
