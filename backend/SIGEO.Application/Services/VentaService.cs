using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;
using SIGEO.Application.Validation;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Services;

public partial class VentaService : IVentaService
{
    private readonly IVentaRepository _ventaRepository;
    private readonly IProductoRepository _productoRepository;
    private readonly IClienteRepository _clienteRepository;
    private readonly IInventarioService _inventarioService;
    private readonly IPedidoRepository _pedidoRepository;
    private readonly IPrescripcionRepository _prescripcionRepository;
    private readonly IBitacoraSeguridadService _bitacora;

    public VentaService(
        IVentaRepository ventaRepository,
        IProductoRepository productoRepository,
        IClienteRepository clienteRepository,
        IInventarioService inventarioService,
        IPedidoRepository pedidoRepository,
        IPrescripcionRepository prescripcionRepository,
        IBitacoraSeguridadService bitacora)
    {
        _bitacora = bitacora;
        _ventaRepository = ventaRepository;
        _productoRepository = productoRepository;
        _clienteRepository = clienteRepository;
        _inventarioService = inventarioService;
        _pedidoRepository = pedidoRepository;
        _prescripcionRepository = prescripcionRepository;
    }

    // Límites de validación de la venta (HU-04, MSG-06, MSG-07, MSG-09, MSG-10)
    private const int MaxLineas = 30;
    private const int MaxCantidad = 99;
    private const decimal MaxPrecio = 20000m;
    private const int MaxDescripcion = 200;
    private const string TipoProducto = "PRODUCTO";
    private const string TipoLunas = "LUNAS_LABORATORIO";
    private const string MensajeDetalleInvalido = "DETALLE DE VENTA NO VÁLIDO";
    private static readonly string[] TiposItem = { TipoProducto, TipoLunas };
    public static readonly string[] TiposLuna = { "MONOFOCAL", "BIFOCAL", "MULTIFOCAL", "OCUPACIONAL" };
    private static readonly string[] TiposLunaConAdicion = { "BIFOCAL", "MULTIFOCAL", "OCUPACIONAL" };

    // Resultado intermedio de armar las líneas de una venta
    private sealed record LineasVenta(List<DetalleVenta> Detalles, decimal Subtotal, bool TieneLunas);

    public async Task<Venta> RegistrarVentaAsync(CrearVentaRequestDto dto)
    {
        ValidarCabecera(dto.IdCliente, dto.Detalles, dto.Descuento);
        var (origen, fechaOperacion) = ValidarOrigen(dto.Origen, dto.FechaOperacion);
        await ExigirClienteExistenteAsync(dto.IdCliente);

        var lineas = await ArmarLineasNuevasAsync(dto.Detalles, dto.IdCliente);
        Validador.ValidarCondicion(dto.Descuento <= lineas.Subtotal); // MSG-07: el descuento no supera el subtotal

        decimal total = lineas.Subtotal - dto.Descuento;
        var venta = new Venta
        {
            IdCliente = dto.IdCliente,
            IdUsuario = dto.IdUsuario,
            IdSede = dto.IdSede,
            NumeroVenta = string.Empty,
            FechaVenta = DateTime.UtcNow,
            Subtotal = lineas.Subtotal,
            Descuento = dto.Descuento,
            Total = total,
            Saldo = total,
            Estado = "PENDIENTE_PAGO",
            TieneLunas = lineas.TieneLunas,
            Detalles = lineas.Detalles,
            Origen = origen,
            FechaOperacion = fechaOperacion
        };

        var deduccionesStock = SumarCantidadesPorProducto(lineas.Detalles)
            .Select(kv => (kv.Key, kv.Value))
            .ToList();
        var registrada = await _ventaRepository.RegistrarVentaTransaccionalAsync(venta, deduccionesStock);
        await EvaluarAlertasStockAsync(deduccionesStock.Select(d => d.Key), venta.IdSede);
        return registrada;
    }

