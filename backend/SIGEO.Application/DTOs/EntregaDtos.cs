using System.ComponentModel.DataAnnotations;

namespace SIGEO.Application.DTOs;

public class RegistrarEntregaRequestDto
{
    [Required(ErrorMessage = "COMPLETE LOS CAMPOS OBLIGATORIOS: Seleccione un pedido")]
    public long IdPedido { get; set; }

    public Guid? IdUsuario { get; set; }

    public short IdSede { get; set; } = 1;

    public string? Observaciones { get; set; }
}

public class EntregaResponseDto
{
    public long IdEntrega { get; set; }
    public long IdPedido { get; set; }
    public string NumeroPedido { get; set; } = string.Empty;
    public string NumeroVenta { get; set; } = string.Empty;
    public string ClienteNombre { get; set; } = string.Empty;
    public decimal TotalVenta { get; set; }
    public decimal SaldoVenta { get; set; }
    public DateTime FechaHora { get; set; }
    public short IdSede { get; set; }
    public string? Observaciones { get; set; }
}

public class PedidoParaEntregaResponseDto
{
    public long IdPedido { get; set; }
    public string NumeroPedido { get; set; } = string.Empty;
    public long IdVenta { get; set; }
    public string NumeroVenta { get; set; } = string.Empty;
    public long IdCliente { get; set; }
    public string ClienteNombre { get; set; } = string.Empty;
    public string ClienteDni { get; set; } = string.Empty;
    public string LaboratorioNombre { get; set; } = string.Empty;
    /// <summary>Lo que se envió al laboratorio: la descripción de las lunas de la venta.</summary>
    public string Descripcion { get; set; } = string.Empty;
    public DateTime FechaPedido { get; set; }
    public DateTime FechaEstimada { get; set; }
    public decimal Total { get; set; }
    public decimal Saldo { get; set; }
    public string Estado { get; set; } = string.Empty; // PENDIENTE | EN_LABORATORIO | LISTO | ENTREGADO
    public bool PermiteEntrega => Saldo <= 0 && Estado != "ENTREGADO";
    public bool YaEntregado => Estado == "ENTREGADO";
    public DateTime? FechaEntrega { get; set; }
    public string? Observaciones { get; set; }
}
