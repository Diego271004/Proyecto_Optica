using SIGEO.Application.DTOs;
using SIGEO.Application.Interfaces;
using SIGEO.Domain.Entities;

namespace SIGEO.Application.Services;

public class AuthService : IAuthService
{
    private readonly IUsuarioRepository _usuarioRepository;
    private readonly IPasswordService _passwordService;
    private readonly ISesionStore _sesionStore;
    private readonly IBitacoraSeguridadService _bitacora;
    private const int MaxIntentos = 5;

    // Hash fijo con las iteraciones actuales, solo para igualar el tiempo cuando el usuario no existe
    private static readonly Lazy<string> HashDeReferencia = new(() => new PasswordService().HashPassword(Guid.NewGuid().ToString()));
    private const int MinutosBloqueo = 15;

    public AuthService(
        IUsuarioRepository usuarioRepository, IPasswordService passwordService,
        ISesionStore sesionStore, IBitacoraSeguridadService bitacora)
    {
        _usuarioRepository = usuarioRepository;
        _passwordService = passwordService;
        _sesionStore = sesionStore;
        _bitacora = bitacora;
    }

    private const string MensajeCredencialesIncorrectas = "CREDENCIALES INCORRECTAS";
    private const string MensajeAccesoBloqueado = "ACCESO BLOQUEADO POR INTENTOS FALLIDOS";

    public async Task<LoginResponseDto> IniciarSesionAsync(string usuario, string clave)
    {
        var user = await _usuarioRepository.ObtenerPorUsuarioAsync(usuario);
        if (user == null)
        {
            // Se calcula igual un PBKDF2 para que el tiempo de respuesta no revele qué usuarios existen
            _passwordService.VerifyPassword(clave, HashDeReferencia.Value);

            // El usuario escrito no existe: el evento queda sin FK y con el texto escrito
            await RegistrarEventoAsync(TipoEventoSeguridad.LoginFallido, ResultadoEventoSeguridad.Fallo, null, usuario, "Usuario inexistente");
            return RechazarSesion(MensajeCredencialesIncorrectas);
        }

        // 1. El usuario inactivo no puede ingresar
        if (user.Estado.Equals("INACTIVO", StringComparison.OrdinalIgnoreCase))
        {
            await RegistrarEventoAsync(TipoEventoSeguridad.LoginFallido, ResultadoEventoSeguridad.Fallo, user, detalle: "Cuenta inactiva");
            return RechazarSesion("USUARIO BLOQUEADO O INACTIVO");
        }

        // 2. Bloqueo temporal por intentos fallidos (si ya venció, se restablece el contador)
        if (EstaBloqueado(user))
        {
            await RegistrarEventoAsync(TipoEventoSeguridad.LoginFallido, ResultadoEventoSeguridad.Fallo, user, detalle: "Cuenta bloqueada");
            return RechazarPorBloqueo(user, MinutosHasta(user.BloqueadoHasta!.Value));
        }

        await LimpiarBloqueoVencidoAsync(user);

        // 3. Contraseña incorrecta: se cuenta el intento y, al quinto, se bloquea la cuenta
        if (!_passwordService.VerifyPassword(clave, user.ClaveHash))
        {
            return await RegistrarIntentoFallidoAsync(user);
        }

        // 4. Éxito: el hash antiguo se recalcula con las iteraciones actuales (RNF-10), se limpian los
        //    intentos y se abre la sesión. Ambos cambios se guardan en una sola escritura.
        if (_passwordService.NecesitaRehash(user.ClaveHash))
        {
            user.ClaveHash = _passwordService.HashPassword(clave);
        }
        await ReiniciarIntentosAsync(user);
        var respuesta = await AbrirSesionAsync(user);
        await RegistrarEventoAsync(TipoEventoSeguridad.LoginOk, ResultadoEventoSeguridad.Exito, user);
        return respuesta;
    }