    /// <summary>
    /// RF-24: después de una venta, edición o anulación ya guardada se revisa el stock mínimo de los
    /// productos que cambiaron. Si la revisión falla, la venta sigue guardada; la alerta se vuelve a
    /// evaluar con el siguiente movimiento de ese producto.
    /// </summary>
    private async Task EvaluarAlertasStockAsync(IEnumerable<long> idsProducto, short idSede)
    {
        try
        {
            await _inventarioService.EvaluarAlertasAsync(idsProducto, idSede);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            System.Diagnostics.Trace.TraceWarning($"No se pudo evaluar la alerta de stock: {ex.Message}");
        }
    }

    private const string OrigenSistema = "SISTEMA";
    private const string OrigenContingencia = "CONTINGENCIA";
    private static readonly string[] Origenes = { OrigenSistema, OrigenContingencia };
    private static readonly TimeSpan AntiguedadMaximaContingencia = TimeSpan.FromDays(30);

    /// <summary>
    /// RN-15: una venta del cuaderno de contingencia guarda la fecha y hora anotadas (hora de Lima), que no
    /// puede ser futura ni de hace más de 30 días. Se admite un minuto de adelanto solo por la diferencia de reloj
    /// entre el equipo de la tienda y el servidor. El stock se descuenta igual que en una venta normal; si no
    /// coincide, la diferencia la autoriza la Administradora General ajustando el stock.
    /// </summary>
    private static (string Origen, DateTime? FechaOperacionUtc) ValidarOrigen(string? origen, DateTime? fechaOperacion)
    {
        string valor = string.IsNullOrWhiteSpace(origen) ? OrigenSistema : Validador.ValidarOpcion(origen, Origenes);
        if (valor == OrigenSistema) return (valor, null);

        if (!fechaOperacion.HasValue)
        {
            throw new ArgumentException("INDIQUE LA FECHA Y HORA ANOTADAS EN EL CUADERNO DE CONTINGENCIA");
        }

        DateTime utc = fechaOperacion.Value.Kind == DateTimeKind.Utc
            ? fechaOperacion.Value
            : HoraLima.AUtc(fechaOperacion.Value);
        DateTime ahora = DateTime.UtcNow;
        if (utc > ahora.AddMinutes(1))
        {
            throw new ArgumentException("LA FECHA DEL CUADERNO NO PUEDE SER POSTERIOR A LA HORA ACTUAL");
        }
        if (utc < ahora - AntiguedadMaximaContingencia)
        {
            throw new ArgumentException("LA FECHA DEL CUADERNO TIENE MÁS DE 30 DÍAS. CONSULTE CON LA ADMINISTRADORA GENERAL");
        }
        // El orden cronológico por sede se comprueba al guardar, dentro de la transacción (VentaRepository)
        return (valor, utc);
    }

    public async Task<Venta> ActualizarVentaAsync(long idVenta, ActualizarVentaRequestDto dto, short idSede)
    {
        var venta = await ObtenerVentaEditableAsync(idVenta, idSede);

        ValidarCabecera(dto.IdCliente, dto.Detalles, dto.Descuento);
        await ExigirClienteExistenteAsync(dto.IdCliente);

        var lineas = await ArmarLineasActualizadasAsync(venta, dto.Detalles, dto.IdCliente);
        Validador.ValidarCondicion(dto.Descuento <= lineas.Subtotal);

        decimal total = lineas.Subtotal - dto.Descuento;
        decimal pagado = venta.Pagos.Sum(p => p.MontoTotal);
        if (total < pagado)
        {
            throw new InvalidOperationException("EL NUEVO TOTAL NO PUEDE SER MENOR A LOS PAGOS YA REGISTRADOS");
        }

        var cambiosStock = CalcularCambiosStock(venta.Detalles, lineas.Detalles);

        venta.IdCliente = dto.IdCliente;
        venta.Subtotal = lineas.Subtotal;
        venta.Descuento = dto.Descuento;
        venta.Total = total;
        venta.Saldo = total - pagado;
        venta.TieneLunas = lineas.TieneLunas;
        venta.Estado = DeterminarEstadoPago(venta.Saldo, pagado);

        await _ventaRepository.ActualizarVentaTransaccionalAsync(venta, lineas.Detalles, cambiosStock);
        await EvaluarAlertasStockAsync(cambiosStock.Select(c => c.IdProducto), venta.IdSede);
        return venta;
    }

