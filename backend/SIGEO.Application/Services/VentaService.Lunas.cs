using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;
using SIGEO.Application.Validation;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Services;

/// <summary>Validación de las líneas de lunas de una venta: tipo de luna y receta (RN-12, RD-04).</summary>
public partial class VentaService
{
    /// <summary>
    /// Tipo de luna y receta de una línea de lunas. Ambos son opcionales (ventas anteriores no los
    /// tienen), pero si llegan deben ser válidos: el tipo, de la lista; la receta, del mismo cliente.
    /// </summary>
    private async Task ValidarDatosLunasAsync(CrearDetalleVentaRequestDto item, long idCliente)
    {
        if (!string.IsNullOrWhiteSpace(item.TipoLuna))
        {
            item.TipoLuna = Validador.ValidarOpcion(item.TipoLuna, TiposLuna);
        }
        else
        {
            item.TipoLuna = null;
        }

        bool exigeAdicion = item.TipoLuna != null && TiposLunaConAdicion.Contains(item.TipoLuna);
        Validador.ValidarCondicion(!(item.IdPrescripcion.HasValue && item.Medidas != null),
            "INDIQUE UNA RECETA EXISTENTE O LAS MEDIDAS NUEVAS, NO AMBAS");
        if (item.IdPrescripcion.HasValue)
        {
            var receta = await _prescripcionRepository.ObtenerPorIdAsync(item.IdPrescripcion.Value);
            if (receta == null || receta.IdCliente != idCliente)
            {
                throw new InvalidOperationException("LA RECETA NO PERTENECE AL CLIENTE DE LA VENTA");
            }
            exigeAdicion &= !receta.Adicion.HasValue;
        }
        else if (item.Medidas != null)
        {
            item.Medidas.IdCliente = idCliente;
            exigeAdicion &= !item.Medidas.Adicion.HasValue;
        }

        // RN-12: bifocales, multifocales y ocupacionales siempre llevan adición (ADD) en la receta
        if (exigeAdicion)
        {
            throw new ArgumentException($"LAS LUNAS {item.TipoLuna} NECESITAN UNA RECETA CON ADICIÓN (ADD)");
        }
    }
}
