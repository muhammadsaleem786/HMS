using System;
using System.Configuration;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Web.Http;
using HMS.Web.API.Common;

namespace HMS.Web.API.Areas.FileServer.Controllers
{
    public class DownloadController : ApiController
    {
        [HttpGet]
        [AllowAnonymous]
        [ActionName("DownloadFile")]
        public HttpResponseMessage DownloadFile(string FilePath)
        {
            // FilePath is a signed link from DownloadLink.Create, never a path on the server
            string path = DownloadLink.GetPath(FilePath);
            if (path != null)
            {
                if (File.Exists(path))
                {
                    HttpResponseMessage response = new HttpResponseMessage(HttpStatusCode.OK);
                    var fileStream = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read);
                    response.Content = new StreamContent(fileStream);
                    response.Content.Headers.ContentType = new MediaTypeHeaderValue("application/octet-stream");
                    response.Content.Headers.ContentDisposition = new ContentDispositionHeaderValue("attachment");
                    response.Content.Headers.ContentDisposition.FileName = Path.GetFileName(path);
                    return response;
                }
            }
            return new HttpResponseMessage(HttpStatusCode.NotFound);
        }
       
    }
}
