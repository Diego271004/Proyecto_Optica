namespace SIGEO.Application.Strategies;

public class TarjetaPosStrategy : IMedioPagoStrategy
{
    public short IdMedioPago => 5;
    public string NombreMedioPago => "Tarjeta POS";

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
