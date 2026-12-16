namespace SIGEO.Domain.Entities;

public class Sede
{
    public short IdSede { get; set; }
    public string Nombre { get; set; } = string.Empty;
    public string? Direccion { get; set; }
    public string? Telefono { get; set; }
    public bool EsPrincipal { get; set; }
    public string Estado { get; set; } = "ACTIVA";
}
