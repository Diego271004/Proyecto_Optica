using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;
using SIGEO.Application.Validation;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Services;

public class PedidoService : IPedidoService
{
    private readonly IPedidoRepository _pedidoRepository;
    private readonly IVentaRepository _ventaRepository;
    private readonly ILaboratorioRepository _laboratorioRepository;
    private readonly IPagoRepository _pagoRepository;
    private readonly IPrescripcionRepository _prescripcionRepository;
    private const decimal AnticipoMinimoLunas = 50.00m;

    public PedidoService(
        IPedidoRepository pedidoRepository,
        IVentaRepository ventaRepository,
        ILaboratorioRepository laboratorioRepository,
        IPagoRepository pagoRepository,
        IPrescripcionRepository prescripcionRepository)
    {
        _pedidoRepository = pedidoRepository;
        _ventaRepository = ventaRepository;
        _laboratorioRepository = laboratorioRepository;
        _pagoRepository = pagoRepository;
        _prescripcionRepository = prescripcionRepository;
    }

    private const string MensajeLaboratorio = "SELECCIONE UN LABORATORIO ÓPTICO"; // MSG-12

    public async Task<Pedido> GenerarPedidoAsync(CrearPedidoRequestDto dto)
    {
        Validador.ValidarCondicion(dto.IdLaboratorio > 0, MensajeLaboratorio);
        Validador.ValidarPresente(dto.IdVenta > 0);

        await ExigirLaboratorioActivoAsync(dto.IdLaboratorio);
        var venta = await ObtenerVentaConLunasAsync(dto.IdVenta);
        long idPrescripcion = ResolverReceta(dto.IdPrescripcion, venta);
        await ExigirRecetaDelClienteAsync(idPrescripcion, venta.IdCliente);
        await ExigirPedidoNuevoYAnticipoAsync(dto.IdVenta);

        var pedido = new Pedido
        {
            IdVenta = dto.IdVenta,
            IdLaboratorio = dto.IdLaboratorio,
            IdPrescripcion = idPrescripcion,
            NumeroPedido = string.Empty,
            FechaPedido = DateTime.UtcNow,
            FechaEstimada = dto.FechaEstimada == default ? DateTime.UtcNow.AddDays(3) : dto.FechaEstimada,
            Total = venta.Total,
            Saldo = venta.Saldo,
            Estado = "EN_LABORATORIO",
            Observaciones = dto.Observaciones?.Trim()
        };

        return await _pedidoRepository.InsertarAsync(pedido);
    }

    /// <summary>
    /// El pedido usa las medidas registradas con las lunas de la venta. Si se corrigieron antes de
    /// enviar el pedido, llega la receta nueva y se usa esa. Ventas anteriores sin medidas asociadas
    /// deben indicar la receta.
    /// </summary>
    private static long ResolverReceta(long idPrescripcionEnviada, Venta venta)
    {
        if (idPrescripcionEnviada > 0)
        {
            return idPrescripcionEnviada;
        }

        long? deLaVenta = venta.Detalles.FirstOrDefault(d => d.IdPrescripcion.HasValue)?.IdPrescripcion;
        if (deLaVenta == null)
        {
            throw new ArgumentException("REGISTRE LAS MEDIDAS DE LAS LUNAS DE LA VENTA");
        }

        return deLaVenta.Value;
    }

    private async Task ExigirLaboratorioActivoAsync(int idLaboratorio)
    {
        var laboratorio = await _laboratorioRepository.ObtenerPorIdAsync(idLaboratorio);
        Validador.ValidarPresente(laboratorio != null && laboratorio.Activo, MensajeLaboratorio);
    }

    private async Task<Venta> ObtenerVentaConLunasAsync(long idVenta)
    {
        var venta = await _ventaRepository.ObtenerPorIdAsync(idVenta);
        if (venta == null)
        {
            throw new InvalidOperationException("VENTA NO ENCONTRADA");
        }

        if (!venta.TieneLunas)
        {
            throw new InvalidOperationException("LA VENTA NO INCLUYE LUNAS DE LABORATORIO");
        }

        return venta;
    }

    private async Task ExigirRecetaDelClienteAsync(long idPrescripcion, long idCliente)
    {
        var prescripcion = await _prescripcionRepository.ObtenerPorIdAsync(idPrescripcion);
        if (prescripcion == null || prescripcion.IdCliente != idCliente)
        {
            throw new InvalidOperationException("LA RECETA NO PERTENECE AL CLIENTE DE LA VENTA");
        }
    }

