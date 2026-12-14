using System.Linq;
using System.Net.Http.Headers;
using System.Web.Http;
using System.Web.Http.Cors;

namespace HMS.Web.API
{
    public static class WebApiConfig
    {
        public static void Register(HttpConfiguration config)
        {
            // Web API configuration and services
            var core = new EnableCorsAttribute("*", "*", "*");

            // Web API configuration and services
            config.Filters.Add(new AuthorizeAttribute());
            config.Filters.Add(new Filters.TenantHeaderValidationAttribute());

            // gzip/deflate JSON responses for clients that accept it
            config.MessageHandlers.Add(new Filters.CompressionHandler());

            // Web API routes
            config.MapHttpAttributeRoutes();

            config.Routes.MapHttpRoute(
                name: "DefaultApi",
                routeTemplate: "api/{controller}/{id}",
                defaults: new { id = RouteParameter.Optional }
            );

            config.Routes.MapHttpRoute(
                name: "DefaultAreaApi",
                routeTemplate: "api/{area}/{controller}/{action}/{id}",
                defaults: new { id = RouteParameter.Optional }
            );

            var appXmlType = config.Formatters.XmlFormatter.SupportedMediaTypes.FirstOrDefault(t => t.MediaType == "application/xml");
            config.Formatters.XmlFormatter.SupportedMediaTypes.Remove(appXmlType);

            core.SupportsCredentials = true;
            ///core = new EnableCorsAttribute("https://easyhms.com", "*", "*");
            config.EnableCors(core);
        }
    }
}
