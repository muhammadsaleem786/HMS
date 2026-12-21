using System;
using System.Collections;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Reflection;
using System.Web;
using System.Web.Caching;
using System.Web.Http;
using System.Web.Http.Controllers;
using System.Web.Http.Filters;
using HMS.Entities.Models;
using HMS.Service.Services.Admin;
using HMS.Web.API.Common;

namespace HMS.Web.API.Filters
{
    /// <summary>
    /// The browser says which clinic it works for in the CompanyID header. This checks that the logged-in user
    /// belongs to that clinic; only then does Request.CompanyID() return it.
    /// </summary>
    public class CompanyAccessAttribute : AuthorizationFilterAttribute
    {
        private const int CacheSeconds = 60;

        public override void OnAuthorization(HttpActionContext actionContext)
        {
            var request = actionContext.Request;
            int userId = request.LoginID();
            int companyId = request.RequestedCompanyID();
            if (userId == 0 || companyId == 0) return;

            if (IsMember(request, userId, companyId))
                request.SetCompanyID(companyId);
            else if (!IsAnonymous(actionContext))
                actionContext.Response = Refuse(request);
        }

        internal static bool IsAnonymous(HttpActionContext actionContext)
        {
            return actionContext.ActionDescriptor.GetCustomAttributes<AllowAnonymousAttribute>().Any()
                || actionContext.ControllerContext.ControllerDescriptor.GetCustomAttributes<AllowAnonymousAttribute>().Any();
        }

        internal static HttpResponseMessage Refuse(HttpRequestMessage request)
        {
            return request.CreateErrorResponse(HttpStatusCode.Forbidden, "You do not have access to this clinic.");
        }

        private static bool IsMember(HttpRequestMessage request, int userId, int companyId)
        {
            string key = "CompanyAccess:" + userId + ":" + companyId;
            if (HttpRuntime.Cache[key] != null) return true;

            var service = (Iadm_user_companyService)request.GetDependencyScope().GetService(typeof(Iadm_user_companyService));
            if (!service.Queryable().Any(c => c.UserID == userId && c.CompanyID == companyId)) return false;

            HttpRuntime.Cache.Insert(key, true, null, DateTime.UtcNow.AddSeconds(CacheSeconds), Cache.NoSlidingExpiration);
            return true;
        }
    }

    /// <summary>
    /// Records carry the clinic they belong to and it is part of their key, so a changed CompanyID in the sent data
    /// would reach another clinic's record. Refuses a request whose data names a clinic other than the checked one.
    /// </summary>
    public class CompanyDataAttribute : ActionFilterAttribute
    {
        public override void OnActionExecuting(HttpActionContext actionContext)
        {
            if (actionContext.Request.LoginID() == 0 || CompanyAccessAttribute.IsAnonymous(actionContext)) return;

            int companyId = actionContext.Request.CompanyID();
            foreach (var argument in actionContext.ActionArguments)
            {
                bool isOther = IsCompanyName(argument.Key)
                    ? IsOther(argument.Value, companyId)
                    : HasOther(argument.Value, companyId, true);
                if (!isOther) continue;

                actionContext.Response = CompanyAccessAttribute.Refuse(actionContext.Request);
                return;
            }
        }

        private static bool HasOther(object value, int companyId, bool withLists)
        {
            if (value == null || value is string) return false;

            var list = value as IEnumerable;
            if (list != null)
                return list.Cast<object>().Any(item => HasOther(item, companyId, false));

            var type = value.GetType();
            if (type.Namespace == null || !type.Namespace.StartsWith("HMS.", StringComparison.Ordinal)) return false;
            // The user pages check these two themselves: a user can belong to more than one clinic
            if (value is adm_user_company || value is user_payment) return false;

            foreach (var property in type.GetProperties(BindingFlags.Public | BindingFlags.Instance))
            {
                if (!property.CanRead || property.GetIndexParameters().Length > 0) continue;

                bool isCompany = value is adm_company ? property.Name == "ID" : IsCompanyName(property.Name);
                if (isCompany && IsOther(property.GetValue(value), companyId)) return true;

                if (withLists && property.PropertyType != typeof(string) && typeof(IEnumerable).IsAssignableFrom(property.PropertyType)
                    && HasOther(property.GetValue(value), companyId, false)) return true;
            }
            return false;
        }

        private static bool IsCompanyName(string name)
        {
            return string.Equals(name, "CompanyID", StringComparison.OrdinalIgnoreCase);
        }

        private static bool IsOther(object value, int companyId)
        {
            decimal id;
            return value != null && decimal.TryParse(value.ToString(), out id) && id != 0 && id != companyId;
        }
    }
}
