namespace SIGEO.Domain.Entities;

public class Cliente
{
    public long IdCliente { get; set; }
    public string Dni { get; set; } = string.Empty;
    /// <summary>Nombre y apellido en un solo dato, tal como se registra en la tienda.</summary>
    public string NombreCompleto { get; set; } = string.Empty;
    public string? Telefono { get; set; }
    public DateTime FechaRegistro { get; set; }
    public short? IdSedeRegistro { get; set; }
}
