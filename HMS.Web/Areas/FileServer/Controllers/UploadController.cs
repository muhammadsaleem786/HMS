using HMS.Web.API.Filters;
using HMS.Entities.CustomModel;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Web;
using System.Web.Http;
using HMS.Web.API.Common;

namespace HMS.Web.API.Areas.FileServer.Controllers
{
    [JwtAuthentication]
    public class UploadController : ApiController
    {

        // Pictures and documents only: nothing that the server or a browser would run
        private static readonly HashSet<string> AllowedExtensions = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            ".jpg", ".jpeg", ".jfif", ".png", ".gif", ".webp", ".bmp", ".pdf", ".csv", ".xls", ".xlsx", ".doc", ".docx"
        };

        [HttpPost]
        [ActionName("Temporary")]
        public ResponseInfo Temporary()
        {
            decimal CompanyID = Request.CompanyID();
            var objResponse = new ResponseInfo() { IsSuccess = false };
            if (CompanyID == 0)
            {
                objResponse.ErrorMessage = "Please log in again.";
                return objResponse;
            }
            if (HttpContext.Current.Request.Files.AllKeys.Any())
            {
                List<string> FileNamesList = new List<string>();

                // Get the uploaded image from the Files collection
                HttpFileCollection httpPostedFile = HttpContext.Current.Request.Files;

                for (int n = 0; n < httpPostedFile.Count; n++)
                {
                    if (AllowedExtensions.Contains(Path.GetExtension(httpPostedFile[n].FileName) ?? "")) continue;
                    objResponse.ErrorMessage = "This file type is not allowed. Please choose a picture, PDF, Word, Excel or CSV file.";
                    return objResponse;
                }

                string fileSavePath, fileName;
                var FolderPath = HttpContext.Current.Server.MapPath("~/Files");
                FolderPath = Path.Combine(FolderPath, $"Temp/{CompanyID}");
                if (!Directory.Exists(FolderPath))
                {
                    Directory.CreateDirectory(FolderPath);
                }
                foreach (string i in httpPostedFile)
                {
                    HttpPostedFile UFD = httpPostedFile[i] as HttpPostedFile;
                    string fileExtension = Path.GetExtension(UFD.FileName);
                    fileName = DateTime.UtcNow.ToString("yyyyMMddHHmmss") + "_" + Guid.NewGuid().ToString("N") + fileExtension.ToLowerInvariant();
                    FileNamesList.Add(fileName);
                    fileSavePath = Path.Combine(FolderPath, fileName);
                    UFD.SaveAs(fileSavePath);

                }
                objResponse.IsSuccess = true;
                objResponse.ResultSet = FileNamesList.ToArray();
            }

            return objResponse;
        }
    }
}