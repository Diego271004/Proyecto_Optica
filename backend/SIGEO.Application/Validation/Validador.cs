namespace SIGEO.Application.Validation;

/// <summary>
/// Validaciones de entrada compartidas por los servicios (capa 2 de defensa, Semanas 06 y 07).
/// Centraliza los controles que antes se repetían en cada servicio. Todos los métodos lanzan
/// <see cref="ArgumentException"/> con un mensaje del catálogo del SRS, que el controlador
/// convierte en una respuesta 400 que la persona usuaria puede entender y corregir.
/// </summary>
public static class Validador
{
    public const string MensajeCamposObligatorios = "COMPLETE LOS CAMPOS OBLIGATORIOS";
    public const string MensajeFueraDeRango = "VALORES FUERA DE RANGO";

    /// <summary>Exige que un dato esté presente (por ejemplo, una lista con elementos).</summary>
    public static void ValidarPresente(bool estaPresente, string mensaje = MensajeCamposObligatorios)
    {
        if (!estaPresente)
        {
            throw new ArgumentException(mensaje);
        }
    }

    /// <summary>Exige que una condición de rango se cumpla.</summary>
    public static void ValidarCondicion(bool cumple, string mensaje = MensajeFueraDeRango)
    {
        if (!cumple)
        {
            throw new ArgumentException(mensaje);
        }
    }

    /// <summary>Exige que un número esté entre un mínimo y un máximo (ambos incluidos).</summary>
    public static void ValidarRango(decimal valor, decimal minimo, decimal maximo, string mensaje = MensajeFueraDeRango)
    {
        ValidarCondicion(valor >= minimo && valor <= maximo, mensaje);
    }

    /// <summary>Exige que un número entero esté entre un mínimo y un máximo (ambos incluidos).</summary>
    public static void ValidarRango(int valor, int minimo, int maximo, string mensaje = MensajeFueraDeRango)
    {
        ValidarCondicion(valor >= minimo && valor <= maximo, mensaje);
    }

    public const string MensajeCentimos = "LOS MONTOS VAN EN SOLES CON CÉNTIMOS MÚLTIPLOS DE 10 (POR EJEMPLO, S/ 10.60)";

    /// <summary>RN-05: precios, descuentos, cobros y gastos usan céntimos múltiplos de diez.</summary>
    public static void ValidarCentimos(decimal monto)
    {
        ValidarCondicion(monto * 10 == decimal.Truncate(monto * 10), MensajeCentimos);
    }

    /// <summary>
    /// Exige un texto no vacío y de largo permitido. Devuelve el texto sin espacios sobrantes.
    /// Un texto vacío es «campo obligatorio»; uno demasiado largo es «valor fuera de rango».
    /// </summary>
    public static string ValidarTexto(string? valor, int longitudMaxima)
    {
        string limpio = (valor ?? string.Empty).Trim();
        ValidarPresente(limpio.Length > 0);
        ValidarCondicion(limpio.Length <= longitudMaxima);
        return limpio;
    }

    /// <summary>Exige que el valor figure en la lista de valores permitidos (sin distinguir mayúsculas).</summary>
    public static string ValidarOpcion(string? valor, IEnumerable<string> permitidos, string mensaje = MensajeFueraDeRango)
    {
        string limpio = (valor ?? string.Empty).Trim().ToUpperInvariant();
        ValidarCondicion(permitidos.Contains(limpio), mensaje);
        return limpio;
    }
}
