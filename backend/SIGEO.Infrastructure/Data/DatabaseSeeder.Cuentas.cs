using Microsoft.EntityFrameworkCore;
using SIGEO.Application.Interfaces;
using SIGEO.Domain.Entities;

namespace SIGEO.Infrastructure.Data;

/// <summary>Cuentas que crea el sembrador: las de prueba en desarrollo y la administradora inicial en producción.</summary>
public static partial class DatabaseSeeder
{
    private const int LongitudMinimaClave = 8; // RD-07
    private const long BloqueoSembrador = 20261216;

    // Clave de las cuentas de prueba (solo para desarrollo y pruebas; en producción no se crean)
    private const string ClavePrueba = "Roma2026";
    private const string ClaveAnteriorCorta = "123456";
    private static readonly string[] CuentasDePrueba = { "nsantos", "lperez", "vendedora1" };

    /// <summary>
    /// Producción: si la base todavía no tiene usuarias, crea solo la cuenta de la administradora con la clave
    /// de Sembrador__ClaveInicial. Ella crea las demás en Usuarios y roles. Con usuarias ya registradas no cambia nada.
    /// </summary>
    private static async Task SembrarAdministradoraInicialAsync(
        SigeoDbContext context, IPasswordService passwordService, string? claveInicial)
    {
        if (await context.Usuarios.AnyAsync()) return;

        context.Usuarios.Add(new Usuario
        {
            IdUsuario = Guid.NewGuid(), IdRol = 1, IdSede = 1, NombreUsuario = "nsantos",
            Nombres = "Estela Noemi", Apellidos = "Santos Carrasco", Correo = "nsantos@opticaroma.pe",
            ClaveHash = passwordService.HashPassword(ValidarClaveInicial(claveInicial)),
            Estado = "ACTIVO", IntentosFallidos = 0, BloqueadoHasta = null, FechaRegistro = DateTime.UtcNow
        });
        await context.SaveChangesAsync();
    }

    /// <summary>
    /// Versión publicada para exponer el sistema: agrega las dos vendedoras de los documentos con la clave inicial,
    /// nunca con la clave de prueba. Si una cuenta ya existe no se modifica.
    /// </summary>
    private static async Task SembrarVendedorasDeEjemploAsync(
        SigeoDbContext context, IPasswordService passwordService, string? claveInicial)
    {
        if (await context.Usuarios.CountAsync(u => u.NombreUsuario == "lperez" || u.NombreUsuario == "vendedora1") == 2) return;

        string hash = passwordService.HashPassword(ValidarClaveInicial(claveInicial));
        await CrearUsuarioDemostracionAsync(context, hash, "lperez", Vendedora,
            "Lidia Mónica", "Pérez Vásquez", "lperez@opticaroma.pe");
        await CrearUsuarioDemostracionAsync(context, hash, "vendedora1",
            Guid.Parse("33333333-3333-3333-3333-333333333333"), "Vendedora", "Demostración 1", "vendedora1@demo.sigeo");
        await context.SaveChangesAsync();
    }

    private static string ValidarClaveInicial(string? clave) =>
        string.IsNullOrWhiteSpace(clave) || clave.Length < LongitudMinimaClave || clave == ClavePrueba
            ? throw new InvalidOperationException(
                "Defina la variable Sembrador__ClaveInicial con al menos 8 caracteres y distinta de la clave de prueba.")
            : clave;