    public async Task AnularVentaAsync(long idVenta, short idSede)
    {
        var venta = await _ventaRepository.ObtenerPorIdAsync(idVenta);
        if (venta == null || venta.IdSede != idSede)
        {
            throw new InvalidOperationException("VENTA NO ENCONTRADA");
        }

        if (venta.Estado == "ANULADO")
        {
            throw new InvalidOperationException("LA VENTA YA ESTÁ ANULADA");
        }

        // Se conservan los pagos como parte del historial; la anulación no representa un reembolso.
        // El pedido también queda registrado, pero en estado CANCELADO para que no siga en operación.
        var pedido = await _pedidoRepository.ObtenerPorVentaAsync(idVenta);
        if (pedido != null)
        {
            pedido.Estado = "CANCELADO";
            var notaAnulacion = $"Venta anulada el {DateTime.UtcNow:yyyy-MM-dd HH:mm} UTC.";
            pedido.Observaciones = string.IsNullOrWhiteSpace(pedido.Observaciones)
                ? notaAnulacion
                : $"{pedido.Observaciones.Trim()}\n{notaAnulacion}";
        }

        // Al anular, todo el stock vendido vuelve al inventario
        var cambiosStock = SumarCantidadesPorProducto(venta.Detalles)
            .Select(kv => (IdProducto: kv.Key, Cambio: -kv.Value))
            .ToList();

        venta.Estado = "ANULADO";
        venta.Saldo = 0;
        await _ventaRepository.AnularVentaTransaccionalAsync(venta, cambiosStock, pedido);
        await EvaluarAlertasStockAsync(cambiosStock.Select(c => c.IdProducto), venta.IdSede);

        // CA-07 / RNF-21: cada anulación queda en la bitácora de seguridad
        await _bitacora.RegistrarAsync(new NuevoEventoSeguridad(
            TipoEventoSeguridad.VentaAnulada, ResultadoEventoSeguridad.Exito,
            FormattableString.Invariant($"Venta {venta.NumeroVenta} por S/ {venta.Total:0.00}")));
    }

    // ---------------------------------------------------------------------------------------
    // Pasos pequeños de validación y armado (cada uno hace una sola tarea)
    // ---------------------------------------------------------------------------------------

    /// <summary>MSG-06 y MSG-07: cliente, líneas y descuento de la cabecera de la venta.</summary>
    private static void ValidarCabecera(long idCliente, IReadOnlyCollection<CrearDetalleVentaRequestDto>? detalles, decimal descuento)
    {
        Validador.ValidarPresente(idCliente > 0 && detalles != null && detalles.Count > 0);
        Validador.ValidarCondicion(detalles!.Count <= MaxLineas && descuento >= 0);
        Validador.ValidarCentimos(descuento); // RN-05
    }

    private async Task ExigirClienteExistenteAsync(long idCliente)
    {
        if (await _clienteRepository.ObtenerPorIdAsync(idCliente) == null)
        {
            throw new InvalidOperationException("CLIENTE NO ENCONTRADO"); // MSG-09
        }
    }

    private async Task ExigirSinPedidoAsync(long idVenta, string mensaje)
    {
        if (await _pedidoRepository.ObtenerPorVentaAsync(idVenta) != null)
        {
            throw new InvalidOperationException(mensaje);
        }
    }

    /// <summary>Una venta solo se edita si es de su sede, no está anulada y no tiene pedido a laboratorio.</summary>
    private async Task<Venta> ObtenerVentaEditableAsync(long idVenta, short idSede)
    {
        var venta = await _ventaRepository.ObtenerPorIdAsync(idVenta);
        if (venta == null || venta.IdSede != idSede)
        {
            throw new InvalidOperationException("VENTA NO ENCONTRADA");
        }

        if (venta.Estado == "ANULADO")
        {
            throw new InvalidOperationException("NO SE PUEDE EDITAR UNA VENTA ANULADA");
        }

        await ExigirSinPedidoAsync(idVenta, "NO SE PUEDE EDITAR UNA VENTA QUE YA TIENE UN PEDIDO DE LABORATORIO");
        return venta;
    }

