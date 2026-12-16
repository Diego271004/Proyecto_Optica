using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;
using SIGEO.Application.Validation;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Services;

/// <summary>
/// Reglas de la administración de usuarios (HU-14): validación de datos, protección de la
/// última administradora activa y revocación de sesiones al cambiar un usuario.
/// </summary>
public class UsuarioService : IUsuarioService
{
    private const string RolAdministradora = "ADMINISTRADORA_GENERAL";
    private const short SedePrincipal = 1;
    private const string MensajeUsuarioNoEncontrado = "No se encontró el usuario.";
    private const string MensajeUltimaAdministradora = "Debe permanecer al menos una administradora general activa.";
    private const int ClaveMinima = 8;

    private readonly IUsuarioRepository _repository;
    private readonly IPasswordService _passwordService;
    private readonly ISesionStore _sesionStore;
    private readonly IBitacoraSeguridadService _bitacora;

    public UsuarioService(
        IUsuarioRepository repository, IPasswordService passwordService,
        ISesionStore sesionStore, IBitacoraSeguridadService bitacora)
    {
        _repository = repository;
        _passwordService = passwordService;
        _sesionStore = sesionStore;
        _bitacora = bitacora;
    }

    public async Task<AdministracionUsuariosResponseDto> ListarAsync()
    {
        return new AdministracionUsuariosResponseDto
        {
            Usuarios = await _repository.ListarParaAdministracionAsync(),
            Roles = await _repository.ListarRolesAsync(),
            Sedes = await _repository.ListarSedesActivasAsync()
        };
    }

    public async Task CrearAsync(GuardarUsuarioRequestDto dto)
    {
        await ValidarDatosAsync(dto, null, requiereClave: true);

        var usuario = new Usuario
        {
            IdUsuario = Guid.NewGuid(),
            IdRol = dto.IdRol,
            IdSede = dto.IdSede,
            NombreUsuario = dto.Usuario.Trim(),
            Nombres = dto.Nombres.Trim(),
            Apellidos = dto.Apellidos.Trim(),
            Correo = dto.Correo.Trim(),
            ClaveHash = _passwordService.HashPassword(dto.Clave!),
            Estado = "ACTIVO",
            FechaRegistro = DateTime.UtcNow
        };

        await _repository.InsertarAsync(usuario);
        await RegistrarCambioAsync(TipoEventoSeguridad.CuentaCreada, usuario,
            $"rol {await NombreRolAsync(usuario.IdRol)}");
    }

    public async Task ActualizarAsync(Guid idUsuario, GuardarUsuarioRequestDto dto, Guid idUsuarioSesion)
    {
        var usuario = await ObtenerUsuarioAsync(idUsuario);
        await ValidarDatosAsync(dto, idUsuario, requiereClave: false);

        bool cambiaRolOSede = dto.IdRol != usuario.IdRol || dto.IdSede != usuario.IdSede;
        Validador.ValidarCondicion(
            !(idUsuario == idUsuarioSesion && cambiaRolOSede),
            "No puedes cambiar tu propio rol o sede mientras tienes la sesión iniciada.");

        bool dejaDeSerAdministradora = EsAdministradoraActiva(usuario) && dto.IdRol != usuario.IdRol;
        await ExigirOtraAdministradoraSiHaceFaltaAsync(dejaDeSerAdministradora);

        short rolAnterior = usuario.IdRol;
        bool cambiaClave = !string.IsNullOrWhiteSpace(dto.Clave);
        AplicarDatos(usuario, dto);
        await _repository.ActualizarAsync(usuario);

        await RegistrarCambioAsync(TipoEventoSeguridad.CuentaEditada, usuario);
        if (rolAnterior != usuario.IdRol)
        {
            await RegistrarCambioAsync(TipoEventoSeguridad.RolCambiado, usuario,
                $"{await NombreRolAsync(rolAnterior)} → {await NombreRolAsync(usuario.IdRol)}");
        }
        if (cambiaClave)
        {
            await RegistrarCambioAsync(TipoEventoSeguridad.ClaveRestablecida, usuario);
        }

        if (idUsuario != idUsuarioSesion)
        {
            await _sesionStore.RevocarUsuarioAsync(idUsuario);
        }
    }

    public async Task ActualizarEstadoAsync(Guid idUsuario, string estado, Guid idUsuarioSesion)
    {
        var usuario = await ObtenerUsuarioAsync(idUsuario);

        string estadoNuevo = (estado ?? string.Empty).Trim().ToUpperInvariant();
        Validador.ValidarCondicion(estadoNuevo is "ACTIVO" or "INACTIVO", "El estado debe ser ACTIVO o INACTIVO.");

        bool desactiva = estadoNuevo == "INACTIVO";
        Validador.ValidarCondicion(
            !(idUsuario == idUsuarioSesion && desactiva), "No puedes desactivar tu propio usuario.");
        await ExigirOtraAdministradoraSiHaceFaltaAsync(EsAdministradoraActiva(usuario) && desactiva);

        usuario.Estado = estadoNuevo;
        if (desactiva)
        {
            usuario.IntentosFallidos = 0;
            usuario.BloqueadoHasta = null;
        }

        await _repository.ActualizarAsync(usuario);
        if (desactiva)
        {
            await _sesionStore.RevocarUsuarioAsync(idUsuario);
        }

        await RegistrarCambioAsync(
            desactiva ? TipoEventoSeguridad.CuentaDesactivada : TipoEventoSeguridad.CuentaActivada, usuario);
    }

