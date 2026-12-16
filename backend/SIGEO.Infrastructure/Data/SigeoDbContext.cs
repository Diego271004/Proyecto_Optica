using Microsoft.EntityFrameworkCore;
using SIGEO.Domain.Entities;

namespace SIGEO.Infrastructure.Data;

public class SigeoDbContext : DbContext
{
    public SigeoDbContext(DbContextOptions<SigeoDbContext> options) : base(options)
    {
    }

    public DbSet<Cliente> Clientes => Set<Cliente>();
    public DbSet<Sede> Sedes => Set<Sede>();
    public DbSet<Rol> Roles => Set<Rol>();
    public DbSet<Usuario> Usuarios => Set<Usuario>();
    public DbSet<Prescripcion> Prescripciones => Set<Prescripcion>();
    public DbSet<Venta> Ventas => Set<Venta>();
    public DbSet<DetalleVenta> DetallesVenta => Set<DetalleVenta>();
    public DbSet<Producto> Productos => Set<Producto>();
    public DbSet<Inventario> Inventarios => Set<Inventario>();
    public DbSet<AlertaStock> AlertasStock => Set<AlertaStock>();
    public DbSet<Entrega> Entregas => Set<Entrega>();
    public DbSet<MedioPago> MediosPago => Set<MedioPago>();
    public DbSet<Pago> Pagos => Set<Pago>();
    public DbSet<DetallePago> DetallesPago => Set<DetallePago>();
    public DbSet<Egreso> Egresos => Set<Egreso>();
    public DbSet<Pedido> Pedidos => Set<Pedido>();
    public DbSet<LaboratorioOptico> LaboratoriosOpticos => Set<LaboratorioOptico>();
    public DbSet<EventoSeguridad> EventosSeguridad => Set<EventoSeguridad>();
    public DbSet<AlertaSeguridad> AlertasSeguridad => Set<AlertaSeguridad>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Mapeo Sede
        modelBuilder.Entity<Sede>(entity =>
        {
            entity.ToTable("sede");
            entity.HasKey(s => s.IdSede);
            entity.Property(s => s.IdSede).HasColumnName("id_sede");
            entity.Property(s => s.Nombre).HasColumnName("nombre").HasMaxLength(60).IsRequired();
            entity.HasIndex(s => s.Nombre).IsUnique();
            entity.Property(s => s.Direccion).HasColumnName("direccion").HasMaxLength(150);
            entity.Property(s => s.Telefono).HasColumnName("telefono").HasMaxLength(15);
            entity.Property(s => s.EsPrincipal).HasColumnName("es_principal").IsRequired();
            entity.Property(s => s.Estado).HasColumnName("estado").HasMaxLength(10).IsRequired();
        });

        // Mapeo Rol
        modelBuilder.Entity<Rol>(entity =>
        {
            entity.ToTable("rol");
            entity.HasKey(r => r.IdRol);
            entity.Property(r => r.IdRol).HasColumnName("id_rol");
            entity.Property(r => r.Nombre).HasColumnName("nombre").HasMaxLength(40).IsRequired();
            entity.HasIndex(r => r.Nombre).IsUnique();
            entity.Property(r => r.Descripcion).HasColumnName("descripcion").HasMaxLength(150);
        });

        // Mapeo Cliente
        modelBuilder.Entity<Cliente>(entity =>
        {
            entity.ToTable("cliente");
            entity.HasKey(c => c.IdCliente);
            entity.Property(c => c.IdCliente).HasColumnName("id_cliente").ValueGeneratedOnAdd();
            entity.Property(c => c.Dni).HasColumnName("dni").HasMaxLength(8).IsRequired();
            entity.HasIndex(c => c.Dni).IsUnique();
            entity.Property(c => c.NombreCompleto).HasColumnName("nombre_completo").HasMaxLength(150).IsRequired();
            entity.Property(c => c.Telefono).HasColumnName("telefono");
            entity.Property(c => c.FechaRegistro).HasColumnName("fecha_registro").IsRequired();
            entity.Property(c => c.IdSedeRegistro).HasColumnName("id_sede_registro");
        });

