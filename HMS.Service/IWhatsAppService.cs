using System.Threading.Tasks;

namespace HMS.Service
{
    public interface IWhatsAppService
    {
        /// <summary>Sends any text to a phone. Returns null when WhatsApp accepted it, otherwise the reason.</summary>
        Task<string> SendAppointmentMessage(WhatsAppMessage message, string phoneNumberId, string accessToken);
    }

    public class WhatsAppMessage
    {
        public string PhoneNumber { get; set; }
        public string Text { get; set; }
        public string ClinicName { get; set; }
        public string PatientName { get; set; }
        public string DoctorName { get; set; }
        public string Date { get; set; }
        public string Time { get; set; }
    }
}
