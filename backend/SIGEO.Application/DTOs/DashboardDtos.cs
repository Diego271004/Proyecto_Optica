namespace SIGEO.Application.DTOs;

public class PedidoPanelDto
{
    public long IdPedido { get; set; }
    public string NumeroPedido { get; set; } = string.Empty;
    public string Sede { get; set; } = string.Empty;
    public string Cliente { get; set; } = string.Empty;
    public string Laboratorio { get; set; } = string.Empty;
    public DateTime FechaEstimada { get; set; }
    public decimal Saldo { get; set; }
    public string Estado { get; set; } = string.Empty;
}

public class CobroMedioDto
{
    public string Medio { get; set; } = string.Empty;
    public decimal Monto { get; set; }
}

/// <summary>Ventas de un día (o de un mes en períodos largos), para los gráficos.</summary>
public class VentaDiaDto
{
    /// <summary>«yyyy-MM-dd» (o «yyyy-MM» cuando se agrupa por mes).</summary>
    public string Fecha { get; set; } = string.Empty;
    public int Cantidad { get; set; }
    public decimal Monto { get; set; }
}

/// <summary>Ventas de una vendedora: cantidad, monto vendido y cobrado.</summary>
public class VentaVendedoraDto
{
    public string Vendedora { get; set; } = string.Empty;
    public int Cantidad { get; set; }
    public decimal Monto { get; set; }
    public decimal Cobrado { get; set; }
    public decimal TicketPromedio { get; set; }
}

public class StockBajoDto
{
    public string Producto { get; set; } = string.Empty;
    public int StockActual { get; set; }
    public int StockMinimo { get; set; }
}

/// <summary>Panel de inicio de la tienda.</summary>
public class DashboardSedeResponseDto
{
    public short IdSede { get; set; }
    public string NombreSede { get; set; } = string.Empty;
    public DateTime FechaConsultaUtc { get; set; }
    public int VentasHoyCantidad { get; set; }
    public decimal VentasHoyMonto { get; set; }
    public decimal CobradoHoy { get; set; }
    public List<CobroMedioDto> CobradoPorMedio { get; set; } = new();
    public decimal SaldosPendientes { get; set; }
    public int SaldosPendientesVentas { get; set; }
    public int PedidosListos { get; set; }
    public int PedidosListosConSaldo { get; set; }
    public int VentasPendientesPedido { get; set; }
    public List<VentaPendientePedidoResponseDto> VentasPendientesPedidoLista { get; set; } = new();
    public List<PedidoPanelDto> PedidosListosLista { get; set; } = new();
    public int ProductosStockBajo { get; set; }
    public List<StockBajoDto> StockBajoLista { get; set; } = new();
    /// <summary>Ventas de los últimos 7 días (hoy incluido), para el gráfico del Inicio.</summary>
    public List<VentaDiaDto> VentasUltimosDias { get; set; } = new();
    /// <summary>Ventas de hoy por vendedora (lo ve la administradora).</summary>
    public List<VentaVendedoraDto> VentasHoyPorVendedora { get; set; } = new();
}
