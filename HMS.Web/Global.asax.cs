using System.Web.Http;
using System.Web.Mvc;
using System.Web.Optimization;
using System.Web.Routing;

namespace HMS.Web.API
{
    public class WebApiApplication : System.Web.HttpApplication
    {
        private static readonly log4net.ILog Trace = log4net.LogManager.GetLogger(System.Reflection.MethodBase.GetCurrentMethod().DeclaringType);
        protected void Application_Start()
        {
            AreaRegistration.RegisterAllAreas();
            GlobalConfiguration.Configure(WebApiConfig.Register);
            FilterConfig.RegisterGlobalFilters(GlobalFilters.Filters);
            RouteConfig.RegisterRoutes(RouteTable.Routes);
            BundleConfig.RegisterBundles(BundleTable.Bundles);
            Logger.Trace = Trace;
            log4net.Config.XmlConfigurator.Configure();

            HttpConfiguration config = GlobalConfiguration.Configuration;
            config.Formatters.JsonFormatter.SerializerSettings.ReferenceLoopHandling = Newtonsoft.Json.ReferenceLoopHandling.Ignore;
            SqlServerTypes.Utilities.LoadNativeAssemblies(Server.MapPath("~/bin"));

            // Build the EF model (~140 entities) in the background at startup so the
            // first login after an app-pool start/recycle does not pay for it.
            System.Threading.Tasks.Task.Run(() =>
            {
                try
                {
                    using (var db = new HMS.Entities.Models.HMSContext())
                    {
                        System.Linq.Enumerable.FirstOrDefault(
                            System.Linq.Queryable.Select(db.Set<HMS.Entities.Models.adm_user_mf>(), u => u.ID));
                    }
                }
                catch (System.Exception ex)
                {
                    Logger.Trace.Error(ex);
                }
            });
            
        }
    }
}
