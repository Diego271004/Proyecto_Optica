using SIGEO.Application.DTOs;

namespace SIGEO.Application.Interfaces;

/// <summary>Bitácora de seguridad (RNF-21, HU-18): registra eventos y permite consultarlos con filtros.</summary>
public interface IBitacoraSeguridadService
{
    Task RegistrarAsync(NuevoEventoSeguridad evento);
    Task<List<EventoSeguridadDto>> ConsultarAsync(FiltroEventoSeguridadDto filtro);
}
