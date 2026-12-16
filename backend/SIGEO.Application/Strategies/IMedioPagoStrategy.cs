namespace SIGEO.Application.Strategies;

public interface IMedioPagoStrategy
{
    short IdMedioPago { get; }
    string NombreMedioPago { get; }
    ResultadoValidacionPago ValidarYCalcular(decimal monto, decimal? montoRecibido, string? referencia);
}
