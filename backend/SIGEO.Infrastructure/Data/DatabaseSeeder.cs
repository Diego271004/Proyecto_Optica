using Microsoft.EntityFrameworkCore;
using SIGEO.Application.Interfaces;
using SIGEO.Domain.Entities;

namespace SIGEO.Infrastructure.Data;

public static partial class DatabaseSeeder
{
    /// <summary>
    /// Entorno de desarrollo: crea la base de datos de la cadena de conexión si aún no existe en PostgreSQL.
    /// Se conecta a la base de mantenimiento «postgres» con las mismas credenciales.
    /// </summary>
    public static async Task EnsureDatabaseExistsAsync(string connectionString)
    {
        var builder = new Npgsql.NpgsqlConnectionStringBuilder(connectionString);
        string nombreBase = builder.Database ?? "SigeoDB";
        builder.Database = "postgres";

        await using var conexion = new Npgsql.NpgsqlConnection(builder.ConnectionString);
        await conexion.OpenAsync();

        await using var consulta = new Npgsql.NpgsqlCommand("SELECT 1 FROM pg_database WHERE datname = @nombre", conexion);
        consulta.Parameters.AddWithValue("nombre", nombreBase);
        if (await consulta.ExecuteScalarAsync() is null)
        {
            string nombreSeguro = nombreBase.Replace("\"", "\"\"");
            await using var crear = new Npgsql.NpgsqlCommand($"CREATE DATABASE \"{nombreSeguro}\"", conexion);
            await crear.ExecuteNonQueryAsync();
        }
    }

    // Capa 3 de defensa (Semana 06): restricciones de integridad de PostgreSQL. Aunque una
    // validación del servicio o de la pantalla fallara, la base rechaza datos imposibles
    // (precios negativos, stock negativo, DNI mal formado, pagos en cero, etc.).
    private static readonly (string Tabla, string Nombre, string Condicion)[] RestriccionesDeIntegridad =
    {
        ("cliente", "ck_cliente_dni", "dni ~ '^[0-9]+$' AND length(dni) = 8"),
        ("producto", "ck_producto_precio_venta", "precio_venta > 0"),
        ("producto", "ck_producto_costo", "costo_adquisicion IS NULL OR costo_adquisicion >= 0"),
        ("producto", "ck_producto_stock", "stock >= 0"),
        // RF-19: categorías del SRS
        ("producto", "ck_producto_categoria", "categoria IN ('MONTURAS', 'LENTES DE SOL', 'ACCESORIOS', 'GOTAS O SOLUCIONES')"),
        ("inventario", "ck_inventario_stock", "stock_inicial >= 0 AND stock_actual >= 0 AND stock_minimo >= 0"),
        ("alerta_stock", "ck_alerta_stock_valores", "stock_actual >= 0 AND stock_minimo >= 0"),
        ("venta", "ck_venta_montos", "subtotal >= 0 AND descuento >= 0 AND total >= 0 AND saldo >= 0 AND saldo <= total"),
        // RD-10: estados de pago de una venta
        ("venta", "ck_venta_estado", "estado IN ('PENDIENTE_PAGO', 'PAGO_PARCIAL', 'PAGADA', 'ANULADO')"),
        ("detalle_venta", "ck_detalle_venta_valores", "cantidad > 0 AND precio_unitario > 0 AND subtotal >= 0"),
        ("pago", "ck_pago_monto", "monto_total > 0"),
        ("detalle_pago", "ck_detalle_pago_monto", "monto > 0"),
        ("pedido", "ck_pedido_montos", "total >= 0 AND saldo >= 0"),
        ("usuario", "ck_usuario_intentos", "intentos_fallidos >= 0"),
        ("prescripcion", "ck_prescripcion_ejes",
            "(od_eje IS NULL OR od_eje BETWEEN 0 AND 180) AND (oi_eje IS NULL OR oi_eje BETWEEN 0 AND 180)")
    };