    /// <summary>
    /// Cambio de cuenta en la bitácora (RNF-21). La autora es la Administradora de la sesión;
    /// el detalle nombra la cuenta afectada.
    /// </summary>
    private Task RegistrarCambioAsync(string tipo, Usuario afectada, string? extra = null)
    {
        string detalle = extra == null ? $"Cuenta {afectada.NombreUsuario}" : $"Cuenta {afectada.NombreUsuario}: {extra}";
        return _bitacora.RegistrarAsync(new NuevoEventoSeguridad(tipo, ResultadoEventoSeguridad.Exito, detalle));
    }

    private async Task<string> NombreRolAsync(short idRol)
    {
        var roles = await _repository.ListarRolesAsync();
        return roles.FirstOrDefault(r => r.IdRol == idRol)?.Nombre ?? idRol.ToString();
    }

    private async Task<Usuario> ObtenerUsuarioAsync(Guid idUsuario)
    {
        return await _repository.ObtenerPorIdAsync(idUsuario)
            ?? throw new KeyNotFoundException(MensajeUsuarioNoEncontrado);
    }

    private static bool EsAdministradoraActiva(Usuario usuario)
    {
        return usuario.Rol?.Nombre == RolAdministradora && usuario.Estado == "ACTIVO";
    }

    /// <summary>Si el cambio quita a una administradora activa, debe quedar al menos otra.</summary>
    private async Task ExigirOtraAdministradoraSiHaceFaltaAsync(bool quitaAdministradora)
    {
        if (quitaAdministradora && await _repository.ContarAdministradorasActivasAsync() <= 1)
        {
            throw new ArgumentException(MensajeUltimaAdministradora);
        }
    }

    private void AplicarDatos(Usuario usuario, GuardarUsuarioRequestDto dto)
    {
        usuario.NombreUsuario = dto.Usuario.Trim();
        usuario.Nombres = dto.Nombres.Trim();
        usuario.Apellidos = dto.Apellidos.Trim();
        usuario.Correo = dto.Correo.Trim();
        usuario.IdRol = dto.IdRol;
        usuario.IdSede = dto.IdSede;

        if (!string.IsNullOrWhiteSpace(dto.Clave))
        {
            usuario.ClaveHash = _passwordService.HashPassword(dto.Clave);
            usuario.IntentosFallidos = 0;
            usuario.BloqueadoHasta = null;
        }
    }

    /// <summary>Datos del formulario de usuario: formato, unicidad, rol, sede y contraseña.</summary>
    private async Task ValidarDatosAsync(GuardarUsuarioRequestDto dto, Guid? excluirId, bool requiereClave)
    {
        ValidarFormato(dto);

        Validador.ValidarCondicion(
            !await _repository.ExisteNombreUsuarioAsync(dto.Usuario.Trim(), excluirId),
            "Ese nombre de usuario ya está registrado.");
        await ValidarRolYSedeAsync(dto);
        ValidarClave(dto.Clave, requiereClave);
    }

    private static void ValidarFormato(GuardarUsuarioRequestDto dto)
    {
        ValidarLargo(dto.Usuario, 50, "El nombre de usuario es obligatorio y no debe superar 50 caracteres.");
        ValidarLargo(dto.Nombres, 60, "Los nombres son obligatorios y no deben superar 60 caracteres.");
        ValidarLargo(dto.Apellidos, 60, "Los apellidos son obligatorios y no deben superar 60 caracteres.");
        bool correoValido = !string.IsNullOrWhiteSpace(dto.Correo) && dto.Correo.Trim().Length <= 120 && dto.Correo.Contains('@');
        Validador.ValidarCondicion(correoValido, "Ingresa un correo válido de hasta 120 caracteres.");
    }

    private static void ValidarLargo(string? valor, int maximo, string mensaje)
    {
        Validador.ValidarCondicion(!string.IsNullOrWhiteSpace(valor) && valor.Trim().Length <= maximo, mensaje);
    }

    private async Task ValidarRolYSedeAsync(GuardarUsuarioRequestDto dto)
    {
        Validador.ValidarCondicion(await _repository.RolExisteAsync(dto.IdRol), "Selecciona un rol válido.");

        // Sede única: todas las cuentas (administradora y vendedoras) trabajan en la Sede Principal
        dto.IdSede ??= SedePrincipal;
        bool sedeValida = await _repository.SedeActivaExisteAsync(dto.IdSede.Value);
        Validador.ValidarCondicion(sedeValida, "Selecciona una sede activa para el usuario.");
    }

    private static void ValidarClave(string? clave, bool requiereClave)
    {
        Validador.ValidarCondicion(
            !(requiereClave && string.IsNullOrWhiteSpace(clave)), "La contraseña es obligatoria para crear un usuario.");
        Validador.ValidarCondicion(
            string.IsNullOrEmpty(clave) || clave.Length >= ClaveMinima, "La contraseña debe tener al menos 8 caracteres.");
    }
}
