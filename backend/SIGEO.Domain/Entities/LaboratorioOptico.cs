namespace SIGEO.Domain.Entities;

public class LaboratorioOptico
{
    public int IdLaboratorio { get; set; }
    public string Nombre { get; set; } = string.Empty;
    public string? Ruc { get; set; }
    public string? Telefono { get; set; }
    public string? Direccion { get; set; }
    public bool Activo { get; set; } = true;
}
