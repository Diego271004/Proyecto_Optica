namespace SIGEO.Domain.Entities;

public class Rol
{
    public short IdRol { get; set; }
    public string Nombre { get; set; } = string.Empty;
    public string? Descripcion { get; set; }
}
