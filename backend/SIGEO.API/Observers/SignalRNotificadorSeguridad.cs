using Microsoft.AspNetCore.SignalR;
using SIGEO.API.Hubs;
using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;

namespace SIGEO.API.Observers;

/// <summary>Envía las alertas de seguridad solo a las Administradoras suscritas al grupo de seguridad.</summary>
public class SignalRNotificadorSeguridad : INotificadorSeguridad
{
    private readonly IHubContext<AlertaHub> _hubContext;

    public SignalRNotificadorSeguridad(IHubContext<AlertaHub> hubContext)
    {
        _hubContext = hubContext;
    }

    public Task NotificarAsync(AlertaSeguridadDto alerta) =>
        _hubContext.Clients.Group(AlertaHub.GrupoSeguridad).SendAsync("RecibirAlertaSeguridad", alerta);
}
