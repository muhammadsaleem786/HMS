using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using System;
using System.Linq;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;

namespace HMS.Service
{
    public class WhatsAppService : IWhatsAppService
    {
        // WhatsApp only lets a business start a chat with a template that Meta has approved.
        // This one carries any text: {{1}} is the clinic, {{2}} is the text.
        public const string TextTemplate = "clinic_message";
        // Used while Meta has not approved the TextTemplate yet: patient, doctor (clinic), date, time
        public const string AppointmentTemplate = "appointment_confirmation";

        private const int TemplateNotFound = 132001;
        private const int MaxTextLength = 900;
        private static readonly HttpClient Http = new HttpClient { Timeout = TimeSpan.FromSeconds(10) };

        public async Task<string> SendAppointmentMessage(WhatsAppMessage message, string phoneNumberId, string accessToken)
        {
            try
            {
                string phone = InternationalNumber(message.PhoneNumber);
                if (phone == null) return "the patient has no valid mobile number.";
                if (string.IsNullOrWhiteSpace(phoneNumberId) || string.IsNullOrWhiteSpace(accessToken))
                    return "the WhatsApp settings are not complete.";

                JToken error = null;
                if (!string.IsNullOrWhiteSpace(message.Text))
                {
                    error = await Send(phone, TextTemplate, phoneNumberId, accessToken, message.ClinicName, message.Text);
                    if (error == null) return null;
                }
                if (error == null || (int?)error["code"] == TemplateNotFound)
                    error = await Send(phone, AppointmentTemplate, phoneNumberId, accessToken,
                        message.PatientName, message.DoctorName + " (" + message.ClinicName + ")", message.Date, message.Time);
                return error == null ? null : (string)error["message"];
            }
            catch (TaskCanceledException)
            {
                return "WhatsApp did not answer in time.";
            }
            catch (Exception ex)
            {
                return ex.GetBaseException().Message;
            }
        }

        /// <summary>0300 1234567, +92 300 1234567 and 00923001234567 all become 923001234567.</summary>
        public static string InternationalNumber(string mobile)
        {
            string digits = Regex.Replace(mobile ?? "", "[^0-9]", "");
            if (digits.StartsWith("00")) digits = digits.Substring(2);
            else if (digits.StartsWith("0")) digits = "92" + digits.Substring(1);
            else if (digits.Length == 10 && digits.StartsWith("3")) digits = "92" + digits;
            return digits.Length >= 10 && digits.Length <= 15 ? digits : null;
        }

        private async Task<JToken> Send(string phone, string template, string phoneNumberId, string accessToken, params string[] values)
        {
            string json = JsonConvert.SerializeObject(new
            {
                messaging_product = "whatsapp",
                to = phone,
                type = "template",
                template = new
                {
                    name = template,
                    language = new { code = "en_US" },
                    components = new[]
                    {
                        new { type = "body", parameters = values.Select(v => new { type = "text", text = Clean(v) }).ToArray() }
                    }
                }
            });
            return await Post("https://graph.facebook.com/v23.0/" + phoneNumberId.Trim() + "/messages", json, accessToken.Trim());
        }

        // WhatsApp refuses empty values, new lines, tabs and long rows of spaces inside a template
        private static string Clean(string value)
        {
            string text = Regex.Replace(value ?? "", @"\s+", " ").Trim();
            if (text.Length == 0) return "-";
            return text.Length <= MaxTextLength ? text : text.Substring(0, MaxTextLength - 3) + "...";
        }

        /// <summary>Returns null on success, otherwise WhatsApp's error with its code and message.</summary>
        protected virtual async Task<JToken> Post(string url, string json, string accessToken)
        {
            using (var request = new HttpRequestMessage(HttpMethod.Post, url))
            {
                request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
                request.Content = new StringContent(json, Encoding.UTF8, "application/json");
                using (var response = await Http.SendAsync(request))
                {
                    if (response.IsSuccessStatusCode) return null;
                    string result = await response.Content.ReadAsStringAsync();
                    JToken error = null;
                    try { error = JObject.Parse(result)["error"]; }
                    catch (JsonException) { }
                    return error ?? new JObject(new JProperty("message", "WhatsApp error " + (int)response.StatusCode));
                }
            }
        }
    }
}
