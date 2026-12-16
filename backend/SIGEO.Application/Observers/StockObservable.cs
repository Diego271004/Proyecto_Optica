using SIGEO.Domain.Entities;

namespace SIGEO.Application.Observers;

public class StockObservable : IStockObservable
{
    private readonly List<IAlertaObserver> _observers = new();

    public void RegistrarObserver(IAlertaObserver observer)
    {
        if (!_observers.Contains(observer))
        {
            _observers.Add(observer);
        }
    }

    public async Task NotificarObserversAsync(AlertaStock alerta)
    {
        foreach (var observer in _observers)
        {
            try
            {
                await observer.NotificarAlertaAsync(alerta);
            }
            catch
            {
                // Evitamos que una falla en un observador detenga el flujo principal
            }
        }
    }
}
