namespace SIGEO.Application.Strategies;

public class TransferenciaStrategy : IMedioPagoStrategy
{
    public short IdMedioPago => 4;
    public string NombreMedioPago => "Transferencia";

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
