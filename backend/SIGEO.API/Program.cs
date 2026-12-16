using Microsoft.EntityFrameworkCore;
using SIGEO.API.Hubs;
using SIGEO.API.Middleware;
using SIGEO.API.Observers;
using SIGEO.API.Security;
using SIGEO.Application.Interfaces;
using SIGEO.Application.Observers;
using SIGEO.Application.Services;
using SIGEO.Application.Strategies;
using SIGEO.Infrastructure.Data;
using SIGEO.Infrastructure.Repositories;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddControllers(opciones => opciones.Filters.Add<FalloConexionFiltro>())
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.ReferenceHandler = System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles;
    })
    // RNF-04 y RNF-12: los datos rechazados devuelven un mensaje claro y en español en «message»
    .ConfigureApiBehaviorOptions(opciones => opciones.InvalidModelStateResponseFactory = RespuestaValidacion.Crear);
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddSignalR();

// Configuración de CORS para REST y SignalR: solo el origen del frontend. En Render se indica con la
// variable Cors__Origenes (varias separadas por coma); en desarrollo, Vite.
string[] origenes = (builder.Configuration["Cors:Origenes"] ?? "http://localhost:5173,http://127.0.0.1:5173")
    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins(origenes)
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

// Comunicación segura (RNF-22, SDD 4.7.1): TLS 1.2 o superior si Kestrel atiende HTTPS directamente,
// HSTS de un año y respeto de X-Forwarded-Proto/For del proxy de Render (que termina el TLS).
builder.WebHost.ConfigureKestrel(kestrel => kestrel.ConfigureHttpsDefaults(https =>
    https.SslProtocols = System.Security.Authentication.SslProtocols.Tls12 | System.Security.Authentication.SslProtocols.Tls13));
builder.Services.AddHsts(hsts =>
{
    hsts.MaxAge = TimeSpan.FromDays(365);
    hsts.IncludeSubDomains = true;
});
builder.Services.Configure<Microsoft.AspNetCore.Builder.ForwardedHeadersOptions>(opciones =>
{
    opciones.ForwardedHeaders = Microsoft.AspNetCore.HttpOverrides.ForwardedHeaders.XForwardedFor
                              | Microsoft.AspNetCore.HttpOverrides.ForwardedHeaders.XForwardedProto;
    // Render no publica IPs fijas para su proxy: se confía en la cabecera que pone su balanceador
    opciones.KnownNetworks.Clear();
    opciones.KnownProxies.Clear();
});

// Configuración de Entity Framework Core con PostgreSQL
builder.Services.AddSingleton<FalloConexionInterceptor>();
builder.Services.AddSingleton<FalloComandoInterceptor>();
builder.Services.AddDbContext<SigeoDbContext>((sp, options) => options
    .UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection"))
    // RNF-04: marca la petición si se pierde la conexión con la base de datos
    .AddInterceptors(sp.GetRequiredService<FalloConexionInterceptor>(), sp.GetRequiredService<FalloComandoInterceptor>()));

// Inyección de dependencias de Seguridad y Autenticación (HU-15)
builder.Services.AddScoped<IPasswordService, PasswordService>();
builder.Services.AddScoped<IUsuarioRepository, UsuarioRepository>();
builder.Services.AddScoped<ISesionRepository, SesionRepository>();
builder.Services.AddSingleton<ISesionStore, SesionPersistenteStore>();
builder.Services.AddScoped<ISolicitudIdempotenteRepository, SolicitudIdempotenteRepository>();
builder.Services.AddScoped<IAuthService, AuthService>();

// Bitácora de seguridad (RNF-21, HU-18)
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<IContextoPeticion, ContextoPeticionHttp>();
builder.Services.AddScoped<IEventoSeguridadRepository, EventoSeguridadRepository>();
builder.Services.AddScoped<IBitacoraSeguridadService, BitacoraSeguridadService>();
builder.Services.AddScoped<IAlertaSeguridadRepository, AlertaSeguridadRepository>();
builder.Services.AddScoped<IMonitorSeguridadService, MonitorSeguridadService>();
builder.Services.AddScoped<IRegistroRespaldoRepository, RegistroRespaldoRepository>();
builder.Services.AddScoped<IRespaldoService, RespaldoService>();
builder.Services.AddHostedService<SIGEO.API.Services.VigilanciaRespaldos>();
builder.Services.AddSingleton<INotificadorSeguridad, SignalRNotificadorSeguridad>();
builder.Services.AddScoped<IUsuarioService, UsuarioService>();

// Inyección de dependencias de Clientes e Historial Comercial (HU-01, HU-02)
builder.Services.AddScoped<IClienteRepository, ClienteRepository>();
builder.Services.AddScoped<IClienteService, ClienteService>();

// Inyección de dependencias de Prescripciones Oftálmicas (HU-03)
builder.Services.AddScoped<IPrescripcionRepository, PrescripcionRepository>();
builder.Services.AddScoped<IPrescripcionService, PrescripcionService>();

