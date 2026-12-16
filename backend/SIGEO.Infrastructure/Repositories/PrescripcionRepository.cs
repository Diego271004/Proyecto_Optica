using Microsoft.EntityFrameworkCore;
using SIGEO.Application.Interfaces;
using SIGEO.Domain.Entities;
using SIGEO.Infrastructure.Data;

namespace SIGEO.Infrastructure.Repositories;

public class PrescripcionRepository : IPrescripcionRepository
{
    private readonly SigeoDbContext _context;

    public PrescripcionRepository(SigeoDbContext context)
    {
        _context = context;
    }

    public async Task<Prescripcion> InsertarAsync(Prescripcion prescripcion)
    {
        await _context.Prescripciones.AddAsync(prescripcion);
        await _context.SaveChangesAsync();
        return prescripcion;
    }

    public async Task<List<Prescripcion>> ObtenerPorClienteAsync(long idCliente)
    {
        return await _context.Prescripciones
            .Where(p => p.IdCliente == idCliente)
            .OrderByDescending(p => p.FechaPrescripcion)
            .ToListAsync();
    }

    public async Task<Prescripcion?> ObtenerPorIdAsync(long idPrescripcion)
    {
        return await _context.Prescripciones
            .FirstOrDefaultAsync(p => p.IdPrescripcion == idPrescripcion);
    }
}
