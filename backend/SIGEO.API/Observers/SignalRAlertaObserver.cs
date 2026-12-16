using Microsoft.AspNetCore.SignalR;
using SIGEO.API.Hubs;
using SIGEO.Application.Observers;
using SIGEO.Domain.Entities;

namespace SIGEO.API.Observers;

public class SignalRAlertaObserver : IAlertaObserver
{
    private readonly IHubContext<AlertaHub> _hubContext;

    public SignalRAlertaObserver(IHubContext<AlertaHub> hubContext)
    {
        _hubContext = hubContext;
    }

    public async Task NotificarAlertaAsync(AlertaStock alerta)
    {
        var payload = new
        {
            alerta.IdAlerta,
            alerta.IdInventario,
            alerta.StockActual,
            alerta.StockMinimo,
            alerta.Estado,
            alerta.FechaGeneracion,
            IdSede = alerta.Inventario?.IdSede ?? 0,
            CodigoProducto = alerta.Inventario?.Producto?.Codigo ?? string.Empty,
            NombreProducto = alerta.Inventario?.Producto?.Nombre ?? "Producto",
            Categoria = alerta.Inventario?.Producto?.Categoria ?? "MONTURAS"
        };

        // RF-24: solo la Administradora General recibe el aviso en tiempo real
        await _hubContext.Clients.Group(AlertaHub.GrupoStock).SendAsync("RecibirAlertaStock", payload);
    }
}
