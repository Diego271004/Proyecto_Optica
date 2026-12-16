using Microsoft.EntityFrameworkCore;
using SIGEO.Application.Interfaces;
using SIGEO.Domain.Entities;
using SIGEO.Infrastructure.Data;

namespace SIGEO.Infrastructure.Repositories;

public class LaboratorioRepository : ILaboratorioRepository
{
    private readonly SigeoDbContext _context;

    public LaboratorioRepository(SigeoDbContext context)
    {
        _context = context;
    }

    public async Task<List<LaboratorioOptico>> ObtenerTodosAsync()
    {
        return await _context.LaboratoriosOpticos
            .Where(l => l.Activo)
            .OrderBy(l => l.Nombre)
            .ToListAsync();
    }

    public async Task<LaboratorioOptico?> ObtenerPorIdAsync(int idLaboratorio)
    {
        return await _context.LaboratoriosOpticos.FirstOrDefaultAsync(l => l.IdLaboratorio == idLaboratorio);
    }

    public async Task<LaboratorioOptico?> ObtenerActivoPorNombreAsync(string nombre)
    {
        string buscado = nombre.Trim().ToLower();
        return await _context.LaboratoriosOpticos
            .FirstOrDefaultAsync(l => l.Activo && l.Nombre.ToLower() == buscado);
    }

    public async Task<LaboratorioOptico> InsertarAsync(LaboratorioOptico laboratorio)
    {
        _context.LaboratoriosOpticos.Add(laboratorio);
        await _context.SaveChangesAsync();
        return laboratorio;
    }

    public async Task ActualizarAsync(LaboratorioOptico laboratorio)
    {
        _context.LaboratoriosOpticos.Update(laboratorio);
        await _context.SaveChangesAsync();
    }
}
