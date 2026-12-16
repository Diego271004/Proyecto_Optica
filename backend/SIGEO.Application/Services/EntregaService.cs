using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Services;

public class EntregaService : IEntregaService
{
    private readonly IEntregaRepository _entregaRepository;
    private readonly IPedidoRepository _pedidoRepository;
    private readonly IVentaRepository _ventaRepository;

    public EntregaService(
        IEntregaRepository entregaRepository,
        IPedidoRepository pedidoRepository,
        IVentaRepository ventaRepository)
    {
        _entregaRepository = entregaRepository;
        _pedidoRepository = pedidoRepository;
        _ventaRepository = ventaRepository;
    }

    public async Task<Entrega> RegistrarEntregaAsync(RegistrarEntregaRequestDto dto, short? idSede = null)
    {
        var pedido = await _pedidoRepository.ObtenerPorIdAsync(dto.IdPedido);
        if (pedido == null)
        {
            throw new InvalidOperationException("PEDIDO NO ENCONTRADO");
        }

        // Validación: El pedido no debe haber sido entregado previamente (MSG-16)
        if (pedido.Estado == "ENTREGADO")
        {
            throw new InvalidOperationException("EL PEDIDO YA FUE ENTREGADO"); // MSG-16
        }
        if (pedido.Estado != "LISTO")
        {
            throw new InvalidOperationException("EL PEDIDO DEBE ESTAR LISTO ANTES DE REGISTRAR LA ENTREGA");
        }

        // Obtener la venta asociada para verificar saldo
        var venta = await _ventaRepository.ObtenerPorIdAsync(pedido.IdVenta);
        if (venta == null || (idSede.HasValue && venta.IdSede != idSede.Value))
        {
            throw new InvalidOperationException("PEDIDO NO ENCONTRADO");
        }

        // REGLA CRÍTICA DE NEGOCIO (RF-24 / RNF-01): Saldo cero obligatorio
        if (venta.Saldo > 0)
        {
            throw new InvalidOperationException("NO SE PUEDE ENTREGAR EL PEDIDO PORQUE TIENE UN SALDO PENDIENTE"); // MSG-15
        }

        var entrega = new Entrega
        {
            IdPedido = dto.IdPedido,
            FechaHora = DateTime.UtcNow,
            IdUsuario = dto.IdUsuario,
            IdSede = venta.IdSede,
            Observaciones = dto.Observaciones?.Trim()
        };

        var entregaGuardada = await _entregaRepository.InsertarAsync(entrega);

        // Actualizar estado del pedido a ENTREGADO
        pedido.Estado = "ENTREGADO";
        await _pedidoRepository.ActualizarAsync(pedido);

        return entregaGuardada;
    }

    public Task<List<PedidoParaEntregaResponseDto>> ListarPedidosParaEntregaAsync(short? idSede = null, string? estado = null)
        => _pedidoRepository.ListarParaEntregaAsync(idSede, estado);

    public async Task<Entrega?> ObtenerEntregaPorPedidoAsync(long idPedido)
    {
        return await _entregaRepository.ObtenerPorPedidoAsync(idPedido);
    }
}