    /// <summary>Registra un evento de acceso en la bitácora (RNF-21) con la usuaria o el texto escrito.</summary>
    private Task RegistrarEventoAsync(string tipo, string resultado, Usuario? user, string? usuarioEscrito = null, string? detalle = null)
    {
        return _bitacora.RegistrarAsync(new NuevoEventoSeguridad(
            tipo, resultado, detalle, user?.IdUsuario, user?.NombreUsuario ?? usuarioEscrito));
    }

    private static LoginResponseDto RechazarSesion(string mensaje, int? intentosRestantes = null)
    {
        return new LoginResponseDto { Success = false, Message = mensaje, IntentosRestantes = intentosRestantes };
    }

    private static LoginResponseDto RechazarPorBloqueo(Usuario user, int minutosRestantes)
    {
        return new LoginResponseDto
        {
            Success = false,
            Message = MensajeAccesoBloqueado,
            BloqueadoHasta = user.BloqueadoHasta,
            IntentosRestantes = 0,
            MinutosRestantes = minutosRestantes
        };
    }

    private static bool EstaBloqueado(Usuario user)
    {
        return user.BloqueadoHasta.HasValue && user.BloqueadoHasta.Value > DateTime.UtcNow;
    }

    private static int MinutosHasta(DateTime fecha)
    {
        return Math.Max(1, (int)Math.Ceiling((fecha - DateTime.UtcNow).TotalMinutes));
    }

    /// <summary>Si el tiempo de bloqueo ya expiró, el contador de intentos vuelve a cero.</summary>
    private async Task LimpiarBloqueoVencidoAsync(Usuario user)
    {
        if (user.BloqueadoHasta.HasValue)
        {
            await ReiniciarIntentosAsync(user);
        }
    }

    private async Task ReiniciarIntentosAsync(Usuario user)
    {
        user.IntentosFallidos = 0;
        user.BloqueadoHasta = null;
        await _usuarioRepository.ActualizarAsync(user);
    }

    private async Task<LoginResponseDto> RegistrarIntentoFallidoAsync(Usuario user)
    {
        // El contador se suma en la base (atómico): intentos simultáneos no se pierden
        var (intentos, bloqueadoHasta) = await _usuarioRepository.SumarIntentoFallidoAsync(
            user.IdUsuario, MaxIntentos, DateTime.UtcNow.AddMinutes(MinutosBloqueo));
        user.IntentosFallidos = (short)intentos;
        user.BloqueadoHasta = bloqueadoHasta;

        await RegistrarEventoAsync(TipoEventoSeguridad.LoginFallido, ResultadoEventoSeguridad.Fallo, user,
            detalle: $"Contraseña incorrecta (intento {intentos} de {MaxIntentos})");

        if (intentos >= MaxIntentos)
        {
            // Solo la petición que alcanzó el máximo registra el bloqueo
            if (intentos == MaxIntentos)
            {
                await RegistrarEventoAsync(TipoEventoSeguridad.CuentaBloqueada, ResultadoEventoSeguridad.Exito, user,
                    detalle: $"Bloqueo de {MinutosBloqueo} minutos");
            }

            return RechazarPorBloqueo(user, MinutosHasta(bloqueadoHasta ?? DateTime.UtcNow.AddMinutes(MinutosBloqueo)));
        }

        return RechazarSesion(MensajeCredencialesIncorrectas, MaxIntentos - intentos);
    }

    /// <summary>Arma la respuesta de sesión iniciada con el token, el rol y la sede de la persona.</summary>
    private async Task<LoginResponseDto> AbrirSesionAsync(Usuario user)
    {
        string rolNombre = user.Rol?.Nombre ?? (user.IdRol == 1 ? "ADMINISTRADORA_GENERAL" : "VENDEDORA");
        return new LoginResponseDto
        {
            Success = true,
            Message = "SESIÓN INICIADA CORRECTAMENTE",
            Token = await _sesionStore.CrearAsync(user.IdUsuario, user.NombreUsuario, rolNombre, user.IdSede),
            Usuario = user.NombreUsuario,
            NombreCompleto = ObtenerNombreCompleto(user),
            Rol = rolNombre,
            IdRol = user.IdRol,
            IdSede = user.IdSede,
            NombreSede = ObtenerNombreSede(user)
        };
    }

