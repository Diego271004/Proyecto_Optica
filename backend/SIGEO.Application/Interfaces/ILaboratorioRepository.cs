using SIGEO.Domain.Entities;

namespace SIGEO.Application.Interfaces;

public interface ILaboratorioRepository
{
    Task<List<LaboratorioOptico>> ObtenerTodosAsync();
    Task<LaboratorioOptico?> ObtenerPorIdAsync(int idLaboratorio);
    Task<LaboratorioOptico?> ObtenerActivoPorNombreAsync(string nombre);
    Task<LaboratorioOptico> InsertarAsync(LaboratorioOptico laboratorio);
    Task ActualizarAsync(LaboratorioOptico laboratorio);
}
