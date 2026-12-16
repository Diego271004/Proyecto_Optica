using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;
using SIGEO.Application.Validation;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Services;

public class PrescripcionService : IPrescripcionService
{
    private readonly IPrescripcionRepository _repository;

    public PrescripcionService(IPrescripcionRepository repository)
    {
        _repository = repository;
    }

    public async Task<Prescripcion> RegistrarAsync(PrescripcionRequestDto dto)
    {
        return await _repository.InsertarAsync(CrearValidada(dto));
    }

    /// <summary>Valida las medidas (RD-04) y arma la receta; la usa también la venta con lunas.</summary>
    internal static Prescripcion CrearValidada(PrescripcionRequestDto dto)
    {
        ValidarRangos(dto);

        return new Prescripcion
        {
            IdCliente = dto.IdCliente,
            FechaPrescripcion = dto.FechaPrescripcion == default ? DateTime.UtcNow : dto.FechaPrescripcion,
            OdEsfera = dto.OdEsfera,
            OdCilindro = dto.OdCilindro,
            OdEje = dto.OdEje,
            OiEsfera = dto.OiEsfera,
            OiCilindro = dto.OiCilindro,
            OiEje = dto.OiEje,
            Adicion = dto.Adicion,
            DistanciaPupilar = dto.DistanciaPupilar,
            Observaciones = dto.Observaciones?.Trim()
        };
    }

    public async Task<List<Prescripcion>> ObtenerPorClienteAsync(long idCliente)
    {
        return await _repository.ObtenerPorClienteAsync(idCliente);
    }

    /// <summary>Rangos clínicos de la receta (HU-03): cada medida opcional debe estar dentro de su rango.</summary>
    private static void ValidarRangos(PrescripcionRequestDto dto)
    {
        // RD-04: la esfera de ambos ojos es obligatoria
        Validador.ValidarPresente(dto.OdEsfera.HasValue && dto.OiEsfera.HasValue,
            "INGRESE LA ESFERA DE AMBOS OJOS (OD Y OI)");
        ValidarMedida(dto.OdEsfera, -20.00m, 20.00m, 0.25m);      // Esfera: ±20.00 en pasos de 0.25
        ValidarMedida(dto.OiEsfera, -20.00m, 20.00m, 0.25m);
        ValidarMedida(dto.OdCilindro, -6.00m, 6.00m, 0.25m);      // Cilindro: ±6.00 en pasos de 0.25
        ValidarMedida(dto.OiCilindro, -6.00m, 6.00m, 0.25m);
        ValidarEje(dto.OdCilindro, dto.OdEje);
        ValidarEje(dto.OiCilindro, dto.OiEje);
        ValidarMedida(dto.Adicion, 0.75m, 3.50m, 0.25m);          // Adición: +0.75 a +3.50 en pasos de 0.25
        ValidarMedida(dto.DistanciaPupilar, 50m, 80m, 0.5m);      // Distancia pupilar: 50 a 80 mm en pasos de 0.5
    }

    /// <summary>Una medida que no se informa (nula) no se valida; si se informa, va en su rango y en su paso (RD-04).</summary>
    private static void ValidarMedida(decimal? valor, decimal minimo, decimal maximo, decimal paso)
    {
        if (valor.HasValue)
        {
            Validador.ValidarRango(valor.Value, minimo, maximo);
            Validador.ValidarCondicion(valor.Value % paso == 0, $"LAS MEDIDAS VAN EN PASOS DE {paso:0.00#}");
        }
    }

    /// <summary>El eje va de 0 a 180 y es obligatorio cuando el cilindro es distinto de cero.</summary>
    private static void ValidarEje(decimal? cilindro, short? eje)
    {
        bool cilindroInformado = cilindro.HasValue && cilindro.Value != 0;
        if (cilindroInformado)
        {
            Validador.ValidarCondicion(eje.HasValue);
        }

        if (eje.HasValue)
        {
            Validador.ValidarRango(eje.Value, 0, 180);
        }
    }
}
