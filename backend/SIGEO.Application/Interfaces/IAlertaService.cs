using SIGEO.Application.DTOs;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Interfaces;

public interface IAlertaService
{
    Task<List<AlertaStockResponseDto>> ListarAlertasAsync(short? idSede = null, string? estado = "ACTIVA");
    Task<int> ObtenerConteoAlertasActivasAsync(short? idSede = null);
    Task AtenderAlertaAsync(long idAlerta, string? observaciones = null);
    Task EvaluarYGenerarAlertaAsync(Inventario inventario);
}
