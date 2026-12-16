using Microsoft.EntityFrameworkCore;
using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;
using SIGEO.Infrastructure.Data;

namespace SIGEO.Infrastructure.Repositories;

/// <summary>Tabla registro_respaldo (SDD 5.6.5): solo lectura desde la API; la escriben los flujos de GitHub Actions.</summary>
public class RegistroRespaldoRepository : IRegistroRespaldoRepository
{
    private const string Columnas = """
        id_registro AS "IdRegistro", fecha AS "Fecha", tipo AS "Tipo", resultado AS "Resultado",
        tamano_bytes AS "TamanoBytes", archivo AS "Archivo", detalle AS "Detalle"
        """;

    private readonly SigeoDbContext _context;

    public RegistroRespaldoRepository(SigeoDbContext context)
    {
        _context = context;
    }

    public Task<List<RegistroRespaldoDto>> ListarUltimosAsync(int cantidad) =>
        _context.Database.SqlQueryRaw<RegistroRespaldoDto>(
            $"SELECT {Columnas} FROM registro_respaldo ORDER BY fecha DESC, id_registro DESC LIMIT {{0}}", cantidad)
            .ToListAsync();

    public async Task<RegistroRespaldoDto?> ObtenerUltimoAsync(string? tipo, string resultado)
    {
        var filas = await _context.Database.SqlQueryRaw<RegistroRespaldoDto>(
            $"SELECT {Columnas} FROM registro_respaldo WHERE resultado = {{0}} AND ({{1}}::text IS NULL OR tipo = {{1}}) " +
            "ORDER BY fecha DESC, id_registro DESC LIMIT 1", resultado, (object?)tipo ?? DBNull.Value)
            .ToListAsync();
        return filas.FirstOrDefault();
    }
}
