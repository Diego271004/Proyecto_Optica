using SIGEO.Application.DTOs;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Interfaces;

public interface IPrescripcionService
{
    Task<Prescripcion> RegistrarAsync(PrescripcionRequestDto dto);
    Task<List<Prescripcion>> ObtenerPorClienteAsync(long idCliente);
}