        // Mapeo Usuario
        modelBuilder.Entity<Usuario>(entity =>
        {
            entity.ToTable("usuario");
            entity.HasKey(u => u.IdUsuario);
            entity.Property(u => u.IdUsuario).HasColumnName("id_usuario");
            entity.Property(u => u.IdRol).HasColumnName("id_rol").IsRequired();
            entity.Property(u => u.IdSede).HasColumnName("id_sede");
            entity.Property(u => u.NombreUsuario).HasColumnName("usuario").HasMaxLength(50).IsRequired();
            entity.HasIndex(u => u.NombreUsuario).IsUnique();
            entity.Property(u => u.Nombres).HasColumnName("nombres").HasMaxLength(60);
            entity.Property(u => u.Apellidos).HasColumnName("apellidos").HasMaxLength(60);
            entity.Property(u => u.Correo).HasColumnName("correo").HasMaxLength(120).IsRequired();
            entity.Property(u => u.ClaveHash).HasColumnName("clave_hash").IsRequired();
            entity.Property(u => u.Estado).HasColumnName("estado").HasMaxLength(20).IsRequired();
            entity.Property(u => u.IntentosFallidos).HasColumnName("intentos_fallidos").IsRequired();
            entity.Property(u => u.BloqueadoHasta).HasColumnName("bloqueado_hasta");
            entity.Property(u => u.FechaRegistro).HasColumnName("fecha_registro").IsRequired();

            entity.HasOne(u => u.Rol).WithMany().HasForeignKey(u => u.IdRol).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(u => u.Sede).WithMany().HasForeignKey(u => u.IdSede).OnDelete(DeleteBehavior.Restrict);
        });

        // Mapeo Prescripcion
        modelBuilder.Entity<Prescripcion>(entity =>
        {
            entity.ToTable("prescripcion");
            entity.HasKey(p => p.IdPrescripcion);
            entity.Property(p => p.IdPrescripcion).HasColumnName("id_prescripcion").ValueGeneratedOnAdd();
            entity.Property(p => p.IdCliente).HasColumnName("id_cliente").IsRequired();
            entity.Property(p => p.FechaPrescripcion).HasColumnName("fecha_prescripcion").IsRequired();
            entity.Property(p => p.OdEsfera).HasColumnName("od_esfera").HasPrecision(4, 2);
            entity.Property(p => p.OdCilindro).HasColumnName("od_cilindro").HasPrecision(4, 2);
            entity.Property(p => p.OdEje).HasColumnName("od_eje");
            entity.Property(p => p.OiEsfera).HasColumnName("oi_esfera").HasPrecision(4, 2);
            entity.Property(p => p.OiCilindro).HasColumnName("oi_cilindro").HasPrecision(4, 2);
            entity.Property(p => p.OiEje).HasColumnName("oi_eje");
            entity.Property(p => p.Adicion).HasColumnName("adicion").HasPrecision(4, 2);
            entity.Property(p => p.DistanciaPupilar).HasColumnName("distancia_pupilar").HasPrecision(4, 2);
            entity.Property(p => p.Observaciones).HasColumnName("observaciones");
        });

        // Mapeo Producto
        modelBuilder.Entity<Producto>(entity =>
        {
            entity.ToTable("producto");
            entity.HasKey(p => p.IdProducto);
            entity.Property(p => p.IdProducto).HasColumnName("id_producto").ValueGeneratedOnAdd();
            entity.Property(p => p.Codigo).HasColumnName("codigo").HasMaxLength(30).IsRequired();
            entity.HasIndex(p => p.Codigo).IsUnique();
            entity.Property(p => p.Nombre).HasColumnName("nombre").HasMaxLength(150).IsRequired();
            entity.Property(p => p.Categoria).HasColumnName("categoria").HasMaxLength(50).IsRequired();
            entity.Property(p => p.PrecioVenta).HasColumnName("precio_venta").HasPrecision(10, 2).IsRequired();
            entity.Property(p => p.CostoAdquisicion).HasColumnName("costo_adquisicion").HasPrecision(10, 2);
            entity.Property(p => p.Stock).HasColumnName("stock").IsRequired();
            entity.Property(p => p.Estado).HasColumnName("estado").HasMaxLength(20).IsRequired();
            entity.Property(p => p.FechaBaja).HasColumnName("fecha_baja");
            entity.Property(p => p.FechaRegistro).HasColumnName("fecha_registro").IsRequired();

            entity.Ignore(p => p.Precio);
        });

