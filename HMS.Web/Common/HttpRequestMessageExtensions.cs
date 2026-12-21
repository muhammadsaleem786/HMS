using System;
using System.Collections.Generic;
using System.Linq;
using System.Net.Http;
using System.Web;
using HMS.Web.API.Filters;

namespace HMS.Web.API.Common
{
    public static class HttpRequestMessageExtensions
    {
        private const string CompanyKey = "HMS.CompanyID";

        /// <summary>The clinic of this request, after CompanyAccessAttribute checked that the user belongs to it. 0 without a login.</summary>
        public static int CompanyID(this HttpRequestMessage request)
        {
            object companyId;
            return request.Properties.TryGetValue(CompanyKey, out companyId) ? (int)companyId : 0;
        }

        internal static void SetCompanyID(this HttpRequestMessage request, int companyId)
        {
            request.Properties[CompanyKey] = companyId;
        }

        /// <summary>The clinic the browser asks for. Not checked: use CompanyID() everywhere else.</summary>
        internal static int RequestedCompanyID(this HttpRequestMessage request)
        {
            IEnumerable<string> HeaderValues;
            int companyId;
            return request.Headers.TryGetValues("CompanyID", out HeaderValues) && int.TryParse(HeaderValues.FirstOrDefault(), out companyId) ? companyId : 0;
        }

        public static int RetailPointID(this HttpRequestMessage request)
        {
            IEnumerable<string> HeaderValues;

            if (request.Headers.TryGetValues("RetailPointID", out HeaderValues))
                return Convert.ToInt32(HeaderValues.FirstOrDefault());

            return 0;
        }
        /// <summary>The logged-in user, from the login token and never from what the browser says. 0 without a login.</summary>
        public static int LoginID(this HttpRequestMessage request)
        {
            var identity = request.GetRequestContext()?.Principal?.Identity;
            int userId;
            return identity != null && identity.IsAuthenticated && identity.AuthenticationType == JwtAuthenticationAttribute.Scheme
                && int.TryParse(identity.Name, out userId) ? userId : 0;
        }
        public static string PortalType(this HttpRequestMessage request)
        {
            IEnumerable<string> HeaderValues;
            if (request.Headers.TryGetValues("PortalType", out HeaderValues))
                return Convert.ToString(HeaderValues.FirstOrDefault());
            return "";
        }
        public static int ReferenceID(this HttpRequestMessage request)
        {
            IEnumerable<string> HeaderValues;

            if (request.Headers.TryGetValues("ReferenceID", out HeaderValues))
                return Convert.ToInt32(HeaderValues.FirstOrDefault());

            return 0;
        }

        public static string MachineName(this HttpRequestMessage request)
        {
            return HttpContext.Current.Server.MachineName;
        }

        public static DateTime DateTimes(this HttpRequestMessage request)
        {
            return DateTime.Now;
        }
        public static T GetHeaderValue<T>(this HttpRequestMessage request, string HeaderKey)
        {
            IEnumerable<string> HeaderValues;

            if (request.Headers.TryGetValues(HeaderKey, out HeaderValues))
                return (T)Convert.ChangeType(HeaderValues.FirstOrDefault(), typeof(T));
            return default(T);
        }
    }
}