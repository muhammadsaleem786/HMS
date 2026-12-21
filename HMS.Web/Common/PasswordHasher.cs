using System;
using System.Globalization;
using System.Security.Cryptography;

namespace HMS.Web.API.Common
{
    /// <summary>Keeps passwords as salted PBKDF2 hashes: PBKDF2$iterations$salt$hash.</summary>
    public static class PasswordHasher
    {
        private const string Prefix = "PBKDF2$";
        private const int Iterations = 200000;
        private const int SaltSize = 16;
        private const int HashSize = 32;

        public static string Hash(string password)
        {
            if (string.IsNullOrEmpty(password))
                throw new ArgumentException("Password is required.");

            var salt = new byte[SaltSize];
            using (var random = RandomNumberGenerator.Create())
                random.GetBytes(salt);

            return Prefix + Iterations.ToString(CultureInfo.InvariantCulture) + "$" + Convert.ToBase64String(salt)
                + "$" + Convert.ToBase64String(Derive(password, salt, Iterations));
        }

        /// <summary>True when the password is right. Also accepts the old plain-text values, see <see cref="IsPlainText"/>.</summary>
        public static bool Verify(string password, string stored)
        {
            if (string.IsNullOrEmpty(password) || string.IsNullOrEmpty(stored))
                return false;
            if (IsPlainText(stored))
                return string.Equals(password, stored, StringComparison.Ordinal);

            var parts = stored.Split('$');
            int iterations;
            if (parts.Length != 4 || !int.TryParse(parts[1], NumberStyles.None, CultureInfo.InvariantCulture, out iterations) || iterations < 1)
                return false;
            try
            {
                return SameBytes(Derive(password, Convert.FromBase64String(parts[2]), iterations), Convert.FromBase64String(parts[3]));
            }
            catch (FormatException)
            {
                return false;
            }
        }

        /// <summary>A password saved before hashing was added. It is replaced by a hash at the next login.</summary>
        public static bool IsPlainText(string stored)
        {
            return !string.IsNullOrEmpty(stored) && !stored.StartsWith(Prefix, StringComparison.Ordinal);
        }

        /// <summary>Compares without stopping at the first difference, so the time taken tells nothing.</summary>
        internal static bool SameBytes(byte[] a, byte[] b)
        {
            if (a.Length != b.Length) return false;
            int difference = 0;
            for (int i = 0; i < a.Length; i++)
                difference |= a[i] ^ b[i];
            return difference == 0;
        }

        private static byte[] Derive(string password, byte[] salt, int iterations)
        {
            using (var pbkdf2 = new Rfc2898DeriveBytes(password, salt, iterations, HashAlgorithmName.SHA256))
                return pbkdf2.GetBytes(HashSize);
        }
    }
}
