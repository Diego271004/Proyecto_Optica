namespace SIGEO.Application.DTOs;

public class HistorialComercialResponseDto
{
    public ClienteResponseDto? Cliente { get; set; }
    public List<VentaResponseDto> Ventas { get; set; } = new();
    public List<PedidoResponseDto> Pedidos { get; set; } = new();
    public List<PrescripcionResponseDto> Prescripciones { get; set; } = new();
}
