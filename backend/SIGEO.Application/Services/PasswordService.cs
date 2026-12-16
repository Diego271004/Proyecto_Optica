using System.Globalization;
using System.Security.Cryptography;
using SIGEO.Application.Interfaces;

namespace SIGEO.Application.Services;

/// <summary>
/// Contraseñas con PBKDF2-SHA256, sal aleatoria de 16 bytes y 600 000 iteraciones (RNF-10, RNF-22;
/// valor recomendado por OWASP). El hash guarda sus iteraciones: «600000.sal.hash».
/// Los hash anteriores («sal.hash», 10 000 iteraciones) se siguen verificando y NecesitaRehash
/// indica que deben recalcularse en el siguiente inicio de sesión correcto.
/// </summary>
public class PasswordService : IPasswordService
{
    private const int SaltSize = 16;
    private const int KeySize = 32;
    public const int Iteraciones = 600_000;
    private const int IteracionesAnteriores = 10_000;
    private static readonly HashAlgorithmName Algorithm = HashAlgorithmName.SHA256;

    public string HashPassword(string plainPassword)
    {
        byte[] salt = RandomNumberGenerator.GetBytes(SaltSize);
        byte[] hash = Rfc2898DeriveBytes.Pbkdf2(plainPassword, salt, Iteraciones, Algorithm, KeySize);

        return string.Create(CultureInfo.InvariantCulture,
            $"{Iteraciones}.{Convert.ToBase64String(salt)}.{Convert.ToBase64String(hash)}");
    }

    public bool VerifyPassword(string plainPassword, string hashedPassword)
    {
        if (!TryLeer(hashedPassword, out int iteraciones, out byte[] salt, out byte[] expectedHash)) return false;

        byte[] actualHash = Rfc2898DeriveBytes.Pbkdf2(plainPassword, salt, iteraciones, Algorithm, expectedHash.Length);
        return CryptographicOperations.FixedTimeEquals(expectedHash, actualHash);
    }

    public bool NecesitaRehash(string hashedPassword) =>
        !TryLeer(hashedPassword, out int iteraciones, out _, out _) || iteraciones < Iteraciones;

    private static bool TryLeer(string? valor, out int iteraciones, out byte[] salt, out byte[] hash)
    {
        iteraciones = 0;
        salt = hash = Array.Empty<byte>();
        if (string.IsNullOrWhiteSpace(valor)) return false;

        var partes = valor.Split('.');
        try
        {
            switch (partes.Length)
            {
                case 2: // formato anterior, sin iteraciones
                    iteraciones = IteracionesAnteriores;
                    salt = Convert.FromBase64String(partes[0]);
                    hash = Convert.FromBase64String(partes[1]);
                    return hash.Length > 0;
                case 3:
                    if (!int.TryParse(partes[0], NumberStyles.None, CultureInfo.InvariantCulture, out iteraciones)
                        || iteraciones < 1) return false;
                    salt = Convert.FromBase64String(partes[1]);
                    hash = Convert.FromBase64String(partes[2]);
                    return hash.Length > 0;
                default:
                    return false;
            }
        }
        catch (FormatException)
        {
            return false;
        }
    }
}