    /// <summary>Una venta tiene un solo pedido y debe haber pagado el anticipo mínimo (MSG-11).</summary>
    private async Task ExigirPedidoNuevoYAnticipoAsync(long idVenta)
    {
        if (await _pedidoRepository.ObtenerPorVentaAsync(idVenta) != null)
        {
            throw new InvalidOperationException("YA EXISTE UN PEDIDO REGISTRADO PARA ESTA VENTA");
        }

        decimal totalPagado = await _pagoRepository.ObtenerTotalPagadoPorVentaAsync(idVenta);
        if (totalPagado < AnticipoMinimoLunas)
        {
            throw new InvalidOperationException("ANTICIPO INSUFICIENTE. EL MONTO MÍNIMO REQUERIDO ES DE S/ 50.00");
        }
    }

    public async Task<List<Pedido>> ListarPedidosAsync()
    {
        return await _pedidoRepository.ObtenerTodosAsync();
    }

    public Task<List<VentaPendientePedidoResponseDto>> ListarVentasPendientesDePedidoAsync(short? idSede = null)
    {
        return _pedidoRepository.ObtenerVentasPendientesDePedidoAsync(idSede);
    }

    public async Task<List<LaboratorioOptico>> ListarLaboratoriosAsync()
    {
        return await _laboratorioRepository.ObtenerTodosAsync();
    }

    /// <summary>Registra un laboratorio externo. No se admiten dos activos con el mismo nombre.</summary>
    public async Task<LaboratorioOptico> RegistrarLaboratorioAsync(LaboratorioRequestDto dto)
    {
        string nombre = dto.Nombre?.Trim() ?? string.Empty;
        Validador.ValidarCondicion(nombre.Length > 0, "INGRESE EL NOMBRE DEL LABORATORIO");
        if (await _laboratorioRepository.ObtenerActivoPorNombreAsync(nombre) != null)
        {
            throw new InvalidOperationException("YA EXISTE UN LABORATORIO CON ESE NOMBRE");
        }

        return await _laboratorioRepository.InsertarAsync(new LaboratorioOptico
        {
            Nombre = nombre,
            Activo = true
        });
    }

    /// <summary>
    /// Quita un laboratorio de la lista. Se desactiva en lugar de borrarse para que los pedidos
    /// ya enviados a ese laboratorio conserven su historial.
    /// </summary>
    public async Task EliminarLaboratorioAsync(int idLaboratorio)
    {
        var laboratorio = await _laboratorioRepository.ObtenerPorIdAsync(idLaboratorio);
        if (laboratorio == null || !laboratorio.Activo)
        {
            throw new KeyNotFoundException("LABORATORIO NO ENCONTRADO");
        }

        laboratorio.Activo = false;
        await _laboratorioRepository.ActualizarAsync(laboratorio);
    }

    public async Task<Pedido?> ObtenerPedidoPorVentaAsync(long idVenta)
    {
        return await _pedidoRepository.ObtenerPorVentaAsync(idVenta);
    }

    public async Task<Pedido> ActualizarEstadoAsync(long idPedido, string nuevoEstado, short? idSede)
    {
        var pedido = await _pedidoRepository.ObtenerPorIdAsync(idPedido);
        if (pedido == null)
        {
            throw new KeyNotFoundException("PEDIDO NO ENCONTRADO");
        }

        var venta = await _ventaRepository.ObtenerPorIdAsync(pedido.IdVenta);
        if (venta == null || (idSede.HasValue && venta.IdSede != idSede.Value))
        {
            throw new KeyNotFoundException("PEDIDO NO ENCONTRADO");
        }

        var siguienteEstado = pedido.Estado switch
        {
            "PENDIENTE" => "EN_LABORATORIO",
            "EN_LABORATORIO" => "LISTO",
            _ => null
        };

        if (!string.Equals(nuevoEstado, siguienteEstado, StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException("EL ESTADO DEL PEDIDO SOLO PUEDE AVANZAR A LA SIGUIENTE ETAPA");
        }

        pedido.Estado = siguienteEstado!;
        await _pedidoRepository.ActualizarAsync(pedido);
        return pedido;
    }
}
