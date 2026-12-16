namespace SIGEO.Application.Strategies;

public class BilleteraDigitalStrategy : IMedioPagoStrategy
{
    public short IdMedioPago { get; }
    public string NombreMedioPago { get; }

    public BilleteraDigitalStrategy(short idMedioPago, string nombre)
    {
        IdMedioPago = idMedioPago;
        NombreMedioPago = nombre;
    }

    public ResultadoValidacionPago ValidarYCalcular(decimal monto, decimal? montoRecibido, string? referencia)
    {
        if (monto <= 0)
        {
            return new ResultadoValidacionPago
            {
                EsValido = false,
                MensajeError = "INGRESE UN MONTO VÁLIDO"
            };
        }

        return new ResultadoValidacionPago
        {
            EsValido = true,
            Monto = monto
        };
    }
}
