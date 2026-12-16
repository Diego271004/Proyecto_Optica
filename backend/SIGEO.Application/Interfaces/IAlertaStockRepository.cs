using SIGEO.Domain.Entities;

namespace SIGEO.Application.Interfaces;

public interface IAlertaStockRepository
{
    Task<List<AlertaStock>> ObtenerAlertasAsync(short? idSede = null, string? estado = "ACTIVA");
    Task<AlertaStock?> ObtenerPorIdAsync(long idAlerta);
    Task<AlertaStock?> ObtenerActivaPorInventarioAsync(long idInventario);
    Task<AlertaStock> InsertarAsync(AlertaStock alerta);
    Task ActualizarAsync(AlertaStock alerta);
    Task<int> ContarAlertasActivasAsync(short? idSede = null);
}