    private static async Task SembrarCuentasDePruebaAsync(SigeoDbContext context, IPasswordService passwordService)
    {
        string defaultHash = passwordService.HashPassword(ClavePrueba);

        // Administradora: Estela Noemi Santos Carrasco (propietaria, Sede Principal). Antes: crios.
        await AsegurarUsuarioAsync(context, defaultHash,
            nombreUsuario: "nsantos", nombreAnterior: "crios",
            id: Guid.Parse("11111111-1111-1111-1111-111111111111"),
            idRol: 1, idSede: 1, nombres: "Estela Noemi", apellidos: "Santos Carrasco",
            correo: "nsantos@opticaroma.pe");

        // Vendedora 1: Lidia Mónica Pérez Vásquez (antes encargada; antes de eso, rquispe).
        await AsegurarUsuarioAsync(context, defaultHash,
            nombreUsuario: "lperez", nombreAnterior: "rquispe",
            id: Guid.Parse("22222222-2222-2222-2222-222222222222"),
            idRol: 3, idSede: 1, nombres: "Lidia Mónica", apellidos: "Pérez Vásquez",
            correo: "lperez@opticaroma.pe");

        // Vendedora 2: cuenta de demostración. Solo se crea si no existe: la administradora
        // puede cambiarla después en Usuarios y roles.
        await CrearUsuarioDemostracionAsync(context, defaultHash, "vendedora1",
            Guid.Parse("33333333-3333-3333-3333-333333333333"), "Vendedora", "Demostración 1", "vendedora1@demo.sigeo");

        await context.SaveChangesAsync();
        await ActualizarClaveCortaAsync(context, passwordService, defaultHash);

        // El equipo es una administradora (nsantos) y dos vendedoras (lperez y vendedora1). La
        // cuenta de demostración vendedora2 se elimina; lo que haya registrado (ventas, pagos,
        // entregas…) pasa a nombre de la administradora nsantos.
        await context.Database.ExecuteSqlRawAsync(@"
            DO $$
            DECLARE
                v_antigua uuid;
                v_admin uuid;
                t record;
            BEGIN
                SELECT id_usuario INTO v_antigua FROM usuario WHERE lower(usuario) = 'vendedora2' LIMIT 1;
                SELECT id_usuario INTO v_admin FROM usuario WHERE lower(usuario) = 'nsantos' LIMIT 1;
                IF v_antigua IS NOT NULL AND v_admin IS NOT NULL THEN
                    FOR t IN SELECT table_name FROM information_schema.columns
                             WHERE table_schema = 'public' AND column_name = 'id_usuario'
                               AND table_name NOT IN ('usuario', 'evento_seguridad')
                    LOOP
                        EXECUTE format('UPDATE %I SET id_usuario = %L WHERE id_usuario = %L', t.table_name, v_admin, v_antigua);
                    END LOOP;
                    DELETE FROM usuario WHERE id_usuario = v_antigua;
                END IF;
            END $$;");
    }

    private static async Task LiberarBloqueoAsync(SigeoDbContext context)
    {
        if (context.Database.GetDbConnection().State != System.Data.ConnectionState.Open) return;
        try
        {
            await context.Database.ExecuteSqlRawAsync($"SELECT pg_advisory_unlock({BloqueoSembrador})");
        }
        finally
        {
            await context.Database.CloseConnectionAsync();
        }
    }

    /// <summary>
    /// Crea o actualiza un usuario de prueba. Si existía con el nombre anterior, se renombra y se restablece su clave y bloqueo.
    /// Una vez creado, el arranque ya no cambia su clave ni su bloqueo (RF-35 persiste entre reinicios).
    /// </summary>
    private static async Task AsegurarUsuarioAsync(
        SigeoDbContext context, string claveHash, string nombreUsuario, string nombreAnterior,
        Guid id, short idRol, short? idSede, string nombres, string apellidos, string correo)
    {
        var usuario = await context.Usuarios.FirstOrDefaultAsync(u => u.NombreUsuario.ToLower() == nombreUsuario);
        bool renombrado = false;
        if (usuario == null)
        {
            usuario = await context.Usuarios.FirstOrDefaultAsync(u => u.NombreUsuario.ToLower() == nombreAnterior);
            renombrado = usuario != null;
        }

        if (usuario == null)
        {
            context.Usuarios.Add(new Usuario
            {
                IdUsuario = id, IdRol = idRol, IdSede = idSede, NombreUsuario = nombreUsuario,
                Nombres = nombres, Apellidos = apellidos, Correo = correo, ClaveHash = claveHash,
                Estado = "ACTIVO", IntentosFallidos = 0, BloqueadoHasta = null, FechaRegistro = DateTime.UtcNow
            });
            return;
        }

        usuario.NombreUsuario = nombreUsuario;
        usuario.Nombres = nombres;
        usuario.Apellidos = apellidos;
        usuario.Correo = correo;
        usuario.IdRol = idRol;
        usuario.IdSede = idSede;
        if (renombrado)
        {
            usuario.ClaveHash = claveHash;
            usuario.IntentosFallidos = 0;
            usuario.BloqueadoHasta = null;
            usuario.Estado = "ACTIVO";
        }
    }

    /// <summary>
    /// RD-07: las bases creadas antes guardaban las cuentas de prueba con la clave anterior de 6 caracteres.
    /// Solo a esas cuentas, y solo si aún conservan esa clave, se les asigna la clave de prueba vigente;
    /// una clave que la administradora ya cambió no se toca.
    /// </summary>
    private static async Task ActualizarClaveCortaAsync(SigeoDbContext context, IPasswordService passwordService, string claveHash)
    {
        var cuentas = await context.Usuarios
            .Where(u => CuentasDePrueba.Contains(u.NombreUsuario.ToLower()))
            .ToListAsync();
        foreach (var cuenta in cuentas.Where(c => passwordService.VerifyPassword(ClaveAnteriorCorta, c.ClaveHash)))
        {
            cuenta.ClaveHash = claveHash;
        }
        await context.SaveChangesAsync();
    }

    /// <summary>Cuenta de demostración: se crea una sola vez y no se modifica en arranques posteriores.</summary>
    private static async Task CrearUsuarioDemostracionAsync(
        SigeoDbContext context, string claveHash, string nombreUsuario, Guid id, string nombres, string apellidos, string correo)
    {
        if (await context.Usuarios.AnyAsync(u => u.NombreUsuario.ToLower() == nombreUsuario || u.IdUsuario == id))
        {
            return;
        }

        context.Usuarios.Add(new Usuario
        {
            IdUsuario = id, IdRol = 3, IdSede = 1, NombreUsuario = nombreUsuario,
            Nombres = nombres, Apellidos = apellidos, Correo = correo, ClaveHash = claveHash,
            Estado = "ACTIVO", IntentosFallidos = 0, BloqueadoHasta = null, FechaRegistro = DateTime.UtcNow
        });
    }
}