        // Mapeo Inventario
        modelBuilder.Entity<Inventario>(entity =>
        {
            entity.ToTable("inventario");
            entity.HasKey(i => i.IdInventario);
            entity.Property(i => i.IdInventario).HasColumnName("id_inventario").ValueGeneratedOnAdd();
            entity.Property(i => i.IdProducto).HasColumnName("id_producto").IsRequired();
            entity.Property(i => i.IdSede).HasColumnName("id_sede").IsRequired();
            entity.Property(i => i.StockInicial).HasColumnName("stock_inicial").IsRequired();
            entity.Property(i => i.StockActual).HasColumnName("stock_actual").IsRequired();
            entity.Property(i => i.StockMinimo).HasColumnName("stock_minimo").IsRequired();
            entity.Property(i => i.FechaActualizacion).HasColumnName("fecha_actualizacion").IsRequired();

            entity.HasIndex(i => new { i.IdProducto, i.IdSede }).IsUnique();
            entity.HasOne(i => i.Producto).WithMany(p => p.Inventarios).HasForeignKey(i => i.IdProducto).OnDelete(DeleteBehavior.Cascade);
        });

        // Mapeo AlertaStock
        modelBuilder.Entity<AlertaStock>(entity =>
        {
            entity.ToTable("alerta_stock");
            entity.HasKey(a => a.IdAlerta);
            entity.Property(a => a.IdAlerta).HasColumnName("id_alerta").ValueGeneratedOnAdd();
            entity.Property(a => a.IdInventario).HasColumnName("id_inventario").IsRequired();
            entity.Property(a => a.StockActual).HasColumnName("stock_actual").IsRequired();
            entity.Property(a => a.StockMinimo).HasColumnName("stock_minimo").IsRequired();
            entity.Property(a => a.Estado).HasColumnName("estado").HasMaxLength(20).IsRequired();
            entity.Property(a => a.FechaGeneracion).HasColumnName("fecha_generacion").IsRequired();
            entity.Property(a => a.FechaAtencion).HasColumnName("fecha_atencion");
            entity.Property(a => a.Observaciones).HasColumnName("observaciones");

            entity.HasOne(a => a.Inventario).WithMany(i => i.Alertas).HasForeignKey(a => a.IdInventario).OnDelete(DeleteBehavior.Cascade);
        });

        // Mapeo Entrega
        modelBuilder.Entity<Entrega>(entity =>
        {
            entity.ToTable("entrega");
            entity.HasKey(e => e.IdEntrega);
            entity.Property(e => e.IdEntrega).HasColumnName("id_entrega").ValueGeneratedOnAdd();
            entity.Property(e => e.IdPedido).HasColumnName("id_pedido").IsRequired();
            entity.Property(e => e.FechaHora).HasColumnName("fecha_hora").IsRequired();
            entity.Property(e => e.IdUsuario).HasColumnName("id_usuario");
            entity.Property(e => e.IdSede).HasColumnName("id_sede").IsRequired();
            entity.Property(e => e.Observaciones).HasColumnName("observaciones");

            entity.HasOne(e => e.Pedido).WithOne(p => p.Entrega).HasForeignKey<Entrega>(e => e.IdPedido).OnDelete(DeleteBehavior.Cascade);
        });

