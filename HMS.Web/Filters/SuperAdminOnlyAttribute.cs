using System;
using System.Configuration;
using System.Data.SqlClient;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Web.Http.Controllers;
using System.Web.Http.Filters;

namespace HMS.Web.API.Filters
{
    /// <summary>
    /// Restricts platform-wide actions (all subscribers, payments, subscription expiry) to the
    /// accounts listed in the "SuperAdminEmails" app setting (comma separated).
    /// If the setting is missing, nobody is allowed.
    /// </summary>
    public class SuperAdminOnlyAttribute : ActionFilterAttribute
    {
        public override void OnActionExecuting(HttpActionContext actionContext)
        {
            if (!IsSuperAdmin(actionContext))
            {
                actionContext.Response = actionContext.Request.CreateErrorResponse(
                    HttpStatusCode.Forbidden, "This action is restricted to platform administrators.");
            }
        }

        private static bool IsSuperAdmin(HttpActionContext actionContext)
        {
            var principal = actionContext.RequestContext.Principal;
            if (principal == null || principal.Identity == null || !principal.Identity.IsAuthenticated)
                return false;

            decimal userId;
            if (!decimal.TryParse(principal.Identity.Name, out userId))
                return false;

            var allowed = (ConfigurationManager.AppSettings["SuperAdminEmails"] ?? "")
                .Split(new[] { ',', ';' }, StringSplitOptions.RemoveEmptyEntries)
                .Select(e => e.Trim())
                .Where(e => e.Length > 0)
                .ToList();
            if (allowed.Count == 0)
                return false;

            string email;
            var connectionString = ConfigurationManager.ConnectionStrings["HMSContext"].ConnectionString;
            using (var connection = new SqlConnection(connectionString))
            using (var command = new SqlCommand("SELECT Email FROM adm_user_mf WHERE ID = @ID", connection))
            {
                command.Parameters.AddWithValue("@ID", userId);
                connection.Open();
                email = command.ExecuteScalar() as string;
            }

            return !string.IsNullOrEmpty(email)
                && allowed.Any(a => string.Equals(a, email.Trim(), StringComparison.OrdinalIgnoreCase));
        }
    }
}
