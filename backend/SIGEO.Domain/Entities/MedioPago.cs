namespace SIGEO.Domain.Entities;

public class MedioPago
{
    public short IdMedioPago { get; set; }
    public string Nombre { get; set; } = string.Empty; // "Efectivo", "Yape", "Plin", "Transferencia", "Tarjeta POS"
    public bool Activo { get; set; } = true;
}
