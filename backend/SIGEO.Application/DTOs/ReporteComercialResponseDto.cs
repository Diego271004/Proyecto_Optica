namespace SIGEO.Application.DTOs;

public class ReporteComercialResponseDto
{
    public string Tipo { get; set; } = string.Empty;
    public DateTime Desde { get; set; }
    public DateTime Hasta { get; set; }
    public List<SedeReporteDto> Sedes { get; set; } = new();
    public int CantidadVentas { get; set; }
    public decimal TotalVentas { get; set; }
    public decimal TotalCobrado { get; set; }
    public decimal SaldoPendiente { get; set; }
    public List<VentaPorSedeReporteDto> VentasPorSede { get; set; } = new();
    public List<RecaudacionPorMedioReporteDto> RecaudacionPorMedio { get; set; } = new();
    public List<PedidoPorEstadoReporteDto> PedidosPorEstado { get; set; } = new();
    public int TotalPedidos { get; set; }
    public List<SaldoPendienteReporteDto> SaldosPendientes { get; set; } = new();
    public int CantidadSaldosPendientes { get; set; }

    // Resumen de ventas: evolución en el período y detalle de cada venta
    public bool AgrupadoPorMes { get; set; }
    public List<VentaDiaDto> VentasPorDia { get; set; } = new();
    public List<VentaReporteDto> Ventas { get; set; } = new();

    // Ventas por vendedora
    public List<VentaVendedoraDto> VentasPorVendedora { get; set; } = new();

    // Productos más vendidos
    public List<ProductoVendidoReporteDto> ProductosVendidos { get; set; } = new();

    // Ingresos vs. egresos
    public decimal TotalEgresos { get; set; }
    public decimal Ganancia { get; set; }
    public List<EgresoCategoriaReporteDto> EgresosPorCategoria { get; set; } = new();
}

public class VentaReporteDto
{
    public string NumeroVenta { get; set; } = string.Empty;
    public DateTime FechaVenta { get; set; }
    public string Cliente { get; set; } = string.Empty;
    public string Vendedora { get; set; } = string.Empty;
    public decimal Total { get; set; }
    public decimal Saldo { get; set; }
}

public class ProductoVendidoReporteDto
{
    public string Descripcion { get; set; } = string.Empty;
    /// <summary>«Producto» (catálogo) o «Lunas».</summary>
    public string Tipo { get; set; } = string.Empty;
    public int Cantidad { get; set; }
    public decimal Monto { get; set; }
}

public class EgresoCategoriaReporteDto
{
    public string Categoria { get; set; } = string.Empty;
    public int Cantidad { get; set; }
    public decimal Monto { get; set; }
}

public class SedeReporteDto
{
    public short IdSede { get; set; }
    public string Nombre { get; set; } = string.Empty;
}

public class VentaPorSedeReporteDto
{
    public short IdSede { get; set; }
    public string Sede { get; set; } = string.Empty;
    public int Cantidad { get; set; }
    public decimal TotalVentas { get; set; }
    public decimal Cobrado { get; set; }
    public decimal Saldo { get; set; }
    public decimal Participacion { get; set; }
}

public class RecaudacionPorMedioReporteDto
{
    public short IdMedioPago { get; set; }
    public string Medio { get; set; } = string.Empty;
    public decimal Monto { get; set; }
    public int CantidadPagos { get; set; }
}

public class PedidoPorEstadoReporteDto
{
    public short IdSede { get; set; }
    public string Sede { get; set; } = string.Empty;
    public string Estado { get; set; } = string.Empty;
    public int Cantidad { get; set; }
}

public class SaldoPendienteReporteDto
{
    public string NumeroVenta { get; set; } = string.Empty;
    public string Cliente { get; set; } = string.Empty;
    public string Dni { get; set; } = string.Empty;
    public string Sede { get; set; } = string.Empty;
    public DateTime FechaVenta { get; set; }
    public decimal Total { get; set; }
    public decimal Saldo { get; set; }
}
