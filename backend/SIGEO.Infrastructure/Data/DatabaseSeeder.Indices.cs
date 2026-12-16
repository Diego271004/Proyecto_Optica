using Microsoft.EntityFrameworkCore;

namespace SIGEO.Infrastructure.Data;

/// <summary>
/// Índices de rendimiento (RNF-05). PostgreSQL no indexa por sí solo las claves foráneas: sin estos
/// índices, el panel, «Ventas por enviar al laboratorio» y los reportes recorren las tablas completas
/// de ventas y pagos por cada fila, y se vuelven lentos a partir de unas miles de ventas.
/// Son idempotentes (IF NOT EXISTS): se crean en bases nuevas y en las que ya existen.
/// </summary>
public static partial class DatabaseSeeder
{
    private const string IndicesRendimiento = @"
        CREATE INDEX IF NOT EXISTS ix_venta_id_sede_fecha_venta ON venta (id_sede, fecha_venta DESC);
        CREATE INDEX IF NOT EXISTS ix_venta_id_cliente ON venta (id_cliente);
        CREATE INDEX IF NOT EXISTS ix_detalle_venta_id_venta ON detalle_venta (id_venta);
        CREATE INDEX IF NOT EXISTS ix_detalle_venta_id_producto ON detalle_venta (id_producto);
        CREATE INDEX IF NOT EXISTS ix_pago_id_venta ON pago (id_venta);
        CREATE INDEX IF NOT EXISTS ix_pago_fecha_pago ON pago (fecha_pago);
        CREATE INDEX IF NOT EXISTS ix_detalle_pago_id_pago ON detalle_pago (id_pago);
        CREATE INDEX IF NOT EXISTS ix_prescripcion_id_cliente ON prescripcion (id_cliente);
        CREATE INDEX IF NOT EXISTS ix_pedido_id_venta ON pedido (id_venta);
        CREATE INDEX IF NOT EXISTS ix_entrega_id_pedido ON entrega (id_pedido);
    ";

    private static async Task AplicarIndicesRendimientoAsync(SigeoDbContext context)
    {
        await context.Database.ExecuteSqlRawAsync(IndicesRendimiento);
    }
}
