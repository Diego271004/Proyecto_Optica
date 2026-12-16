using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;
using SIGEO.Application.Validation;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Services;

public class EgresoService : IEgresoService
{
    private const string MensajeCategoria = "SELECCIONE UNA CATEGORÍA VÁLIDA";
    private static readonly HashSet<string> CategoriasPermitidas = new(StringComparer.OrdinalIgnoreCase)
    {
        "ALQUILER",
        "SERVICIOS",
        "REMUNERACIONES",
        "COMPRAS",
        "TRANSPORTE",
        "MANTENIMIENTO",
        "OTROS"
    };

    private readonly IEgresoRepository _repository;

    public EgresoService(IEgresoRepository repository)
    {
        _repository = repository;
    }

    public async Task<EgresoResponseDto> RegistrarAsync(CrearEgresoRequestDto dto, short idSede, Guid idUsuario)
    {
        string categoria = dto.Categoria.Trim().ToUpperInvariant();
        string descripcion = dto.Descripcion.Trim();
        Validador.ValidarCondicion(CategoriasPermitidas.Contains(categoria), MensajeCategoria);
        Validador.ValidarPresente(
            dto.Fecha != default && descripcion.Length > 0 && dto.Monto > 0,
            "COMPLETE LOS CAMPOS OBLIGATORIOS CON VALORES VÁLIDOS");
        Validador.ValidarCentimos(dto.Monto); // RN-05

        var egreso = new Egreso
        {
            IdSede = idSede,
            IdUsuario = idUsuario,
            Fecha = DateTime.SpecifyKind(dto.Fecha.Date, DateTimeKind.Utc),
            Categoria = categoria,
            Descripcion = descripcion,
            Comprobante = string.IsNullOrWhiteSpace(dto.Comprobante) ? null : dto.Comprobante.Trim(),
            Monto = decimal.Round(dto.Monto, 2)
        };

        return Mapear(await _repository.InsertarAsync(egreso));
    }

    public async Task<List<EgresoResponseDto>> ListarAsync(short? idSede, DateTime? desde, DateTime? hasta, string? categoria)
    {
        Validador.ValidarCondicion(
            !(desde.HasValue && hasta.HasValue && desde.Value.Date > hasta.Value.Date),
            "EL RANGO DE FECHAS NO ES VÁLIDO");

        string? categoriaNormalizada = string.IsNullOrWhiteSpace(categoria)
            ? null
            : categoria.Trim().ToUpperInvariant();
        Validador.ValidarCondicion(
            categoriaNormalizada == null || CategoriasPermitidas.Contains(categoriaNormalizada),
            MensajeCategoria);

        var egresos = await _repository.ListarAsync(idSede, desde?.Date, hasta?.Date, categoriaNormalizada);
        return egresos.Select(Mapear).ToList();
    }

    private static EgresoResponseDto Mapear(Egreso egreso) => new()
    {
        IdEgreso = egreso.IdEgreso,
        IdSede = egreso.IdSede,
        Fecha = egreso.Fecha,
        Categoria = egreso.Categoria,
        Descripcion = egreso.Descripcion,
        Comprobante = egreso.Comprobante,
        Monto = egreso.Monto
    };
}
