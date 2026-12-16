using SIGEO.Domain.Entities;

namespace SIGEO.Application.Observers;

public interface IStockObservable
{
    void RegistrarObserver(IAlertaObserver observer);
    Task NotificarObserversAsync(AlertaStock alerta);
}
