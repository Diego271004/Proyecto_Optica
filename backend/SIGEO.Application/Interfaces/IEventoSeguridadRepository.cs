using SIGEO.Application.DTOs;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Interfaces;

/// <summary>Acceso a evento_seguridad: solo inserta y consulta (la bitácora no se modifica).</summary>
public interface IEventoSeguridadRepository
{
    Task InsertarAsync(EventoSeguridad evento);
    Task<List<EventoSeguridadDto>> ConsultarAsync(FiltroEventoSeguridadDto filtro, int limite);

    /// <summary>Eventos del tipo desde la fecha; si se indica la usuaria, solo los suyos.</summary>
    Task<int> ContarAsync(string tipo, Guid? idUsuario, DateTime desdeUtc);
}
