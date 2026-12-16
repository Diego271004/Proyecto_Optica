namespace SIGEO.Application.Strategies;

public class MedioPagoStrategyFactory
{
    private readonly IEnumerable<IMedioPagoStrategy> _strategies;

    public MedioPagoStrategyFactory(IEnumerable<IMedioPagoStrategy> strategies)
    {
        _strategies = strategies;
    }

    public IMedioPagoStrategy ObtenerEstrategia(short idMedioPago)
    {
        var strategy = _strategies.FirstOrDefault(s => s.IdMedioPago == idMedioPago);
        if (strategy == null)
        {
            throw new ArgumentException("MEDIO DE PAGO NO VÁLIDO: seleccione efectivo, Yape, Plin, transferencia o tarjeta");
        }
        return strategy;
    }
}
