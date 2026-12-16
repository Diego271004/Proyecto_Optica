using SIGEO.Domain.Entities;

namespace SIGEO.Application.Observers;

public interface IAlertaObserver
{
    Task NotificarAlertaAsync(AlertaStock alerta);
}
