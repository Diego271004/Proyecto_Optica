using SIGEO.Domain.Entities;
using SIGEO.Application.DTOs;

namespace SIGEO.Application.Interfaces;

public interface IClienteRepository
{
    Task<Cliente> InsertarAsync(Cliente cliente);
    Task ActualizarAsync(Cliente cliente);
    Task<bool> ExisteDniAsync(string dni);
    Task<List<Cliente>> BuscarPorDniONombreAsync(string criterio);
    Task<List<ClienteListadoResponseDto>> BuscarListadoAsync(string criterio);
    Task<Cliente?> ObtenerPorIdAsync(long idCliente);
}
