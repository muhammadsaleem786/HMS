using System;
using System.Configuration;
using System.Security.Cryptography;
using System.Text;

namespace HMS.Web.API.Common
{
    /// <summary>Private keys of the API. They come from Secrets.config, which Git ignores.</summary>
    public static class AppSecrets
    {
        /// <summary>Signs the login tokens.</summary>
        public static byte[] JwtKey
        {
            get
            {
                string value = ConfigurationManager.AppSettings["JwtSecret"];
                byte[] key = null;
                try
                {
                    if (!string.IsNullOrWhiteSpace(value))
                        key = Convert.FromBase64String(value.Trim());
                }
                catch (FormatException) { }

                if (key == null || key.Length < 32)
                    throw new ConfigurationErrorsException("JwtSecret is missing or too short. Add it to HMS.Web/Secrets.config, see Secrets.example.config.");
                return key;
            }
        }

        /// <summary>A key for another purpose, made from the main one so that a value signed for one use is worthless for another.</summary>
        public static byte[] KeyFor(string purpose)
        {
            using (var hmac = new HMACSHA256(JwtKey))
                return hmac.ComputeHash(Encoding.UTF8.GetBytes(purpose));
        }
    }
}
