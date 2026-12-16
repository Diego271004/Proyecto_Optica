namespace SIGEO.Application.DTOs;

/// <summary>
/// Filtros del historial de ventas (HU-04, RF-18). La base filtra y pagina: cada petición devuelve
/// una sola página aunque la sede tenga años de ventas (RNF-05, RNF-15).
/// </summary>
public class FiltroVentasDto
{
    public const int TamanoPorDefecto = 50;
    public const int TamanoMaximo = 100;

    public short? IdSede { get; set; }
    /// <summary>RF-18: con valor, solo las ventas que registró esa usuaria.</summary>
    public Guid? IdUsuario { get; set; }
    /// <summary>Nombre o DNI de la clienta, o número de venta.</summary>
    public string? Texto { get; set; }
    /// <summary>TODAS | CON_SALDO | PENDIENTE | PARCIAL | PAGADA | ANULADA</summary>
    public string? EstadoPago { get; set; }
    /// <summary>Usuario de la vendedora que registró la venta.</summary>
    public string? Vendedora { get; set; }
    public DateTime? Desde { get; set; }
    public DateTime? Hasta { get; set; }
    public int Pagina { get; set; } = 1;
    public int Tamano { get; set; } = TamanoPorDefecto;
}

/// <summary>Una fila del historial de ventas: solo lo que muestra la tabla.</summary>
public class VentaListadoDto
{
    public long IdVenta { get; set; }
    public long IdCliente { get; set; }
    public string NombreCliente { get; set; } = string.Empty;
    public string DniCliente { get; set; } = string.Empty;
    public string NumeroVenta { get; set; } = string.Empty;
    public DateTime FechaVenta { get; set; }
    public DateTime? FechaOperacion { get; set; }
    public decimal Total { get; set; }
    public decimal Saldo { get; set; }
    public string Estado { get; set; } = string.Empty;
    public bool TieneLunas { get; set; }
    public bool TienePedido { get; set; }
    public string Origen { get; set; } = string.Empty;
    public string? VendedoraNombre { get; set; }
    public string? VendedoraUsuario { get; set; }
}

public class PaginaVentasDto
{
    public List<VentaListadoDto> Ventas { get; set; } = new();
    public int Total { get; set; }
    public int Pagina { get; set; }
    public int Tamano { get; set; }
}