    private static string ObtenerNombreCompleto(Usuario user)
    {
        string nombreCompleto = $"{user.Nombres} {user.Apellidos}".Trim();
        return string.IsNullOrWhiteSpace(nombreCompleto) ? user.NombreUsuario : nombreCompleto;
    }

    private static string ObtenerNombreSede(Usuario user)
    {
        if (user.Sede != null)
        {
            return user.Sede.Nombre;
        }

        if (!user.IdSede.HasValue)
        {
            return "Todas las sedes";
        }

        return user.IdSede == 1 ? "Sede Principal" : $"Sede {user.IdSede.Value}";
    }

    public async Task CerrarSesionAsync(string? token)
    {
        var sesion = await _sesionStore.ObtenerAsync(token);
        await _sesionStore.RevocarAsync(token);
        if (sesion != null)
        {
            await _bitacora.RegistrarAsync(new NuevoEventoSeguridad(
                TipoEventoSeguridad.Logout, ResultadoEventoSeguridad.Exito, null, sesion.IdUsuario, sesion.NombreUsuario));
        }
    }

    /// <summary>
    /// Ante un incidente la Administradora cierra todas las sesiones abiertas menos la suya
    /// (SDD: ISesionStore.RevocarTodas). Queda el evento SESIONES_REVOCADAS. Devuelve cuántas cerró.
    /// </summary>
    public async Task<int> RevocarTodasLasSesionesAsync(string? tokenPropio)
    {
        int cerradas = await _sesionStore.RevocarTodasAsync(tokenPropio);
        await _bitacora.RegistrarAsync(new NuevoEventoSeguridad(
            TipoEventoSeguridad.SesionesRevocadas, ResultadoEventoSeguridad.Exito,
            cerradas == 1 ? "1 sesión cerrada" : $"{cerradas} sesiones cerradas"));
        return cerradas;
    }

    public async Task<bool> VerificarBloqueoAsync(string usuario)
    {
        var user = await _usuarioRepository.ObtenerPorUsuarioAsync(usuario);
        if (user == null) return false;

        return user.BloqueadoHasta.HasValue && user.BloqueadoHasta.Value > DateTime.UtcNow;
    }

    public async Task<RestablecerCredencialesResponseDto> RestablecerCredencialesAsync(string usuario, string? nuevaClave = null)
    {
        var user = await _usuarioRepository.ObtenerPorUsuarioAsync(usuario);
        if (user == null)
        {
            return new RestablecerCredencialesResponseDto
            {
                Success = false,
                Message = "CREDENCIALES INCORRECTAS"
            };
        }

        // RD-07: la clave temporal tiene al menos 8 caracteres y es aleatoria (sin caracteres que se confundan)
        string claveGenerada = !string.IsNullOrWhiteSpace(nuevaClave)
            ? nuevaClave
            : System.Security.Cryptography.RandomNumberGenerator.GetString("abcdefghjkmnpqrstuvwxyz23456789", 10);
        user.ClaveHash = _passwordService.HashPassword(claveGenerada);
        user.IntentosFallidos = 0;
        user.BloqueadoHasta = null;
        user.Estado = "ACTIVO";

        await _usuarioRepository.ActualizarAsync(user);
        await _bitacora.RegistrarAsync(new NuevoEventoSeguridad(
            TipoEventoSeguridad.ClaveRestablecida, ResultadoEventoSeguridad.Exito, $"Cuenta {user.NombreUsuario}"));

        return new RestablecerCredencialesResponseDto
        {
            Success = true,
            Message = "CREDENCIALES RESTABLECIDAS CORRECTAMENTE POR LA ADMINISTRADORA GENERAL",
            ClaveTemporal = string.IsNullOrWhiteSpace(nuevaClave) ? claveGenerada : null
        };
    }
}
