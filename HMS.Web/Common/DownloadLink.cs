using System;
using System.Globalization;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using System.Web;
using System.Web.Hosting;

namespace HMS.Web.API.Common
{
    /// <summary>
    /// Links to exported files. The browser opens them without a login header, so the link itself is signed:
    /// it names one file of the export folder and stops working after a few minutes.
    /// </summary>
    public static class DownloadLink
    {
        private const int ValidMinutes = 10;

        /// <summary>Where exports are written: ApiTempUrl when it is a folder on disk, otherwise Files\Temp of the site.</summary>
        public static string ExportFolder
        {
            get
            {
                string folder = DocumentInfo.getTempDocumentPathInfo();
                bool isFolder = !string.IsNullOrEmpty(folder) && !folder.Contains("://") && Path.IsPathRooted(folder);
                return isFolder ? folder : HostingEnvironment.MapPath("~/Files/Temp");
            }
        }

        /// <summary>A new file name in the export folder that cannot be guessed and never repeats.</summary>
        public static string NewExportPath(string extension)
        {
            return Path.Combine(ExportFolder, DateTime.Now.ToString("yyyyMMddHHmmss") + "_" + Guid.NewGuid().ToString("N") + extension);
        }

        public static string Create(string path)
        {
            string content = DateTime.UtcNow.AddMinutes(ValidMinutes).Ticks.ToString(CultureInfo.InvariantCulture) + "|" + Path.GetFileName(path);
            byte[] data = Encoding.UTF8.GetBytes(content);
            return HttpServerUtility.UrlTokenEncode(data) + "." + HttpServerUtility.UrlTokenEncode(Sign(data));
        }

        /// <summary>The full path of the file, or null when the link is wrong, changed or too old.</summary>
        public static string GetPath(string link)
        {
            var parts = (link ?? "").Split('.');
            if (parts.Length != 2) return null;

            byte[] data, signature;
            try
            {
                data = HttpServerUtility.UrlTokenDecode(parts[0]);
                signature = HttpServerUtility.UrlTokenDecode(parts[1]);
            }
            catch (FormatException)
            {
                return null;
            }
            if (data == null || signature == null || !PasswordHasher.SameBytes(Sign(data), signature)) return null;

            var content = Encoding.UTF8.GetString(data).Split(new[] { '|' }, 2);
            if (long.Parse(content[0], CultureInfo.InvariantCulture) < DateTime.UtcNow.Ticks) return null;
            return Path.Combine(ExportFolder, Path.GetFileName(content[1]));
        }

        private static byte[] Sign(byte[] data)
        {
            using (var hmac = new HMACSHA256(AppSecrets.KeyFor("download-link")))
                return hmac.ComputeHash(data);
        }
    }
}
