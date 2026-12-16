using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;
using SIGEO.Application.Observers;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Services;

public class AlertaService : IAlertaService
{
    private readonly IAlertaStockRepository _alertaStockRepository;
    private readonly IStockObservable _stockObservable;

    public AlertaService(
        IAlertaStockRepository alertaStockRepository,
        IStockObservable stockObservable)
    {
        _alertaStockRepository = alertaStockRepository;
        _stockObservable = stockObservable;
    }

    public async Task<List<AlertaStockResponseDto>> ListarAlertasAsync(short? idSede = null, string? estado = "ACTIVA")
    {
        var alertas = await _alertaStockRepository.ObtenerAlertasAsync(idSede, estado);

        return alertas.Select(a => new AlertaStockResponseDto
        {
            IdAlerta = a.IdAlerta,
            IdInventario = a.IdInventario,
            IdProducto = a.Inventario?.IdProducto ?? 0,
            CodigoProducto = a.Inventario?.Producto?.Codigo ?? string.Empty,
            NombreProducto = a.Inventario?.Producto?.Nombre ?? string.Empty,
            Categoria = a.Inventario?.Producto?.Categoria ?? "MONTURAS",
            IdSede = a.Inventario?.IdSede ?? 0,
            StockActual = a.StockActual,
            StockMinimo = a.StockMinimo,
            Estado = a.Estado,
            FechaGeneracion = a.FechaGeneracion,
            FechaAtencion = a.FechaAtencion,
            Observaciones = a.Observaciones
        }).ToList();
    }

    public async Task<int> ObtenerConteoAlertasActivasAsync(short? idSede = null)
    {
        return await _alertaStockRepository.ContarAlertasActivasAsync(idSede);
    }

    public async Task AtenderAlertaAsync(long idAlerta, string? observaciones = null)
    {
        var alerta = await _alertaStockRepository.ObtenerPorIdAsync(idAlerta);
        if (alerta == null)
        {
            throw new InvalidOperationException("ALERTA NO ENCONTRADA");
        }

        alerta.Estado = "ATENDIDA";
        alerta.FechaAtencion = DateTime.UtcNow;
        if (!string.IsNullOrWhiteSpace(observaciones))
        {
            alerta.Observaciones = observaciones.Trim();
        }

        await _alertaStockRepository.ActualizarAsync(alerta);
    }

    public async Task EvaluarYGenerarAlertaAsync(Inventario inventario)
    {
        // Regla: Si StockActual <= StockMinimo, se genera o actualiza una alerta ACTIVA
        if (inventario.StockActual <= inventario.StockMinimo)
        {
            var alertaExistente = await _alertaStockRepository.ObtenerActivaPorInventarioAsync(inventario.IdInventario);

            if (alertaExistente != null)
            {
                // Actualizar valores de la alerta activa
                alertaExistente.StockActual = inventario.StockActual;
                alertaExistente.StockMinimo = inventario.StockMinimo;
                alertaExistente.Inventario = inventario;
                await _alertaStockRepository.ActualizarAsync(alertaExistente);

                // Notificar a observadores (Observer Pattern)
                await _stockObservable.NotificarObserversAsync(alertaExistente);
            }
            else
            {
                // Crear nueva alerta activa
                var nuevaAlerta = new AlertaStock
                {
                    IdInventario = inventario.IdInventario,
                    StockActual = inventario.StockActual,
                    StockMinimo = inventario.StockMinimo,
                    Estado = "ACTIVA",
                    FechaGeneracion = DateTime.UtcNow,
                    Inventario = inventario
                };

                var guardada = await _alertaStockRepository.InsertarAsync(nuevaAlerta);
                guardada.Inventario = inventario;

                // Notificar a observadores (Observer Pattern)
                await _stockObservable.NotificarObserversAsync(guardada);
            }
        }
        else
        {
            // Si el stock subió por encima del mínimo, cerrar cualquier alerta activa
            var alertaExistente = await _alertaStockRepository.ObtenerActivaPorInventarioAsync(inventario.IdInventario);
            if (alertaExistente != null)
            {
                alertaExistente.Estado = "ATENDIDA";
                alertaExistente.FechaAtencion = DateTime.UtcNow;
                alertaExistente.Observaciones = "Stock reabastecido automáticamente por encima del mínimo.";
                await _alertaStockRepository.ActualizarAsync(alertaExistente);
            }
        }
    }
}
