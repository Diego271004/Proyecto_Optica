using SIGEO.Application.DTOs;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Interfaces;

public interface IEntregaService
{
    Task<Entrega> RegistrarEntregaAsync(RegistrarEntregaRequestDto dto, short? idSede = null);
    Task<List<PedidoParaEntregaResponseDto>> ListarPedidosParaEntregaAsync(short? idSede = null, string? estado = null);
    Task<Entrega?> ObtenerEntregaPorPedidoAsync(long idPedido);
}