    /// <summary>Valida descripción, tipo y cantidad de una línea; devuelve ambos textos normalizados.</summary>
    private static (string Descripcion, string Tipo) ValidarLinea(CrearDetalleVentaRequestDto item)
    {
        string descripcion = Validador.ValidarTexto(item.Descripcion, MaxDescripcion);
        string tipo = Validador.ValidarOpcion(item.TipoItem, TiposItem);
        Validador.ValidarRango(item.Cantidad, 1, MaxCantidad);
        return (descripcion, tipo);
    }

    private static void ValidarPrecio(decimal precio)
    {
        Validador.ValidarRango(precio, 0.01m, MaxPrecio);
        Validador.ValidarCentimos(precio); // RN-05
    }

    private static DetalleVenta CrearDetalle(CrearDetalleVentaRequestDto item, string tipo, string descripcion, decimal precio)
    {
        bool esLunas = tipo == TipoLunas;
        return new DetalleVenta
        {
            IdProducto = item.IdProducto,
            TipoItem = tipo,
            Descripcion = descripcion,
            Cantidad = item.Cantidad,
            PrecioUnitario = precio,
            Subtotal = item.Cantidad * precio,
            TipoLuna = esLunas ? item.TipoLuna : null,
            IdPrescripcion = esLunas ? item.IdPrescripcion : null,
            // La receta nueva se inserta con la venta: si la venta falla, no queda una receta suelta
            Prescripcion = esLunas && item.Medidas != null ? PrescripcionService.CrearValidada(item.Medidas) : null
        };
    }

    private async Task<Producto> ObtenerProductoActivoAsync(long idProducto)
    {
        var producto = await _productoRepository.ObtenerPorIdAsync(idProducto);
        if (producto == null || producto.Estado != "ACTIVO")
        {
            throw new InvalidOperationException("PRODUCTO NO ENCONTRADO");
        }

        return producto;
    }

    private async Task<LineasVenta> ArmarLineasNuevasAsync(List<CrearDetalleVentaRequestDto> items, long idCliente)
    {
        var detalles = new List<DetalleVenta>();
        bool tieneLunas = false;

        foreach (var item in items)
        {
            var (descripcion, tipo) = ValidarLinea(item);
            decimal precio = item.PrecioUnitario;

            if (tipo == TipoLunas)
            {
                // Las lunas las fabrica el laboratorio: no tienen producto ni inventario
                tieneLunas = true;
                item.IdProducto = null;
                await ValidarDatosLunasAsync(item, idCliente);
            }
            else
            {
                Validador.ValidarPresente(item.IdProducto.HasValue);
                var producto = await ObtenerProductoActivoAsync(item.IdProducto!.Value);
                precio = producto.PrecioVenta; // el precio de un producto lo define el catálogo
            }

            ValidarPrecio(precio);
            detalles.Add(CrearDetalle(item, tipo, descripcion, precio));
        }

        return new LineasVenta(detalles, detalles.Sum(d => d.Subtotal), tieneLunas);
    }

    private async Task<LineasVenta> ArmarLineasActualizadasAsync(Venta venta, List<ActualizarDetalleVentaRequestDto> items, long idCliente)
    {
        var existentes = venta.Detalles.ToDictionary(d => d.IdDetalleVenta);
        var usados = new HashSet<long>();
        var detalles = new List<DetalleVenta>();
        bool tieneLunas = false;

        foreach (var item in items)
        {
            var (descripcion, tipo) = ValidarLinea(item);
            var existente = BuscarLineaExistente(item, existentes, usados);

            decimal precio;
            if (tipo == TipoLunas)
            {
                ValidarLineaLunas(item, existente, tipo);
                // Al editar la venta se conservan el tipo y la receta si la línea no los reenvía
                item.TipoLuna ??= existente?.TipoLuna;
                item.IdPrescripcion ??= existente?.IdPrescripcion;
                await ValidarDatosLunasAsync(item, idCliente);
                tieneLunas = true;
                precio = item.PrecioUnitario;
            }
            else if (tipo == TipoProducto && item.IdProducto.HasValue)
            {
                precio = await ObtenerPrecioDeProductoAsync(item, existente, tipo);
            }
            else
            {
                throw new InvalidOperationException(MensajeDetalleInvalido);
            }

            ValidarPrecio(precio);
            detalles.Add(CrearDetalle(item, tipo, descripcion, precio));
        }

        return new LineasVenta(detalles, detalles.Sum(d => d.Subtotal), tieneLunas);
    }