        // Mapeo Venta
        modelBuilder.Entity<Venta>(entity =>
        {
            entity.ToTable("venta");
            entity.HasKey(v => v.IdVenta);
            entity.Property(v => v.IdVenta).HasColumnName("id_venta").ValueGeneratedOnAdd();
            entity.Property(v => v.IdCliente).HasColumnName("id_cliente").IsRequired();
            entity.Property(v => v.IdUsuario).HasColumnName("id_usuario");
            entity.Ignore(v => v.VendedoraNombre);
            entity.Ignore(v => v.VendedoraUsuario);
            entity.Property(v => v.IdSede).HasColumnName("id_sede").IsRequired();
            entity.Property(v => v.NumeroVenta).HasColumnName("numero_venta").HasMaxLength(20).IsRequired();
            entity.HasIndex(v => v.NumeroVenta).IsUnique();
            entity.Property(v => v.FechaVenta).HasColumnName("fecha_venta").IsRequired();
            entity.Property(v => v.Subtotal).HasColumnName("subtotal").HasPrecision(10, 2).IsRequired();
            entity.Property(v => v.Descuento).HasColumnName("descuento").HasPrecision(10, 2).IsRequired();
            entity.Property(v => v.Total).HasColumnName("total").HasPrecision(10, 2).IsRequired();
            entity.Property(v => v.Saldo).HasColumnName("saldo").HasPrecision(10, 2).IsRequired();
            entity.Property(v => v.Estado).HasColumnName("estado").HasMaxLength(20).IsRequired();
            entity.Property(v => v.TieneLunas).HasColumnName("tiene_lunas").IsRequired();
            entity.Property(v => v.Origen).HasColumnName("origen").HasMaxLength(12).IsRequired();
            entity.Property(v => v.FechaOperacion).HasColumnName("fecha_operacion");

            entity.HasMany(v => v.Detalles).WithOne().HasForeignKey(d => d.IdVenta).OnDelete(DeleteBehavior.Cascade);
            entity.HasMany(v => v.Pagos).WithOne().HasForeignKey(p => p.IdVenta).OnDelete(DeleteBehavior.Cascade);
        });

        // Mapeo DetalleVenta
        modelBuilder.Entity<DetalleVenta>(entity =>
        {
            entity.ToTable("detalle_venta");
            entity.HasKey(d => d.IdDetalleVenta);
            entity.Property(d => d.IdDetalleVenta).HasColumnName("id_detalle_venta").ValueGeneratedOnAdd();
            entity.Property(d => d.IdVenta).HasColumnName("id_venta").IsRequired();
            entity.Property(d => d.IdProducto).HasColumnName("id_producto");
            entity.Property(d => d.TipoItem).HasColumnName("tipo_item").HasMaxLength(30).IsRequired();
            entity.Property(d => d.Descripcion).HasColumnName("descripcion").HasMaxLength(255).IsRequired();
            entity.Property(d => d.Cantidad).HasColumnName("cantidad").IsRequired();
            entity.Property(d => d.PrecioUnitario).HasColumnName("precio_unitario").HasPrecision(10, 2).IsRequired();
            entity.Property(d => d.Subtotal).HasColumnName("subtotal").HasPrecision(10, 2).IsRequired();
            entity.Property(d => d.TipoLuna).HasColumnName("tipo_luna").HasMaxLength(40);
            entity.Property(d => d.IdPrescripcion).HasColumnName("id_prescripcion");
            entity.HasOne(d => d.Prescripcion).WithMany().HasForeignKey(d => d.IdPrescripcion).OnDelete(DeleteBehavior.Restrict);
        });

        // Mapeo MedioPago
        modelBuilder.Entity<MedioPago>(entity =>
        {
            entity.ToTable("medio_pago");
            entity.HasKey(m => m.IdMedioPago);
            entity.Property(m => m.IdMedioPago).HasColumnName("id_medio_pago");
            entity.Property(m => m.Nombre).HasColumnName("nombre").HasMaxLength(50).IsRequired();
            entity.Property(m => m.Activo).HasColumnName("activo").IsRequired();
        });

