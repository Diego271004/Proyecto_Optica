namespace SIGEO.Application.Validation;

/// <summary>Conversión entre UTC (lo que guarda la base) y la hora de Lima (la de la tienda).</summary>
public static class HoraLima
{
    private static readonly TimeZoneInfo Zona = BuscarZona();

    /// <summary>
    /// Nombre IANA en Linux (Render) y en Windows con ICU; si el sistema no lo reconoce, el nombre
    /// de Windows. Lima no cambia de hora en el año, así que como último recurso se usa UTC−5.
    /// </summary>
    private static TimeZoneInfo BuscarZona()
    {
        foreach (string id in new[] { "America/Lima", "SA Pacific Standard Time" })
        {
            try
            {
                return TimeZoneInfo.FindSystemTimeZoneById(id);
            }
            catch (TimeZoneNotFoundException)
            {
                // se prueba el siguiente nombre
            }
        }

        return TimeZoneInfo.CreateCustomTimeZone("Lima", TimeSpan.FromHours(-5), "Lima", "Lima");
    }

    public static DateTime AUtc(DateTime fechaLima) =>
        TimeZoneInfo.ConvertTimeToUtc(DateTime.SpecifyKind(fechaLima, DateTimeKind.Unspecified), Zona);

    public static DateTime DesdeUtc(DateTime fechaUtc) =>
        TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(fechaUtc, DateTimeKind.Utc), Zona);
}
