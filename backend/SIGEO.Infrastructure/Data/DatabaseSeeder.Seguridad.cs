using Microsoft.EntityFrameworkCore;

namespace SIGEO.Infrastructure.Data;

/// <summary>
/// Esquema de la iteración 6 (SDD 5.6.5): seguridad (evento_seguridad, alerta_seguridad, sesion)
/// y continuidad (registro_respaldo, solicitud_idempotente), más el origen de la venta (RN-15).
/// </summary>
public static partial class DatabaseSeeder
{
    private const string EsquemaIteracion6 = @"
        ALTER TABLE venta ADD COLUMN IF NOT EXISTS origen varchar(12) NOT NULL DEFAULT 'SISTEMA';
        ALTER TABLE venta ADD COLUMN IF NOT EXISTS fecha_operacion timestamptz;

        CREATE TABLE IF NOT EXISTS evento_seguridad (
            id_evento bigserial PRIMARY KEY,
            fecha timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
            tipo varchar(40) NOT NULL,
            id_usuario uuid REFERENCES usuario(id_usuario),
            usuario varchar(50) NOT NULL,
            ip varchar(45) NOT NULL,
            resultado varchar(10) NOT NULL,
            detalle varchar(250)
        );
        CREATE INDEX IF NOT EXISTS ix_evento_seguridad_fecha ON evento_seguridad (fecha DESC);
        CREATE INDEX IF NOT EXISTS ix_evento_seguridad_tipo_fecha ON evento_seguridad (tipo, fecha);
        CREATE INDEX IF NOT EXISTS ix_evento_seguridad_usuario_fecha ON evento_seguridad (id_usuario, fecha);

        CREATE TABLE IF NOT EXISTS alerta_seguridad (
            id_alerta bigserial PRIMARY KEY,
            fecha timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
            tipo varchar(30) NOT NULL,
            descripcion varchar(250) NOT NULL,
            estado varchar(10) NOT NULL DEFAULT 'NUEVA',
            id_usuario_afectado uuid REFERENCES usuario(id_usuario),
            id_revisada_por uuid REFERENCES usuario(id_usuario),
            fecha_revision timestamptz
        );
        CREATE INDEX IF NOT EXISTS ix_alerta_seguridad_estado_fecha ON alerta_seguridad (estado, fecha DESC);

        CREATE TABLE IF NOT EXISTS sesion (
            token_hash char(64) PRIMARY KEY,
            id_usuario uuid NOT NULL REFERENCES usuario(id_usuario),
            creada timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
            expira timestamptz NOT NULL,
            revocada boolean NOT NULL DEFAULT false,
            ip varchar(45)
        );
        CREATE INDEX IF NOT EXISTS ix_sesion_id_usuario ON sesion (id_usuario);

        CREATE TABLE IF NOT EXISTS registro_respaldo (
            id_registro bigserial PRIMARY KEY,
            fecha timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
            tipo varchar(12) NOT NULL,
            resultado varchar(10) NOT NULL,
            tamano_bytes bigint,
            archivo varchar(120),
            detalle varchar(250)
        );

        CREATE TABLE IF NOT EXISTS solicitud_idempotente (
            clave uuid PRIMARY KEY,
            id_usuario uuid NOT NULL REFERENCES usuario(id_usuario),
            ruta varchar(120) NOT NULL,
            codigo_estado smallint NOT NULL,
            respuesta jsonb NOT NULL,
            fecha timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS ix_solicitud_idempotente_fecha ON solicitud_idempotente (fecha);

        -- RNF-21: la bitácora no se modifica desde SIGEO. En Neon, además, el usuario de la aplicación
        -- solo recibe INSERT y SELECT; este disparador la protege también en bases locales donde la
        -- aplicación entra como propietaria. Solo se pueden borrar eventos de más de 12 meses.
        CREATE OR REPLACE FUNCTION fn_evento_seguridad_inmutable() RETURNS trigger AS $$
        BEGIN
            IF TG_OP = 'DELETE' AND OLD.fecha < CURRENT_TIMESTAMP - interval '12 months' THEN
                RETURN OLD;
            END IF;
            RAISE EXCEPTION 'La bitácora de seguridad no se puede modificar';
        END $$ LANGUAGE plpgsql;

        DROP TRIGGER IF EXISTS tg_evento_seguridad_inmutable ON evento_seguridad;
        CREATE TRIGGER tg_evento_seguridad_inmutable
            BEFORE UPDATE OR DELETE ON evento_seguridad
            FOR EACH ROW EXECUTE FUNCTION fn_evento_seguridad_inmutable();
    ";

    // Valores permitidos de las columnas con CHECK del diccionario de datos (SDD 5.6.5)
    private static readonly (string Tabla, string Nombre, string Condicion)[] RestriccionesIteracion6 =
    {
        ("venta", "ck_venta_origen", "origen IN ('SISTEMA','CONTINGENCIA')"),
        ("evento_seguridad", "ck_evento_seguridad_tipo",
            "tipo IN ('LOGIN_OK','LOGIN_FALLIDO','CUENTA_BLOQUEADA','LOGOUT','ACCESO_DENEGADO','CUENTA_CREADA'," +
            "'CUENTA_EDITADA','ROL_CAMBIADO','CUENTA_ACTIVADA','CUENTA_DESACTIVADA','CLAVE_RESTABLECIDA'," +
            "'SESIONES_REVOCADAS','VENTA_ANULADA')"),
        ("evento_seguridad", "ck_evento_seguridad_resultado", "resultado IN ('EXITO','FALLO','DENEGADO')"),
        ("alerta_seguridad", "ck_alerta_seguridad_tipo",
            "tipo IN ('INTENTOS_FALLIDOS','ACCESOS_DENEGADOS','FUERA_DE_HORARIO','RESPALDO_FALLIDO')"),
        ("alerta_seguridad", "ck_alerta_seguridad_estado", "estado IN ('NUEVA','REVISADA')"),
        ("registro_respaldo", "ck_registro_respaldo_tipo", "tipo IN ('DIARIO','SIMULACRO','RESTAURACION')"),
        ("registro_respaldo", "ck_registro_respaldo_resultado", "resultado IN ('EXITO','FALLO')")
    };

    private static async Task AplicarEsquemaIteracion6Async(SigeoDbContext context)
    {
        await context.Database.ExecuteSqlRawAsync(EsquemaIteracion6);
    }
}
