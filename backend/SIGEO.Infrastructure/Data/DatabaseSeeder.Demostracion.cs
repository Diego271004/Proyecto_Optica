using Microsoft.EntityFrameworkCore;
using SIGEO.Domain.Entities;

namespace SIGEO.Infrastructure.Data;

/// <summary>
/// Datos de demostración (en desarrollo, o en producción con Sembrador__DatosEjemplo), coherentes con el SRS:
/// - cada venta guarda la usuaria que la registró (RD-10, RF-18);
/// - el saldo es el total menos los pagos registrados (RN-03, RF-14);
/// - las lunas llevan su tipo y una receta del mismo cliente, que también usa su pedido (RF-05, RF-10, RN-12).
/// Una base creada con una versión anterior se corrige con la misma tabla de ventas, sin duplicar datos.
/// </summary>
public static partial class DatabaseSeeder
{
    private static readonly Guid Administradora = Guid.Parse("11111111-1111-1111-1111-111111111111");
    private static readonly Guid Vendedora = Guid.Parse("22222222-2222-2222-2222-222222222222");

    private sealed record ClienteDemo(string Dni, string Nombre, string Celular, decimal? Adicion);

    // Pedido: número, RUC del laboratorio, días hasta la fecha estimada (negativo = vencido) y estado
    private sealed record VentaDemo(
        string Numero, string Dni, Guid Usuario, int DiasAtras, string? Producto, decimal Lunas, string? TipoLuna,
        decimal Descuento, decimal Pagado, short Medio, (string Numero, string Ruc, int Estimada, string Estado)? Pedido);

    private static readonly ClienteDemo[] ClientesDemo =
    {
        new("45781236", "María López Ramos", "964123456", 1.00m),
        new("71234567", "Jorge Ramírez Salas", "987654321", null),
        new("08765432", "Ana Morales Vega", "951847236", null),
        new("46001234", "Carlos Pérez Díaz", "955120330", null),
        new("47002345", "Luis Huamán Rojas", "944220118", null),
    };

    private const string LabAndina = "20601234561", LabCentro = "20609876543";

    private static readonly VentaDemo[] VentasDemo =
    {
        new("V-001851", "45781236", Vendedora, 2, "MO-2045", 195m, "MULTIFOCAL", 5m, 150m, 1, ("PED-000001", LabAndina, 1, "EN_LABORATORIO")),
        new("V-001852", "71234567", Vendedora, 0, "MO-2045", 0m, null, 0m, 220m, 1, null),
        new("V-001853", "08765432", Administradora, 0, "MO-3110", 0m, null, 0m, 260m, 2, null),
        new("V-001854", "46001234", Vendedora, 0, "MO-3110", 0m, null, 0m, 260m, 5, null),
        new("V-001855", "47002345", Vendedora, 0, "GS-0870", 0m, null, 0m, 150m, 1, null),
        new("V-001856", "45781236", Administradora, 0, "ES-010", 0m, null, 0m, 15m, 1, null),
        new("V-001857", "71234567", Vendedora, 6, "MO-2045", 160m, "MONOFOCAL", 0m, 150m, 1, ("PED-000002", LabCentro, -3, "EN_LABORATORIO")),
        new("V-001858", "08765432", Vendedora, 5, "MO-2045", 190m, "MONOFOCAL", 0m, 150m, 2, ("PED-000003", LabAndina, -2, "EN_LABORATORIO")),
        new("V-001859", "46001234", Administradora, 8, "MO-2045", 80m, "MONOFOCAL", 0m, 300m, 1, ("PED-000004", LabAndina, -4, "LISTO")),
        new("V-001860", "47002345", Vendedora, 7, null, 245m, "MONOFOCAL", 0m, 180m, 1, ("PED-000005", LabCentro, -3, "LISTO")),
    };

    private static Task<bool> HayVentasDeDemostracionAsync(SigeoDbContext context)
    {
        var numeros = VentasDemo.Select(v => v.Numero).ToArray();
        return context.Ventas.AnyAsync(v => numeros.Contains(v.NumeroVenta));
    }

