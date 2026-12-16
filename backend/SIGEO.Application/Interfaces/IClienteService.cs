using SIGEO.Application.DTOs;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Interfaces;

public interface IClienteService
{
    Task<Cliente> RegistrarAsync(ClienteRequestDto dto);
    Task<Cliente> ActualizarAsync(long idCliente, ClienteRequestDto dto);
    Task<List<ClienteListadoResponseDto>> BuscarAsync(string criterio);
    Task<Cliente?> ObtenerPorIdAsync(long idCliente);
    Task<HistorialComercialResponseDto> ObtenerHistorialAsync(long idCliente);
}
