using System;
using System.Configuration;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Web.Http;

namespace HMS.Web.API.Areas.FileServer.Controllers
{
    public class DownloadController : ApiController
    {
        // Downloads are started with window.location (no auth header), so the endpoint
        // stays anonymous but only serves files that live inside these configured folders.
        private static readonly string[] AllowedRootKeys = { "ApiTempUrl", "AttachmentPath" };

        [HttpGet]
        [AllowAnonymous]
        [ActionName("DownloadFile")]
        public HttpResponseMessage DownloadFile(string FilePath)
        {
            string fullPath = ResolveAllowedPath(FilePath);
            if (fullPath == null || !File.Exists(fullPath))
                return new HttpResponseMessage(HttpStatusCode.NotFound);

            var response = new HttpResponseMessage(HttpStatusCode.OK);
            var fileStream = new FileStream(fullPath, FileMode.Open, FileAccess.Read, FileShare.Read);
            response.Content = new StreamContent(fileStream);
            response.Content.Headers.ContentType = new MediaTypeHeaderValue("application/octet-stream");
            response.Content.Headers.ContentDisposition = new ContentDispositionHeaderValue("attachment")
            {
                FileName = Path.GetFileName(fullPath)
            };
            return response;
        }

        private static string ResolveAllowedPath(string requestedPath)
        {
            if (string.IsNullOrWhiteSpace(requestedPath))
                return null;

            string fullPath;
            try
            {
                fullPath = Path.GetFullPath(requestedPath);
            }
            catch (Exception)
            {
                return null;
            }

            foreach (var key in AllowedRootKeys)
            {
                var root = ConfigurationManager.AppSettings[key];
                if (string.IsNullOrWhiteSpace(root) || !Path.IsPathRooted(root))
                    continue;

                string fullRoot;
                try
                {
                    fullRoot = Path.GetFullPath(root);
                }
                catch (Exception)
                {
                    continue;
                }

                if (!fullRoot.EndsWith(Path.DirectorySeparatorChar.ToString()))
                    fullRoot += Path.DirectorySeparatorChar;

                if (fullPath.StartsWith(fullRoot, StringComparison.OrdinalIgnoreCase))
                    return fullPath;
            }
            return null;
        }
    }
}