// Inyección de dependencias de Productos y Catálogo (HU-08)
builder.Services.AddScoped<IProductoRepository, ProductoRepository>();
builder.Services.AddScoped<IProductoService, ProductoService>();

// Inyección de dependencias de Inventario por Sede (HU-09)
builder.Services.AddScoped<IInventarioRepository, InventarioRepository>();
builder.Services.AddScoped<IInventarioService, InventarioService>();

// Implementación del Patrón Observer para Alertas de Stock (HU-10)
builder.Services.AddSingleton<IStockObservable, StockObservable>();
builder.Services.AddSingleton<SignalRAlertaObserver>();
builder.Services.AddScoped<IAlertaStockRepository, AlertaStockRepository>();
builder.Services.AddScoped<IAlertaService, AlertaService>();

// Inyección de dependencias de Ventas y Cobranzas (HU-04, HU-06, HU-07)
builder.Services.AddScoped<IVentaRepository, VentaRepository>();
builder.Services.AddScoped<IVentaService, VentaService>();

// Registro de estrategias de medios de pago (Patrón Strategy)
builder.Services.AddScoped<IMedioPagoStrategy, EfectivoStrategy>();
builder.Services.AddScoped<IMedioPagoStrategy>(sp => new BilleteraDigitalStrategy(2, "Yape"));
builder.Services.AddScoped<IMedioPagoStrategy>(sp => new BilleteraDigitalStrategy(3, "Plin"));
builder.Services.AddScoped<IMedioPagoStrategy, TransferenciaStrategy>();
builder.Services.AddScoped<IMedioPagoStrategy, TarjetaPosStrategy>();
builder.Services.AddScoped<MedioPagoStrategyFactory>();

builder.Services.AddScoped<IPagoRepository, PagoRepository>();
builder.Services.AddScoped<IPagoService, PagoService>();

// Registro de egresos operativos por sede
builder.Services.AddScoped<IEgresoRepository, EgresoRepository>();
builder.Services.AddScoped<IEgresoService, EgresoService>();

// Inyección de dependencias de Pedidos a Laboratorio (HU-05)
builder.Services.AddScoped<ILaboratorioRepository, LaboratorioRepository>();
builder.Services.AddScoped<IPedidoRepository, PedidoRepository>();
builder.Services.AddScoped<IPedidoService, PedidoService>();

// Inyección de dependencias de Control de Entregas (HU-11)
builder.Services.AddScoped<IEntregaRepository, EntregaRepository>();
builder.Services.AddScoped<IEntregaService, EntregaService>();

// Panel de inicio de la tienda
builder.Services.AddScoped<IDashboardRepository, DashboardRepository>();
builder.Services.AddScoped<IDashboardService, DashboardService>();
builder.Services.AddScoped<IReporteComercialRepository, ReporteComercialRepository>();
builder.Services.AddScoped<IReporteComercialService, ReporteComercialService>();

var app = builder.Build();

// Registrar observador SignalR en el sujeto observable (Patrón Observer)
var stockObservable = app.Services.GetRequiredService<IStockObservable>();
var signalrObserver = app.Services.GetRequiredService<SignalRAlertaObserver>();
stockObservable.RegistrarObserver(signalrObserver);

// En desarrollo, crear la base de datos local si aún no existe (PostgreSQL)
if (app.Environment.IsDevelopment())
{
    await DatabaseSeeder.EnsureDatabaseExistsAsync(builder.Configuration.GetConnectionString("DefaultConnection")!);
}

// Ejecutar Data Seeder para Sedes, Roles y Usuarios de prueba
using (var scope = app.Services.CreateScope())
{
    var context = scope.ServiceProvider.GetRequiredService<SigeoDbContext>();
    var passwordService = scope.ServiceProvider.GetRequiredService<IPasswordService>();
    // Los datos de demostración (clientes, ventas, pedidos) se siembran en desarrollo; en producción, solo con Sembrador__DatosEjemplo
    await DatabaseSeeder.SeedAsync(context, passwordService,
        datosDemostracion: app.Environment.IsDevelopment(),
        claveInicial: builder.Configuration["Sembrador:ClaveInicial"],
        datosEjemplo: builder.Configuration.GetValue<bool>("Sembrador:DatosEjemplo"));
}

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// Detrás del proxy de Render: esquema e IP reales (HTTPS y la IP de la bitácora)
app.UseForwardedHeaders();

// Red de seguridad: ninguna excepción sin atender sale como página de error con la traza
app.UseMiddleware<ManejadorErroresMiddleware>();

if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
}
app.UseHttpsRedirection();

app.UseCors("AllowFrontend");

// Operaciones de registro con Idempotency-Key: un reintento no repite la venta, el cobro, etc.
app.UseMiddleware<IdempotenciaMiddleware>();

app.UseAuthorization();

app.MapControllers();
app.MapHub<AlertaHub>("/hubs/alertas");

app.Run();

// Permite que las pruebas de integración (WebApplicationFactory) levanten la API.
public partial class Program { }
