namespace SIGEO.Application.Strategies;

public class EfectivoStrategy : IMedioPagoStrategy
{
    public short IdMedioPago => 1;
    public string NombreMedioPago => "Efectivo";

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

        decimal? vuelto = null;
        if (montoRecibido.HasValue)
        {
            if (montoRecibido.Value < monto)
            {
                return new ResultadoValidacionPago
                {
                    EsValido = false,
                    MensajeError = "EL MONTO RECIBIDO ES MENOR AL MONTO A PAGAR"
                };
            }
            vuelto = montoRecibido.Value - monto;
        }

        return new ResultadoValidacionPago
        {
            EsValido = true,
            Monto = monto,
            Vuelto = vuelto
        };
    }
}
