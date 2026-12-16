using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;
using SIGEO.Application.Validation;
using SIGEO.Application.Strategies;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Services;

public class PagoService : IPagoService
{
    private readonly IPagoRepository _pagoRepository;
    private readonly IVentaRepository _ventaRepository;
    private readonly MedioPagoStrategyFactory _strategyFactory;
    private const decimal AnticipoMinimoLunas = 50.00m;

    public PagoService(
        IPagoRepository pagoRepository,
        IVentaRepository ventaRepository,
        MedioPagoStrategyFactory strategyFactory)
    {
        _pagoRepository = pagoRepository;
        _ventaRepository = ventaRepository;
        _strategyFactory = strategyFactory;
    }

    public async Task<Pago> RegistrarPagoAsync(RegistrarPagoRequestDto dto)
    {
        Validador.ValidarPresente(dto.Detalles != null && dto.Detalles.Count > 0);

        var venta = await ObtenerVentaConSaldoAsync(dto.IdVenta);
        var detallesPago = ValidarDetallesDePago(dto.Detalles);
        decimal totalPago = detallesPago.Sum(d => d.Monto);

        // MSG-13: el monto no puede ser mayor al saldo pendiente
        if (totalPago > venta.Saldo)
        {
            throw new InvalidOperationException("EL MONTO NO PUEDE SER MAYOR AL SALDO PENDIENTE");
        }

        // HU-07 / RF-15: anticipo mínimo obligatorio de S/ 50.00 en el primer pago de una venta con lunas
        bool esPrimerPago = await _pagoRepository.ObtenerTotalPagadoPorVentaAsync(dto.IdVenta) == 0;
        bool esAnticipoDeLunas = esPrimerPago && venta.TieneLunas;
        if (esAnticipoDeLunas && totalPago < AnticipoMinimoLunas)
        {
            throw new InvalidOperationException("ANTICIPO INSUFICIENTE. EL MONTO MÍNIMO REQUERIDO ES DE S/ 50.00"); // MSG-11
        }

        var pago = new Pago
        {
            IdVenta = dto.IdVenta,
            IdUsuario = dto.IdUsuario,
            FechaPago = DateTime.UtcNow,
            MontoTotal = totalPago,
            EsAnticipo = esAnticipoDeLunas,
            Detalles = detallesPago
        };

        var pagoGuardado = await _pagoRepository.InsertarAsync(pago);
        await AplicarPagoALaVentaAsync(venta, totalPago);
        return pagoGuardado;
    }

    /// <summary>La venta debe existir y tener saldo pendiente para poder cobrarse.</summary>
    private async Task<Venta> ObtenerVentaConSaldoAsync(long idVenta)
    {
        var venta = await _ventaRepository.ObtenerPorIdAsync(idVenta);
        if (venta == null)
        {
            throw new InvalidOperationException("VENTA NO ENCONTRADA");
        }

        // CUS-04: una venta anulada no admite pagos
        if (venta.Estado == "ANULADO")
        {
            throw new InvalidOperationException("LA VENTA ESTÁ ANULADA Y NO ADMITE PAGOS");
        }

        if (venta.Saldo <= 0)
        {
            throw new InvalidOperationException("LA VENTA YA SE ENCUENTRA CANCELADA");
        }

        return venta;
    }

    /// <summary>Valida cada medio de pago con su estrategia (Patrón Strategy, Secciones 4.6.4 y 5.7.3 del SDD).</summary>
    private List<DetallePago> ValidarDetallesDePago(IEnumerable<DetallePagoRequestDto> items)
    {
        var detalles = new List<DetallePago>();
        foreach (var item in items)
        {
            Validador.ValidarCentimos(item.Monto); // RN-05
            var estrategia = _strategyFactory.ObtenerEstrategia(item.IdMedioPago);
            var resultado = estrategia.ValidarYCalcular(item.Monto, item.MontoRecibido, item.Referencia);
            Validador.ValidarPresente(resultado.EsValido, resultado.MensajeError ?? "ERROR EN DETALLE DE PAGO");

            detalles.Add(new DetallePago
            {
                IdMedioPago = item.IdMedioPago,
                Monto = resultado.Monto,
                MontoRecibido = item.MontoRecibido,
                Vuelto = resultado.Vuelto,
                Referencia = item.Referencia?.Trim()
            });
        }

        return detalles;
    }

    /// <summary>Descuenta el pago del saldo y deja la venta como pagada o con pago parcial.</summary>
    private async Task AplicarPagoALaVentaAsync(Venta venta, decimal totalPago)
    {
        venta.Saldo -= totalPago;
        if (venta.Saldo <= 0)
        {
            venta.Saldo = 0;
            venta.Estado = "PAGADA";
        }
        else
        {
            venta.Estado = "PAGO_PARCIAL";
        }

        await _ventaRepository.ActualizarAsync(venta);
    }

    public async Task<List<Pago>> ObtenerPagosPorVentaAsync(long idVenta)
    {
        return await _pagoRepository.ObtenerPorVentaAsync(idVenta);
    }
}
