namespace SIGEO.Application.Strategies;

public class ResultadoValidacionPago
{
    public bool EsValido { get; set; }
    public string? MensajeError { get; set; }
    public decimal Monto { get; set; }
    public decimal? Vuelto { get; set; }
}
