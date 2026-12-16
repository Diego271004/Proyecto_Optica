namespace SIGEO.Application.Interfaces;

public interface IPasswordService
{
    string HashPassword(string plainPassword);
    bool VerifyPassword(string plainPassword, string hashedPassword);

    /// <summary>True si el hash usa menos iteraciones que las actuales y debe recalcularse.</summary>
    bool NecesitaRehash(string hashedPassword);
}