    private static async Task SembrarDemostracionAsync(SigeoDbContext context)
    {
        // Las cuentas se buscan por su usuario: en producción la administradora no tiene un identificador fijo
        var administradora = await context.Usuarios.Where(u => u.NombreUsuario == "nsantos").Select(u => u.IdUsuario).FirstAsync();
        var vendedora = await context.Usuarios.Where(u => u.NombreUsuario == "lperez").Select(u => u.IdUsuario).FirstAsync();

        var recetas = new Dictionary<string, Prescripcion>();
        foreach (var c in ClientesDemo)
        {
            recetas[c.Dni] = await AsegurarRecetaAsync(context, await AsegurarClienteAsync(context, c), c.Adicion);
        }

        var productos = await context.Productos.Where(p => p.Codigo.StartsWith("MO-") || p.Codigo == "GS-0870" || p.Codigo == "ES-010")
            .ToDictionaryAsync(p => p.Codigo);
        var ahora = DateTime.UtcNow;
        for (int i = 0; i < VentasDemo.Length; i++)
        {
            var d = VentasDemo[i] with { Usuario = VentasDemo[i].Usuario == Administradora ? administradora : vendedora };
            var receta = recetas[d.Dni];
            var venta = await context.Ventas.Include(v => v.Detalles).Include(v => v.Pagos)
                            .FirstOrDefaultAsync(v => v.NumeroVenta == d.Numero)
                        ?? CrearVentaDemo(context, d, receta, productos, d.DiasAtras == 0 ? ahora.AddMinutes(-20 - 4 * i) : ahora.AddDays(-d.DiasAtras));
            CorregirVentaDemo(venta, d, receta, productos);
            await context.SaveChangesAsync();
            await AsegurarPagosDemoAsync(context, venta, d);
            if (d.Pedido is { } p) await AsegurarPedidoDemoAsync(context, venta, receta, p, ahora);
        }
        await context.SaveChangesAsync();
    }

    private static async Task<Cliente> AsegurarClienteAsync(SigeoDbContext context, ClienteDemo c)
    {
        var cliente = await context.Clientes.FirstOrDefaultAsync(x => x.Dni == c.Dni);
        if (cliente == null)
        {
            cliente = new Cliente { Dni = c.Dni, NombreCompleto = c.Nombre, FechaRegistro = DateTime.UtcNow.AddDays(-10), IdSedeRegistro = 1 };
            context.Clientes.Add(cliente);
        }
        cliente.Telefono = c.Celular; // las bases anteriores lo guardaban con espacios (CUS-09: 9 dígitos)
        await context.SaveChangesAsync();
        return cliente;
    }

    private static async Task<Prescripcion> AsegurarRecetaAsync(SigeoDbContext context, Cliente cliente, decimal? adicion)
    {
        var receta = await context.Prescripciones.Where(p => p.IdCliente == cliente.IdCliente)
            .OrderBy(p => p.IdPrescripcion).FirstOrDefaultAsync();
        if (receta != null) return receta;
        receta = new Prescripcion
        {
            IdCliente = cliente.IdCliente, FechaPrescripcion = DateTime.UtcNow.AddDays(-9),
            OdEsfera = -1.50m, OdCilindro = -0.75m, OdEje = 90, OiEsfera = -1.25m, OiCilindro = -0.50m, OiEje = 85,
            Adicion = adicion, DistanciaPupilar = 62.00m, Observaciones = "Uso permanente / Tratamiento antirreflejo"
        };
        context.Prescripciones.Add(receta);
        await context.SaveChangesAsync();
        return receta;
    }

    private static Venta CrearVentaDemo(SigeoDbContext context, VentaDemo d, Prescripcion receta, Dictionary<string, Producto> productos, DateTime fecha)
    {
        var venta = new Venta { IdCliente = receta.IdCliente, IdSede = 1, NumeroVenta = d.Numero, FechaVenta = fecha };
        if (d.Producto != null)
        {
            var p = productos[d.Producto];
            venta.Detalles.Add(new DetalleVenta { IdProducto = p.IdProducto, TipoItem = "PRODUCTO", Descripcion = p.Nombre, Cantidad = 1 });
        }
        context.Ventas.Add(venta);
        return venta;
    }