    /// <summary>
    /// Agrega las restricciones CHECK que aún no existan. Si una base antigua ya tiene datos que
    /// no las cumplen, esa restricción se omite con un aviso y las demás se aplican igual.
    /// </summary>
    private static async Task AplicarRestriccionesDeIntegridadAsync(SigeoDbContext context)
    {
        // RD-06: el stock mínimo por defecto es 3 también en la base (antes 0)
        await context.Database.ExecuteSqlRawAsync("ALTER TABLE inventario ALTER COLUMN stock_minimo SET DEFAULT 3");
        // Versiones anteriores de los datos de demostración guardaban «PAGADO»; el sistema usa «PAGADA» (RD-10)
        await context.Database.ExecuteSqlRawAsync("UPDATE venta SET estado = 'PAGADA' WHERE estado = 'PAGADO'");
        // RF-19: «Gotas» y «Soluciones» son una sola categoría en el SRS
        await context.Database.ExecuteSqlRawAsync(
            "UPDATE producto SET categoria = 'GOTAS O SOLUCIONES' WHERE categoria IN ('GOTAS', 'SOLUCIONES')");
        foreach (var (tabla, nombre, condicion) in RestriccionesDeIntegridad.Concat(RestriccionesIteracion6))
        {
            string sql = $@"
                DO $$
                BEGIN
                    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '{nombre}') THEN
                        ALTER TABLE {tabla} ADD CONSTRAINT {nombre} CHECK ({condicion});
                    END IF;
                EXCEPTION WHEN check_violation THEN
                    RAISE NOTICE 'Restricción {nombre} omitida: hay datos existentes que no la cumplen';
                END $$;";
            await context.Database.ExecuteSqlRawAsync(sql);
        }
    }

    /// <summary>
    /// Crea el esquema y los datos base. En desarrollo un fallo solo se avisa en la consola; fuera de
    /// desarrollo se propaga, para que el despliegue se detenga en vez de publicar una API sin tablas.
    /// </summary>
    public static async Task SeedAsync(
        SigeoDbContext context, IPasswordService passwordService, bool datosDemostracion = false, string? claveInicial = null,
        bool datosEjemplo = false)
    {
        try
        {
            if (!await context.Database.CanConnectAsync())
            {
                if (datosDemostracion) return;
                throw new InvalidOperationException(
                    "No se pudo conectar a la base de datos: revise ConnectionStrings__DefaultConnection.");
            }

            // Las instancias A y B pueden arrancar a la vez sobre la misma base: una espera a la otra.
            // El bloqueo dura lo que dura la conexión abierta aquí y se libera al cerrarla.
            await context.Database.OpenConnectionAsync();
            await context.Database.ExecuteSqlRawAsync($"SELECT pg_advisory_lock({BloqueoSembrador})");

            // 1. Asegurar tablas y columnas en PostgreSQL si aún no se han aplicado migraciones
            var rawSql = @"
                CREATE TABLE IF NOT EXISTS sede (
                    id_sede smallint PRIMARY KEY,
                    nombre varchar(60) NOT NULL UNIQUE,
                    direccion varchar(150),
                    telefono varchar(15),
                    es_principal boolean NOT NULL DEFAULT false,
                    estado varchar(10) NOT NULL DEFAULT 'ACTIVA'
                );

                CREATE TABLE IF NOT EXISTS rol (
                    id_rol smallint PRIMARY KEY,
                    nombre varchar(40) NOT NULL UNIQUE,
                    descripcion varchar(150)
                );

                CREATE TABLE IF NOT EXISTS usuario (
                    id_usuario uuid PRIMARY KEY,
                    id_rol smallint NOT NULL,
                    id_sede smallint,
                    usuario varchar(50) NOT NULL UNIQUE,
                    nombres varchar(60),
                    apellidos varchar(60),
                    correo varchar(120) NOT NULL,
                    clave_hash text NOT NULL,
                    estado varchar(20) NOT NULL DEFAULT 'ACTIVO',
                    intentos_fallidos smallint NOT NULL DEFAULT 0,
                    bloqueado_hasta timestamptz,
                    fecha_registro timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
                );

                ALTER TABLE usuario ADD COLUMN IF NOT EXISTS nombres varchar(60);
                ALTER TABLE usuario ADD COLUMN IF NOT EXISTS apellidos varchar(60);

                CREATE TABLE IF NOT EXISTS cliente (
                    id_cliente bigserial PRIMARY KEY,
                    dni varchar(8) NOT NULL UNIQUE,
                    nombre_completo varchar(150) NOT NULL,
                    telefono varchar(15),
                    fecha_registro timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    id_sede_registro smallint
                );

                -- Bases anteriores: el cliente tenía nombres y apellidos por separado. Se unen en
                -- nombre_completo (una sola vez) y se quitan las columnas antiguas.
                DO $$
                BEGIN
                    IF EXISTS (SELECT 1 FROM information_schema.columns
                               WHERE table_name = 'cliente' AND column_name = 'apellidos') THEN
                        ALTER TABLE cliente ALTER COLUMN nombres TYPE varchar(150);
                        UPDATE cliente SET nombres = left(btrim(concat_ws(' ', nombres, apellidos)), 150);
                        ALTER TABLE cliente DROP COLUMN apellidos;
                        ALTER TABLE cliente RENAME COLUMN nombres TO nombre_completo;
                    END IF;
                END $$;

                CREATE TABLE IF NOT EXISTS producto (
                    id_producto bigserial PRIMARY KEY,
                    codigo varchar(30) NOT NULL UNIQUE,
                    nombre varchar(150) NOT NULL,
                    categoria varchar(50) NOT NULL,
                    precio_venta numeric(10,2) NOT NULL,
                    costo_adquisicion numeric(10,2),
                    stock int NOT NULL DEFAULT 0,
                    estado varchar(20) NOT NULL DEFAULT 'ACTIVO',
                    fecha_baja timestamptz,
                    fecha_registro timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
                );

                CREATE TABLE IF NOT EXISTS inventario (
                    id_inventario bigserial PRIMARY KEY,
                    id_producto bigint NOT NULL REFERENCES producto(id_producto) ON DELETE CASCADE,
                    id_sede smallint NOT NULL REFERENCES sede(id_sede),
                    stock_inicial int NOT NULL DEFAULT 0,
                    stock_actual int NOT NULL DEFAULT 0,
                    stock_minimo int NOT NULL DEFAULT 3,
                    fecha_actualizacion timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    CONSTRAINT uq_inventario_producto_sede UNIQUE (id_producto, id_sede)
                );

                CREATE TABLE IF NOT EXISTS alerta_stock (
                    id_alerta bigserial PRIMARY KEY,
                    id_inventario bigint NOT NULL REFERENCES inventario(id_inventario) ON DELETE CASCADE,
                    stock_actual int NOT NULL,
                    stock_minimo int NOT NULL,
                    estado varchar(20) NOT NULL DEFAULT 'ACTIVA',
                    fecha_generacion timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    fecha_atencion timestamptz,
                    observaciones text
                );

                CREATE TABLE IF NOT EXISTS venta (
                    id_venta bigserial PRIMARY KEY,
                    id_cliente bigint NOT NULL REFERENCES cliente(id_cliente),
                    id_usuario uuid REFERENCES usuario(id_usuario),
                    id_sede smallint NOT NULL REFERENCES sede(id_sede),
                    numero_venta varchar(20) NOT NULL UNIQUE,
                    fecha_venta timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    subtotal numeric(10,2) NOT NULL,
                    descuento numeric(10,2) NOT NULL DEFAULT 0,
                    total numeric(10,2) NOT NULL,
                    saldo numeric(10,2) NOT NULL,
                    estado varchar(20) NOT NULL DEFAULT 'PENDIENTE_PAGO',
                    tiene_lunas boolean NOT NULL DEFAULT false
                );

                CREATE TABLE IF NOT EXISTS detalle_venta (
                    id_detalle_venta bigserial PRIMARY KEY,
                    id_venta bigint NOT NULL REFERENCES venta(id_venta) ON DELETE CASCADE,
                    id_producto bigint REFERENCES producto(id_producto),
                    tipo_item varchar(30) NOT NULL DEFAULT 'PRODUCTO',
                    descripcion varchar(255) NOT NULL,
                    cantidad int NOT NULL,
                    precio_unitario numeric(10,2) NOT NULL,
                    subtotal numeric(10,2) NOT NULL
                );

                CREATE TABLE IF NOT EXISTS medio_pago (
                    id_medio_pago smallint PRIMARY KEY,
                    nombre varchar(50) NOT NULL,
                    activo boolean NOT NULL DEFAULT true
                );

                CREATE TABLE IF NOT EXISTS pago (
                    id_pago bigserial PRIMARY KEY,
                    id_venta bigint NOT NULL REFERENCES venta(id_venta) ON DELETE CASCADE,
                    id_usuario uuid REFERENCES usuario(id_usuario),
                    fecha_pago timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    monto_total numeric(10,2) NOT NULL,
                    es_anticipo boolean NOT NULL DEFAULT false
                );

                CREATE TABLE IF NOT EXISTS detalle_pago (
                    id_detalle_pago bigserial PRIMARY KEY,
                    id_pago bigint NOT NULL REFERENCES pago(id_pago) ON DELETE CASCADE,
                    id_medio_pago smallint NOT NULL REFERENCES medio_pago(id_medio_pago),
                    monto numeric(10,2) NOT NULL,
                    monto_recibido numeric(10,2),
                    vuelto numeric(10,2),
                    referencia varchar(100)
                );

                CREATE TABLE IF NOT EXISTS egreso (
                    id_egreso bigserial PRIMARY KEY,
                    id_sede smallint NOT NULL REFERENCES sede(id_sede) ON DELETE RESTRICT,
                    id_usuario uuid REFERENCES usuario(id_usuario) ON DELETE SET NULL,
                    fecha date NOT NULL,
                    categoria varchar(30) NOT NULL,
                    descripcion varchar(200) NOT NULL,
                    comprobante varchar(100),
                    monto numeric(10,2) NOT NULL CHECK (monto > 0)
                );

                CREATE INDEX IF NOT EXISTS ix_egreso_id_sede_fecha ON egreso (id_sede, fecha);
                CREATE INDEX IF NOT EXISTS ix_egreso_id_usuario ON egreso (id_usuario);

                CREATE TABLE IF NOT EXISTS laboratorio_optico (
                    id_laboratorio serial PRIMARY KEY,
                    nombre varchar(150) NOT NULL,
                    ruc varchar(11),
                    telefono varchar(20),
                    direccion varchar(200),
                    activo boolean NOT NULL DEFAULT true
                );

                CREATE TABLE IF NOT EXISTS prescripcion (
                    id_prescripcion bigserial PRIMARY KEY,
                    id_cliente bigint NOT NULL REFERENCES cliente(id_cliente),
                    fecha_prescripcion timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    od_esfera numeric(4,2),
                    od_cilindro numeric(4,2),
                    od_eje smallint,
                    oi_esfera numeric(4,2),
                    oi_cilindro numeric(4,2),
                    oi_eje smallint,
                    adicion numeric(4,2),
                    distancia_pupilar numeric(4,2),
                    observaciones text
                );

                -- Lunas de una venta: tipo y receta asociada (columnas opcionales; compatibles con ventas anteriores)
                ALTER TABLE detalle_venta ADD COLUMN IF NOT EXISTS tipo_luna varchar(40);
                ALTER TABLE detalle_venta ADD COLUMN IF NOT EXISTS id_prescripcion bigint REFERENCES prescripcion(id_prescripcion);

                CREATE TABLE IF NOT EXISTS pedido (
                    id_pedido bigserial PRIMARY KEY,
                    id_venta bigint NOT NULL REFERENCES venta(id_venta),
                    id_laboratorio int NOT NULL REFERENCES laboratorio_optico(id_laboratorio),
                    id_prescripcion bigint NOT NULL REFERENCES prescripcion(id_prescripcion),
                    numero_pedido varchar(20) NOT NULL UNIQUE,
                    fecha_pedido timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    fecha_estimada timestamptz NOT NULL,
                    total numeric(10,2) NOT NULL,
                    saldo numeric(10,2) NOT NULL,
                    estado varchar(20) NOT NULL DEFAULT 'PENDIENTE',
                    observaciones text
                );

                CREATE TABLE IF NOT EXISTS entrega (
                    id_entrega bigserial PRIMARY KEY,
                    id_pedido bigint NOT NULL REFERENCES pedido(id_pedido) ON DELETE CASCADE,
                    fecha_hora timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    id_usuario uuid REFERENCES usuario(id_usuario),
                    id_sede smallint NOT NULL REFERENCES sede(id_sede),
                    observaciones text
                );
            ";

            await context.Database.ExecuteSqlRawAsync(rawSql);
            await AplicarEsquemaIteracion6Async(context);
            await AplicarIndicesRendimientoAsync(context);
            await AplicarRestriccionesDeIntegridadAsync(context);

            // 2. Semilla de Sedes
            if (!await context.Sedes.AnyAsync(s => s.IdSede == 1))
            {
                context.Sedes.Add(new Sede
                {
                    IdSede = 1,
                    Nombre = "Sede Principal",
                    Direccion = "Huancayo",
                    Telefono = "987654321",
                    EsPrincipal = true,
                    Estado = "ACTIVA"
                });
            }

            await context.SaveChangesAsync();

            // 2b. SIGEO opera con una sola sede (Sede Principal). Las bases creadas antes tenían
            // sedes 2 a 5 con datos de demostración: se consolidan sin borrar registros reales.
            await ConsolidarSedeUnicaAsync(context);

            // 3. Semilla de Roles: dos roles, Administradora (control total) y Vendedora
            var rolAdministradora = await context.Roles.FirstOrDefaultAsync(r => r.IdRol == 1);
            if (rolAdministradora == null)
            {
                context.Roles.Add(new Rol
                {
                    IdRol = 1,
                    Nombre = "ADMINISTRADORA_GENERAL",
                    Descripcion = "Control total: ventas, cobros, pedidos, entregas, catálogo, stock, egresos, reportes y usuarios"
                });
            }
            else
            {
                rolAdministradora.Descripcion = "Control total: ventas, cobros, pedidos, entregas, catálogo, stock, egresos, reportes y usuarios";
            }

            if (!await context.Roles.AnyAsync(r => r.IdRol == 3))
            {
                context.Roles.Add(new Rol
                {
                    IdRol = 3,
                    Nombre = "VENDEDORA",
                    Descripcion = "Atención de clientes, ventas, cobros y seguimiento de pedidos"
                });
            }

            await context.SaveChangesAsync();

            // 3a. El antiguo rol «Encargada de tienda» se unió a Administradora: sus usuarias pasan a
            // ser administradoras, todas las cuentas quedan en la Sede Principal y el rol se elimina.
            await context.Database.ExecuteSqlRawAsync(@"
                UPDATE usuario SET id_rol = 1 WHERE id_rol = 2;
                UPDATE usuario SET id_sede = 1 WHERE id_sede IS NULL;
                DELETE FROM rol WHERE id_rol = 2;");

            // 3b. Medios de pago (ids usados por las estrategias de pago)
            var medios = new (short Id, string Nombre)[]
            {
                (1, "Efectivo"), (2, "Yape"), (3, "Plin"), (4, "Transferencia"), (5, "Tarjeta POS")
            };
            foreach (var (id, nombre) in medios)
            {
                if (!await context.MediosPago.AnyAsync(m => m.IdMedioPago == id))
                {
                    context.MediosPago.Add(new MedioPago { IdMedioPago = id, Nombre = nombre, Activo = true });
                }
            }
            await context.SaveChangesAsync();

            // 4. Cuentas: las de prueba solo en desarrollo; en producción, la administradora con su clave inicial
            if (datosDemostracion)
            {
                await SembrarCuentasDePruebaAsync(context, passwordService);
            }
            else
            {
                await SembrarAdministradoraInicialAsync(context, passwordService, claveInicial);
                if (datosEjemplo)
                {
                    await SembrarVendedorasDeEjemploAsync(context, passwordService, claveInicial);
                }
            }

            // 6. Semilla de Productos de prueba solicitados
            var productosSeed = new (string Codigo, string Nombre, string Categoria, decimal Precio, int StockSede1, int StockSede2)[] // StockSede2 ya no se usa: sede única
            {
                ("MO-2045", "Montura acetato M-2045", "MONTURAS", 220.00m, 10, 5),
                ("MO-3110", "Montura metálica M-3110", "MONTURAS", 260.00m, 9, 4),
                ("GS-0870", "Gafas de sol polarizadas mod. 870", "LENTES DE SOL", 150.00m, 6, 3),
                ("ES-010", "Estuche rígido para gafas", "ACCESORIOS", 15.00m, 5, 2)
            };

            foreach (var item in productosSeed)
            {
                var prod = await context.Productos.FirstOrDefaultAsync(p => p.Codigo == item.Codigo);
                if (prod == null)
                {
                    prod = new Producto
                    {
                        Codigo = item.Codigo,
                        Nombre = item.Nombre,
                        Categoria = item.Categoria,
                        PrecioVenta = item.Precio,
                        CostoAdquisicion = item.Precio * 0.4m,
                        Stock = item.StockSede1,
                        Estado = "ACTIVO",
                        FechaRegistro = DateTime.UtcNow
                    };
                    context.Productos.Add(prod);
                    await context.SaveChangesAsync();
                }
                else if (prod.Categoria != item.Categoria && item.Codigo == "GS-0870")
                {
                    prod.Categoria = item.Categoria; // versiones anteriores la sembraban como MONTURAS (RF-19)
                }

                // Asegurar inventario en Sede 1
                var invSede1 = await context.Inventarios.FirstOrDefaultAsync(i => i.IdProducto == prod.IdProducto && i.IdSede == 1);
                if (invSede1 == null)
                {
                    context.Inventarios.Add(new Inventario
                    {
                        IdProducto = prod.IdProducto,
                        IdSede = 1,
                        StockInicial = item.StockSede1,
                        StockActual = item.StockSede1,
                        StockMinimo = 3,
                        FechaActualizacion = DateTime.UtcNow
                    });
                }

            }

            await context.SaveChangesAsync();

            // 7. Semilla de Laboratorios Ópticos activos solicitados
            var lab1 = await context.LaboratoriosOpticos.FirstOrDefaultAsync(l => l.Ruc == "20601234561");
            if (lab1 == null)
            {
                lab1 = new LaboratorioOptico
                {
                    Nombre = "Lab. Visión Andina",
                    Ruc = "20601234561",
                    Telefono = "987112233",
                    Direccion = "Av. Angamos Este 1520, Surquillo",
                    Activo = true
                };
                context.LaboratoriosOpticos.Add(lab1);
            }
            else
            {
                lab1.Nombre = "Lab. Visión Andina";
                lab1.Activo = true;
            }

            var lab2 = await context.LaboratoriosOpticos.FirstOrDefaultAsync(l => l.Ruc == "20609876543");
            if (lab2 == null)
            {
                lab2 = new LaboratorioOptico
                {
                    Nombre = "Lab. Óptico Centro",
                    Ruc = "20609876543",
                    Telefono = "998223344",
                    Direccion = "Jr. Lampa 840, Cercado de Lima",
                    Activo = true
                };
                context.LaboratoriosOpticos.Add(lab2);
            }
            else
            {
                lab2.Nombre = "Lab. Óptico Centro";
                lab2.Activo = true;
            }

            await context.SaveChangesAsync();

            // 12. Alertas de stock para inventarios en o bajo el mínimo
            var bajos = await context.Inventarios
                .Where(i => i.StockActual <= i.StockMinimo && !context.AlertasStock.Any(a => a.IdInventario == i.IdInventario && a.Estado == "ACTIVA"))
                .ToListAsync();
            foreach (var b in bajos)
            {
                context.AlertasStock.Add(new AlertaStock
                {
                    IdInventario = b.IdInventario,
                    StockActual = b.StockActual,
                    StockMinimo = b.StockMinimo,
                    Estado = "ACTIVA",
                    FechaGeneracion = DateTime.UtcNow
                });
            }
            await context.SaveChangesAsync();

            // 13. Datos de demostración (clientes, recetas, ventas, cobros y pedidos): en desarrollo
            // y, en producción, solo si se pide con Sembrador__DatosEjemplo y aún no están cargados
            if (datosDemostracion || (datosEjemplo && !await HayVentasDeDemostracionAsync(context)))
            {
                await SembrarDemostracionAsync(context);
            }
        }
        catch (Exception ex) when (datosDemostracion)
        {
            Console.WriteLine($"[DatabaseSeeder] Nota: {ex.Message}");
        }
        finally
        {
            await LiberarBloqueoAsync(context);
        }
    }

    /// <summary>
    /// Deja la base con una sola sede activa (Sede Principal):
    /// - las ventas y los clientes de demostración que estaban en otras sedes pasan a la Sede Principal;
    /// - las cuentas de tienda quedan asignadas a la Sede Principal;
    /// - el inventario de demostración de sedes sin ventas, egresos ni entregas se elimina con sus alertas;
    /// - las demás sedes se marcan como INACTIVA (no se borran: conservan cualquier registro real).
    /// Es idempotente: en una base ya consolidada no cambia nada.
    /// </summary>
    private static async Task ConsolidarSedeUnicaAsync(SigeoDbContext context)
    {
        const string sql = @"
            UPDATE venta SET id_sede = 1
             WHERE id_sede <> 1
               AND numero_venta IN ('V-001852','V-001853','V-001854','V-001855','V-001856','V-001857','V-001858','V-001859','V-001860');

            UPDATE cliente SET id_sede_registro = 1
             WHERE id_sede_registro IS DISTINCT FROM 1 AND dni IN ('71234567','08765432','46001234','47002345','45781236');

            UPDATE usuario SET id_sede = 1
             WHERE id_rol <> 1 AND id_sede IS DISTINCT FROM 1;

            DELETE FROM alerta_stock a USING inventario i
             WHERE a.id_inventario = i.id_inventario AND i.id_sede <> 1
               AND NOT EXISTS (SELECT 1 FROM venta v WHERE v.id_sede = i.id_sede)
               AND NOT EXISTS (SELECT 1 FROM egreso e WHERE e.id_sede = i.id_sede)
               AND NOT EXISTS (SELECT 1 FROM entrega en WHERE en.id_sede = i.id_sede);

            DELETE FROM inventario i
             WHERE i.id_sede <> 1
               AND NOT EXISTS (SELECT 1 FROM venta v WHERE v.id_sede = i.id_sede)
               AND NOT EXISTS (SELECT 1 FROM egreso e WHERE e.id_sede = i.id_sede)
               AND NOT EXISTS (SELECT 1 FROM entrega en WHERE en.id_sede = i.id_sede);

            UPDATE producto p
               SET stock = COALESCE((SELECT SUM(i.stock_actual) FROM inventario i WHERE i.id_producto = p.id_producto AND i.id_sede = 1), 0)
             WHERE p.stock IS DISTINCT FROM COALESCE((SELECT SUM(i.stock_actual) FROM inventario i WHERE i.id_producto = p.id_producto AND i.id_sede = 1), 0);

            UPDATE sede SET estado = 'INACTIVA' WHERE id_sede <> 1 AND estado <> 'INACTIVA';
            UPDATE sede SET nombre = 'Sede Principal', es_principal = true, estado = 'ACTIVA' WHERE id_sede = 1;
        ";
        await context.Database.ExecuteSqlRawAsync(sql);
    }
}
