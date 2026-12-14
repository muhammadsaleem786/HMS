using System;
using System.Collections.Generic;
using System.Configuration;
using System.Data.SqlClient;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Runtime.Caching;
using System.Web.Http.Controllers;
using System.Web.Http.Filters;

namespace HMS.Web.API.Filters
{
    /// <summary>
    /// Controllers read the tenant (CompanyID) and the acting user (UserID) from request headers.
    /// Headers are set by the client, so on every authenticated request this filter checks that
    /// UserID matches the user in the JWT and that CompanyID is one the user belongs to.
    /// Anonymous requests (no authenticated principal) are left untouched.
    /// </summary>
    public class TenantHeaderValidationAttribute : ActionFilterAttribute
    {
        private static readonly MemoryCache Cache = MemoryCache.Default;
        private static readonly TimeSpan CacheDuration = TimeSpan.FromMinutes(10);

        public override void OnActionExecuting(HttpActionContext actionContext)
        {
            var principal = actionContext.RequestContext.Principal;
            if (principal == null || principal.Identity == null || !principal.Identity.IsAuthenticated)
                return;

            decimal tokenUserId;
            if (!decimal.TryParse(principal.Identity.Name, out tokenUserId))
                return; // token not issued for a user ID (e.g. external integrations)

            var request = actionContext.Request;

            decimal headerUserId;
            if (TryGetHeader(request, "UserID", out headerUserId) && headerUserId != 0 && headerUserId != tokenUserId)
            {
                Reject(actionContext);
                return;
            }

            decimal headerCompanyId;
            if (TryGetHeader(request, "CompanyID", out headerCompanyId) && headerCompanyId != 0)
            {
                if (!UserHasCompany(tokenUserId, headerCompanyId))
                    Reject(actionContext);
            }
        }

        private static bool TryGetHeader(HttpRequestMessage request, string name, out decimal value)
        {
            value = 0;
            IEnumerable<string> values;
            if (!request.Headers.TryGetValues(name, out values))
                return false;
            return decimal.TryParse(values.FirstOrDefault(), out value);
        }

        private static bool UserHasCompany(decimal userId, decimal companyId)
        {
            string key = "tenant-companies:" + userId;
            var companies = Cache.Get(key) as HashSet<decimal>;
            if (companies != null && companies.Contains(companyId))
                return true;

            // Cache miss or unknown company (e.g. company just created): reload once from the database.
            companies = LoadCompanies(userId);
            Cache.Set(key, companies, DateTimeOffset.UtcNow.Add(CacheDuration));
            return companies.Contains(companyId);
        }

        private static HashSet<decimal> LoadCompanies(decimal userId)
        {
            var result = new HashSet<decimal>();
            var connectionString = ConfigurationManager.ConnectionStrings["HMSContext"].ConnectionString;
            using (var connection = new SqlConnection(connectionString))
            using (var command = new SqlCommand("SELECT CompanyID FROM adm_user_company WHERE UserID = @UserID", connection))
            {
                command.Parameters.AddWithValue("@UserID", userId);
                connection.Open();
                using (var reader = command.ExecuteReader())
                {
                    while (reader.Read())
                        result.Add(Convert.ToDecimal(reader[0]));
                }
            }
            return result;
        }

        private static void Reject(HttpActionContext actionContext)
        {
            actionContext.Response = actionContext.Request.CreateErrorResponse(
                HttpStatusCode.Forbidden, "You do not have access to this company.");
        }
    }
}