        // Mapeo Pago
        modelBuilder.Entity<Pago>(entity =>
        {
            entity.ToTable("pago");
            entity.HasKey(p => p.IdPago);
            entity.Property(p => p.IdPago).HasColumnName("id_pago").ValueGeneratedOnAdd();
            entity.Property(p => p.IdVenta).HasColumnName("id_venta").IsRequired();
            entity.Property(p => p.IdUsuario).HasColumnName("id_usuario");
            entity.Property(p => p.FechaPago).HasColumnName("fecha_pago").IsRequired();
            entity.Property(p => p.MontoTotal).HasColumnName("monto_total").HasPrecision(10, 2).IsRequired();
            entity.Property(p => p.EsAnticipo).HasColumnName("es_anticipo").IsRequired();

            entity.HasMany(p => p.Detalles).WithOne().HasForeignKey(dp => dp.IdPago).OnDelete(DeleteBehavior.Cascade);
        });

        // Mapeo DetallePago
        modelBuilder.Entity<DetallePago>(entity =>
        {
            entity.ToTable("detalle_pago");
            entity.HasKey(dp => dp.IdDetallePago);
            entity.Property(dp => dp.IdDetallePago).HasColumnName("id_detalle_pago").ValueGeneratedOnAdd();
            entity.Property(dp => dp.IdPago).HasColumnName("id_pago").IsRequired();
            entity.Property(dp => dp.IdMedioPago).HasColumnName("id_medio_pago").IsRequired();
            entity.Property(dp => dp.Monto).HasColumnName("monto").HasPrecision(10, 2).IsRequired();
            entity.Property(dp => dp.MontoRecibido).HasColumnName("monto_recibido").HasPrecision(10, 2);
            entity.Property(dp => dp.Vuelto).HasColumnName("vuelto").HasPrecision(10, 2);
            entity.Property(dp => dp.Referencia).HasColumnName("referencia").HasMaxLength(100);
        });

        modelBuilder.Entity<Egreso>(entity =>
        {
            entity.ToTable("egreso");
            entity.HasKey(e => e.IdEgreso);
            entity.Property(e => e.IdEgreso).HasColumnName("id_egreso").ValueGeneratedOnAdd();
            entity.Property(e => e.IdSede).HasColumnName("id_sede").IsRequired();
            entity.Property(e => e.IdUsuario).HasColumnName("id_usuario");
            entity.Property(e => e.Fecha).HasColumnName("fecha").HasColumnType("date").IsRequired();
            entity.Property(e => e.Categoria).HasColumnName("categoria").HasMaxLength(30).IsRequired();
            entity.Property(e => e.Descripcion).HasColumnName("descripcion").HasMaxLength(200).IsRequired();
            entity.Property(e => e.Comprobante).HasColumnName("comprobante").HasMaxLength(100);
            entity.Property(e => e.Monto).HasColumnName("monto").HasPrecision(10, 2).IsRequired();
            entity.HasIndex(e => new { e.IdSede, e.Fecha }).HasDatabaseName("ix_egreso_id_sede_fecha");
            entity.HasIndex(e => e.IdUsuario).HasDatabaseName("ix_egreso_id_usuario");
            entity.HasOne<Sede>().WithMany().HasForeignKey(e => e.IdSede).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne<Usuario>().WithMany().HasForeignKey(e => e.IdUsuario).OnDelete(DeleteBehavior.SetNull);
        });

        // Mapeo EventoSeguridad (bitácora de seguridad, RNF-21): solo se inserta y se consulta
        modelBuilder.Entity<EventoSeguridad>(entity =>
        {
            entity.ToTable("evento_seguridad");
            entity.HasKey(e => e.IdEvento);
            entity.Property(e => e.IdEvento).HasColumnName("id_evento").ValueGeneratedOnAdd();
            entity.Property(e => e.Fecha).HasColumnName("fecha").IsRequired();
            entity.Property(e => e.Tipo).HasColumnName("tipo").HasMaxLength(40).IsRequired();
            entity.Property(e => e.IdUsuario).HasColumnName("id_usuario");
            entity.Property(e => e.Usuario).HasColumnName("usuario").HasMaxLength(50).IsRequired();
            entity.Property(e => e.Ip).HasColumnName("ip").HasMaxLength(45).IsRequired();
            entity.Property(e => e.Resultado).HasColumnName("resultado").HasMaxLength(10).IsRequired();
            entity.Property(e => e.Detalle).HasColumnName("detalle").HasMaxLength(250);
            entity.HasOne<Usuario>().WithMany().HasForeignKey(e => e.IdUsuario).OnDelete(DeleteBehavior.Restrict);
        });