    /// <summary>Si la línea ya existía, debe pertenecer a esta venta y no repetirse.</summary>
    private static DetalleVenta? BuscarLineaExistente(
        ActualizarDetalleVentaRequestDto item, Dictionary<long, DetalleVenta> existentes, HashSet<long> usados)
    {
        if (!item.IdDetalleVenta.HasValue)
        {
            return null;
        }

        var existente = existentes.GetValueOrDefault(item.IdDetalleVenta.Value);
        if (existente == null || !usados.Add(item.IdDetalleVenta.Value))
        {
            throw new InvalidOperationException(MensajeDetalleInvalido);
        }

        return existente;
    }

    private static void ValidarLineaLunas(CrearDetalleVentaRequestDto item, DetalleVenta? existente, string tipo)
    {
        bool lunasConProducto = item.IdProducto.HasValue;
        bool existenteNoEsLunas = existente != null && (existente.TipoItem != tipo || existente.IdProducto.HasValue);
        if (lunasConProducto || existenteNoEsLunas)
        {
            throw new InvalidOperationException(MensajeDetalleInvalido);
        }
    }

    /// <summary>Una línea existente conserva su precio; una nueva toma el precio vigente del catálogo.</summary>
    private async Task<decimal> ObtenerPrecioDeProductoAsync(CrearDetalleVentaRequestDto item, DetalleVenta? existente, string tipo)
    {
        if (existente != null)
        {
            if (existente.TipoItem != tipo || existente.IdProducto != item.IdProducto)
            {
                throw new InvalidOperationException("NO SE PUEDE CAMBIAR EL PRODUCTO DE UNA LÍNEA EXISTENTE");
            }

            return existente.PrecioUnitario;
        }

        var producto = await ObtenerProductoActivoAsync(item.IdProducto!.Value);
        return producto.PrecioVenta;
    }

    private static string DeterminarEstadoPago(decimal saldo, decimal pagado)
    {
        if (saldo == 0)
        {
            return "PAGADA";
        }

        return pagado > 0 ? "PAGO_PARCIAL" : "PENDIENTE_PAGO";
    }

    /// <summary>Cantidad total por producto de las líneas que sí descuentan inventario.</summary>
    private static Dictionary<long, int> SumarCantidadesPorProducto(IEnumerable<DetalleVenta> detalles)
    {
        return detalles
            .Where(d => d.IdProducto.HasValue)
            .GroupBy(d => d.IdProducto!.Value)
            .ToDictionary(g => g.Key, g => g.Sum(d => d.Cantidad));
    }

    /// <summary>Diferencia de stock por producto entre las líneas anteriores y las nuevas (solo los que cambian).</summary>
    private static List<(long IdProducto, int Cambio)> CalcularCambiosStock(
        IEnumerable<DetalleVenta> anteriores, IEnumerable<DetalleVenta> nuevas)
    {
        var cantidadesAnteriores = SumarCantidadesPorProducto(anteriores);
        var cantidadesNuevas = SumarCantidadesPorProducto(nuevas);
        return cantidadesAnteriores.Keys.Union(cantidadesNuevas.Keys)
            .Select(idProducto => (
                IdProducto: idProducto,
                Cambio: cantidadesNuevas.GetValueOrDefault(idProducto) - cantidadesAnteriores.GetValueOrDefault(idProducto)))
            .Where(c => c.Cambio != 0)
            .ToList();
    }

    public async Task<Venta?> ObtenerPorIdAsync(long idVenta)
    {
        return await _ventaRepository.ObtenerPorIdAsync(idVenta);
    }

    public Task<PaginaVentasDto> ListarVentasAsync(FiltroVentasDto filtro) => _ventaRepository.ListarPaginaAsync(filtro);

    public async Task<List<Producto>> ListarProductosAsync(string? criterio = null)
    {
        return await _productoRepository.ObtenerCatalogoAsync(criterio);
    }
}
