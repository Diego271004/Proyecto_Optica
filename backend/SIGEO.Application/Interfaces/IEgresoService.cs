using SIGEO.Application.DTOs;

namespace SIGEO.Application.Interfaces;

public interface IEgresoService
{
    Task<EgresoResponseDto> RegistrarAsync(CrearEgresoRequestDto dto, short idSede, Guid idUsuario);
    Task<List<EgresoResponseDto>> ListarAsync(short? idSede, DateTime? desde, DateTime? hasta, string? categoria);
}