        // Mapeo AlertaSeguridad (RNF-21)
        modelBuilder.Entity<AlertaSeguridad>(entity =>
        {
            entity.ToTable("alerta_seguridad");
            entity.HasKey(a => a.IdAlerta);
            entity.Property(a => a.IdAlerta).HasColumnName("id_alerta").ValueGeneratedOnAdd();
            entity.Property(a => a.Fecha).HasColumnName("fecha").IsRequired();
            entity.Property(a => a.Tipo).HasColumnName("tipo").HasMaxLength(30).IsRequired();
            entity.Property(a => a.Descripcion).HasColumnName("descripcion").HasMaxLength(250).IsRequired();
            entity.Property(a => a.Estado).HasColumnName("estado").HasMaxLength(10).IsRequired();
            entity.Property(a => a.IdUsuarioAfectado).HasColumnName("id_usuario_afectado");
            entity.Property(a => a.IdRevisadaPor).HasColumnName("id_revisada_por");
            entity.Property(a => a.FechaRevision).HasColumnName("fecha_revision");
            entity.HasOne<Usuario>().WithMany().HasForeignKey(a => a.IdUsuarioAfectado).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne<Usuario>().WithMany().HasForeignKey(a => a.IdRevisadaPor).OnDelete(DeleteBehavior.Restrict);
        });

        // Mapeo LaboratorioOptico
        modelBuilder.Entity<LaboratorioOptico>(entity =>
        {
            entity.ToTable("laboratorio_optico");
            entity.HasKey(l => l.IdLaboratorio);
            entity.Property(l => l.IdLaboratorio).HasColumnName("id_laboratorio").ValueGeneratedOnAdd();
            entity.Property(l => l.Nombre).HasColumnName("nombre").HasMaxLength(150).IsRequired();
            entity.Property(l => l.Ruc).HasColumnName("ruc").HasMaxLength(11);
            entity.Property(l => l.Telefono).HasColumnName("telefono");
            entity.Property(l => l.Direccion).HasColumnName("direccion");
            entity.Property(l => l.Activo).HasColumnName("activo").IsRequired();
        });

        // Mapeo Pedido
        modelBuilder.Entity<Pedido>(entity =>
        {
            entity.ToTable("pedido");
            entity.HasKey(p => p.IdPedido);
            entity.Property(p => p.IdPedido).HasColumnName("id_pedido").ValueGeneratedOnAdd();
            entity.Property(p => p.IdVenta).HasColumnName("id_venta").IsRequired();
            entity.Property(p => p.IdLaboratorio).HasColumnName("id_laboratorio").IsRequired();
            entity.Property(p => p.IdPrescripcion).HasColumnName("id_prescripcion").IsRequired();
            entity.Property(p => p.NumeroPedido).HasColumnName("numero_pedido").HasMaxLength(20).IsRequired();
            entity.Property(p => p.FechaPedido).HasColumnName("fecha_pedido").IsRequired();
            entity.Property(p => p.FechaEstimada).HasColumnName("fecha_estimada").IsRequired();
            entity.Property(p => p.Total).HasColumnName("total").HasPrecision(10, 2).IsRequired();
            entity.Property(p => p.Saldo).HasColumnName("saldo").HasPrecision(10, 2).IsRequired();
            entity.Property(p => p.Estado).HasColumnName("estado").HasMaxLength(20).IsRequired();
            entity.Property(p => p.Observaciones).HasColumnName("observaciones");

            entity.HasOne(p => p.Venta).WithMany().HasForeignKey(p => p.IdVenta).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(p => p.Laboratorio).WithMany().HasForeignKey(p => p.IdLaboratorio).OnDelete(DeleteBehavior.Restrict);
        });
    }
}