    /// <summary>Deja las líneas, los montos y la usuaria de la venta como indica la tabla de demostración.</summary>
    private static void CorregirVentaDemo(Venta venta, VentaDemo d, Prescripcion receta, Dictionary<string, Producto> productos)
    {
        venta.IdUsuario ??= d.Usuario;
        var lineaProducto = venta.Detalles.FirstOrDefault(x => x.TipoItem == "PRODUCTO");
        var lineaLunas = venta.Detalles.FirstOrDefault(x => x.TipoItem == "LUNAS_LABORATORIO");

        if (d.Producto == null && lineaProducto != null && lineaLunas == null)
        {
            lineaLunas = lineaProducto; // versión anterior: las lunas estaban guardadas como una montura
            lineaProducto = null;
        }
        if (lineaProducto != null && d.Producto != null)
        {
            var p = productos[d.Producto];
            (lineaProducto.IdProducto, lineaProducto.Descripcion, lineaProducto.Cantidad) = (p.IdProducto, p.Nombre, 1);
            lineaProducto.PrecioUnitario = lineaProducto.Subtotal = p.PrecioVenta;
        }
        if (d.Lunas > 0)
        {
            if (lineaLunas == null)
            {
                lineaLunas = new DetalleVenta();
                venta.Detalles.Add(lineaLunas);
            }
            lineaLunas.IdProducto = null;
            lineaLunas.TipoItem = "LUNAS_LABORATORIO";
            lineaLunas.Descripcion = $"Lunas 1.56 {d.TipoLuna!.ToLowerInvariant()} con antirreflejo (par)";
            lineaLunas.Cantidad = 1;
            lineaLunas.PrecioUnitario = lineaLunas.Subtotal = d.Lunas;
            lineaLunas.TipoLuna = d.TipoLuna;
            lineaLunas.IdPrescripcion = receta.IdPrescripcion;
        }

        venta.Subtotal = venta.Detalles.Sum(x => x.Subtotal);
        venta.Descuento = d.Descuento;
        venta.Total = venta.Subtotal - d.Descuento;
        venta.TieneLunas = d.Lunas > 0;
    }

    /// <summary>
    /// Completa los pagos de la tabla y calcula el saldo con lo pagado de verdad (RN-03): si las pruebas ya
    /// cobraron algo en una venta de demostración, eso se respeta. Una venta anulada conserva su estado.
    /// </summary>
    private static async Task AsegurarPagosDemoAsync(SigeoDbContext context, Venta venta, VentaDemo d)
    {
        decimal pagado = await context.Pagos.Where(p => p.IdVenta == venta.IdVenta).SumAsync(p => (decimal?)p.MontoTotal) ?? 0m;
        decimal falta = d.Pagado - pagado;
        if (falta > 0 && venta.Estado != "ANULADO")
        {
            context.Pagos.Add(new Pago
            {
                IdVenta = venta.IdVenta, IdUsuario = venta.IdUsuario, FechaPago = venta.FechaVenta, MontoTotal = falta,
                EsAnticipo = d.Pagado < venta.Total,
                Detalles = new List<DetallePago> { new() { IdMedioPago = d.Medio, Monto = falta, MontoRecibido = falta, Vuelto = 0 } }
            });
            pagado += falta;
        }
        if (venta.Estado != "ANULADO")
        {
            venta.Saldo = Math.Max(0, venta.Total - pagado);
            venta.Estado = venta.Saldo == 0 ? "PAGADA" : pagado > 0 ? "PAGO_PARCIAL" : "PENDIENTE_PAGO"; // RD-10
        }
        await context.SaveChangesAsync();
    }

    private static async Task AsegurarPedidoDemoAsync(SigeoDbContext context, Venta venta, Prescripcion receta,
        (string Numero, string Ruc, int Estimada, string Estado) p, DateTime ahora)
    {
        var lab = await context.LaboratoriosOpticos.FirstAsync(l => l.Ruc == p.Ruc);
        var pedido = await context.Pedidos.FirstOrDefaultAsync(x => x.NumeroPedido == p.Numero);
        if (pedido == null)
        {
            pedido = new Pedido
            {
                IdVenta = venta.IdVenta, IdLaboratorio = lab.IdLaboratorio, NumeroPedido = p.Numero, FechaPedido = venta.FechaVenta,
                FechaEstimada = ahora.AddDays(p.Estimada), Estado = p.Estado, Observaciones = "Pedido de demostración"
            };
            context.Pedidos.Add(pedido);
        }
        pedido.IdPrescripcion = receta.IdPrescripcion; // la receta del mismo cliente de la venta
        pedido.Total = venta.Total;
        pedido.Saldo = venta.Saldo;
        await context.SaveChangesAsync();
    }
}
