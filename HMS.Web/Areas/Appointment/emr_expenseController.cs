using HMS.Entities.CustomModel;
using HMS.Entities.Enum;
using HMS.Entities.Models;
using HMS.Service.Services.Admin;
using HMS.Service.Services.Appointment;
using HMS.Service.Services.Employee;
using HMS.Service.Services.Items;
using HMS.Web.API.Common;
using HMS.Web.API.Filters;
using HMS.Web.API.Interface;
using Repository.Pattern.Infrastructure;
using Repository.Pattern.UnitOfWork;
using System;
using System.Collections.Generic;
using System.Data.Entity;
using System.Data.Entity.Infrastructure;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using System.Web;
using System.Web.Http;

namespace HMS.Web.API.Areas.Appointment.Controllers
{
    [JwtAuthentication]
    public class emr_expenseController : ApiController, IERPAPIInterface<emr_expense>, IDisposable
    {
        private readonly Iemr_expenseService _service;
        private readonly Iemr_medicineService _emr_medicineService;
        private readonly Iemr_appointment_mfService _emr_appointment_mfService;
        private readonly Iadm_user_companyService _adm_user_companyService;
        private readonly Iadm_role_mfService _adm_role_mfService;
        private readonly Iadm_user_tokenService _adm_user_tokenService;
        private readonly Isys_notification_alertService _sys_notification_alertService;
        private readonly Isys_drop_down_valueService _sys_drop_down_valueService;
        private readonly Iadm_userService _adm_userService;
        private readonly IUnitOfWorkAsync _unitOfWorkAsync;
        private readonly Iadm_companyService _adm_companyService;
        private readonly Iadm_user_sessionService _adm_user_sessionService;
        private readonly Ipr_employee_mfService _pr_employee_mfService;
        private readonly Ipur_vendorService _pur_vendorService;
        private readonly Iemr_patientService _emr_patientService;
        public emr_expenseController(IUnitOfWorkAsync unitOfWorkAsync, Iemr_medicineService emr_medicineService, Iadm_companyService adm_companyService, Iemr_expenseService service, Iadm_userService adm_userService, Iemr_appointment_mfService emr_appointment_mfService, Iadm_user_companyService adm_user_companyService,
            Iadm_role_mfService adm_role_mfService, Iadm_user_tokenService adm_user_tokenService, Isys_drop_down_valueService sys_drop_down_valueService,
            Iemr_patientService emr_patientService,Isys_notification_alertService sys_notification_alertService, Iadm_user_sessionService adm_user_sessionService, Ipr_employee_mfService pr_employee_mfService, Ipur_vendorService pur_vendorService)
        {
            _unitOfWorkAsync = unitOfWorkAsync;
            _service = service;
            _adm_companyService = adm_companyService;
            _sys_drop_down_valueService = sys_drop_down_valueService;
            _adm_user_companyService = adm_user_companyService;
            _adm_userService = adm_userService;
            _emr_appointment_mfService = emr_appointment_mfService;
            _adm_role_mfService = adm_role_mfService;
            _adm_user_tokenService = adm_user_tokenService;
            _emr_medicineService = emr_medicineService;
            _sys_notification_alertService = sys_notification_alertService;
            _adm_user_sessionService = adm_user_sessionService;
            _pr_employee_mfService = pr_employee_mfService;
            _pur_vendorService = pur_vendorService;
            _emr_patientService = emr_patientService;
        }
        private bool IsUserShiftOpen(decimal userID, decimal companyID, out string errorMessage)
        {
            errorMessage = string.Empty;

            var sessionOpen = _adm_user_sessionService.Queryable()
                .FirstOrDefault(a => a.UserId == userID
                                  && a.CompanyId == companyID
                                  && a.ShiftEndTime == null);

            if (sessionOpen == null)
            {
                errorMessage = "Please start your shift before performing this operation. The system will not work if your shift is not open.";
                return false;
            }

            return true;
        }

        [HttpPost]
        [HttpGet]
        [ActionName("Save")]
        public async Task<ResponseInfo> Save(emr_expense Model)
        {
            var objResponse = new ResponseInfo();
            try
            {
                if (!ModelState.IsValid)
                {
                    objResponse.IsSuccess = false;
                    objResponse.ErrorMessage = MessageStatement.BadRequest;
                    return objResponse;
                }
                decimal CompanyID = Request.CompanyID();
                decimal UserID = Request.LoginID();
                string errorMessage;
                if (!IsUserShiftOpen(UserID, CompanyID, out errorMessage))
                {
                    objResponse.IsSuccess = false;
                    objResponse.ErrorMessage = errorMessage;
                    return objResponse;
                }
                decimal ID = 1;
                if (_service.Queryable().Count() > 0)
                    ID = (_service.Queryable().Where(e => e.CompanyId == CompanyID).Max(x => (decimal?)x.ID) ?? 0) + 1;
                Model.ID = ID;
                Model.CategoryDropdownId = (int)sys_dropdown_mfEnum.CategoryDropdownId;
                Model.PaymentStatusDropdownId = (int)sys_dropdown_mfEnum.PaymentDropdownId;
                Model.PaymentMethodDropdownID = (int)sys_dropdown_mfEnum.PaymentMethodType;
                Model.CompanyId = CompanyID;
                Model.CreatedBy = UserID;
                Model.CreatedDate = Request.DateTimes();
                Model.ModifiedBy = UserID;
                Model.ModifiedDate = Request.DateTimes();
                Model.ObjectState = ObjectState.Added;
                _service.Insert(Model);
                try
                {
                    await _unitOfWorkAsync.SaveChangesAsync();
                    objResponse.Message = MessageStatement.Save;
                    objResponse.IsSuccess = true;
                    objResponse.ResultSet = new
                    {
                        Model = Model
                    };
                }
                catch (DbUpdateException)
                {
                    if (ModelExists(Model.ID.ToString()))
                    {
                        objResponse.IsSuccess = false;
                        objResponse.ErrorMessage = MessageStatement.Conflict;
                        return objResponse;
                    }
                    throw;
                }
            }
            catch (Exception ex)
            {
                objResponse.IsSuccess = false;
                objResponse.ErrorMessage = ex.Message;
                Logger.Trace.Error(ex);
            }
            return objResponse;
        }
        [HttpPut]
        [HttpGet]
        [ActionName("Update")]
        public async Task<ResponseInfo> Update(emr_expense Model)
        {
            var objResponse = new ResponseInfo();
            try
            {
                if (!ModelState.IsValid)
                {
                    objResponse.IsSuccess = false;
                    objResponse.ErrorMessage = MessageStatement.BadRequest;
                    return objResponse;
                }
                decimal CompanyID = Request.CompanyID();
                decimal UserID = Request.LoginID();
                string errorMessage;
                if (!IsUserShiftOpen(UserID, CompanyID, out errorMessage))
                {
                    objResponse.IsSuccess = false;
                    objResponse.ErrorMessage = errorMessage;
                    return objResponse;
                }
                Model.ModifiedBy = Request.LoginID();
                Model.ModifiedDate = Request.DateTimes();
                Model.ObjectState = ObjectState.Modified;
                _service.Update(Model);

                try
                {
                    await _unitOfWorkAsync.SaveChangesAsync();
                    objResponse.Message = MessageStatement.Update;
                    objResponse.IsSuccess = true;
                    objResponse.ResultSet = new
                    {
                        Model = Model
                    };
                }
                catch (DbUpdateException)
                {
                    if (!ModelExists(Model.ID.ToString()))
                    {
                        objResponse.IsSuccess = false;
                        objResponse.ErrorMessage = MessageStatement.NotFound;
                        return objResponse;
                    }
                    throw;
                }
            }
            catch (Exception ex)
            {
                objResponse.IsSuccess = false;
                objResponse.ErrorMessage = ex.Message;
                Logger.Trace.Error(ex);
            }
            return objResponse;
        }
        [HttpGet]
        [ActionName("GetRoles")]
        public ResponseInfo GetRoles()
        {
            var objResponse = new ResponseInfo();
            try
            {
                decimal CompanyID = Request.CompanyID();
                objResponse.ResultSet = _adm_role_mfService.Queryable().Where(x => x.CompanyID == CompanyID).ToList();
            }
            catch (Exception ex)
            {
                objResponse.IsSuccess = false;
                objResponse.ErrorMessage = ex.Message;
                Logger.Trace.Error(ex);
            }
            return objResponse;
        }
        [HttpGet]
        [ActionName("GetList")]
        public ResponseInfo GetList()
        {
            var objResponse = new ResponseInfo();
            try
            {
                decimal CompanyID = Request.CompanyID();
                var GenderType = _sys_drop_down_valueService.Queryable().Where(e => (e.CompanyID == null || e.CompanyID == CompanyID) && e.DropDownID == 2).ToList();
                objResponse.ResultSet = new
                {
                    GenderList = GenderType
                };
            }
            catch (Exception ex)
            {
                objResponse.IsSuccess = false;
                objResponse.ErrorMessage = ex.Message;
                Logger.Trace.Error(ex);
            }
            return objResponse;
        }
        private bool ModelExists(string key)
        {
            return _service.Query(e => e.ID.ToString() == key).Select().Any();
        }
        [HttpGet]
        [ActionName("GetById")]
        public ResponseInfo GetById(string Id)
        {
            var objResponse = new ResponseInfo();
            try
            {
                var CompanyID = Request.CompanyID();
                decimal UserID = Request.LoginID();
                var DoctorList = _emr_patientService.DoctorList(CompanyID, UserID);

                var result = _service.Queryable().Where(e => e.ID.ToString() == Id && e.CompanyId==CompanyID).FirstOrDefault();
                var employee = _pr_employee_mfService.Queryable().Where(a => a.CompanyID == CompanyID && a.ID == result.EmployeeId).FirstOrDefault();
                var vendor = _pur_vendorService.Queryable().Where(a => a.CompanyID == CompanyID && a.ID == result.VendorId).FirstOrDefault();
                result.EmployeeName = employee != null? $"{employee.FirstName} {employee.LastName}": string.Empty;
                result.VendorName = vendor != null? $"{vendor.FirstName} {vendor.LastName}": string.Empty;
                result.DoctorName = result.DoctorId == 0
                        ? ""
                        : DoctorList.DoctList
                            .FirstOrDefault(a => a.ID == result.DoctorId)?.Name ?? "";
                objResponse.IsSuccess = true;
                objResponse.ResultSet = new
                {
                    result = result
                };
            }
            catch (Exception ex)
            {
                objResponse.IsSuccess = false;
                objResponse.ErrorMessage = ex.Message;
                Logger.Trace.Error(ex);
            }
            return objResponse;
        }
        public ResponseInfo GetById(string Id, int NextPreviousIndex)
        {
            var objResponse = new ResponseInfo();
            try
            {
                var CompanyID = Request.CompanyID();
                objResponse.ResultSet = _service.Queryable().Where(e => e.ID.ToString() == Id && e.CompanyId == CompanyID).FirstOrDefault();
            }
            catch (Exception ex)
            {
                objResponse.IsSuccess = false;
                objResponse.ErrorMessage = ex.Message;
                Logger.Trace.Error(ex);
            }
            return objResponse;
        }
        [HttpGet]
        [ActionName("Pagination")]
        public PaginationResult Pagination(int CurrentPageNo, int RecordPerPage, string VisibleColumnInfo, string SortName, string SortOrder, string SearchText, bool IgnorePaging = false)
        {
            var objResult = new PaginationResult();
            try
            {
                decimal CompanyID = Request.CompanyID();
                objResult = _service.Pagination(CompanyID, CurrentPageNo, RecordPerPage, VisibleColumnInfo, SortName, SortOrder, SearchText, IgnorePaging);
            }
            catch (Exception ex)
            {
                Logger.Trace.Error(ex);
            }
            return objResult;
        }
        [HttpGet]
        [ActionName("ExportData")]
        public ResponseInfo ExportData(int ExportType, int CurrentPageNo, int RecordPerPage, string VisibleColumnInfo, string SortName, string SortOrder, string SearchText)
        {
            var objResponse = new ResponseInfo();
            try
            {
                var ObjList = Pagination(0, 0, VisibleColumnInfo, SortName, SortOrder, SearchText, true);
                objResponse.FilePath = Documents.ExportWithType(ExportType, VisibleColumnInfo, ObjList.DataList);

            }
            catch (Exception ex)
            {
                objResponse.IsSuccess = false;
                objResponse.ErrorMessage = ex.Message;
                Logger.Trace.Error(ex);
            }
            return objResponse;
        }

        [HttpGet]
        [ActionName("Delete")]
        public async Task<ResponseInfo> Delete(string Id)
        {
            var objResponse = new ResponseInfo();
            try
            {
                decimal CompanyID = Request.CompanyID();
                decimal ID = Convert.ToDecimal(Id);
                decimal UserID = Request.LoginID();
                string errorMessage;
                if (!IsUserShiftOpen(UserID, CompanyID, out errorMessage))
                {
                    objResponse.IsSuccess = false;
                    objResponse.ErrorMessage = errorMessage;
                    return objResponse;
                }
                emr_expense model = _service.Queryable().Where(e => e.CompanyId == CompanyID && e.ID == ID).FirstOrDefault();

                if (model == null)
                {
                    objResponse.IsSuccess = false;
                    objResponse.ErrorMessage = MessageStatement.NotFound;
                    return objResponse;
                }


                model.ObjectState = ObjectState.Deleted;
                _service.Delete(model);
                await _unitOfWorkAsync.SaveChangesAsync();
                objResponse.Message = MessageStatement.Delete;
            }
            catch (Exception ex)
            {
                string Message = "";
                objResponse.IsSuccess = false;

                if (ex.InnerException == null)
                    Message = ex.Message;
                else if (ex.InnerException.InnerException == null)
                    Message = ex.InnerException.Message;
                else
                    Message = ex.InnerException.InnerException.Message;

                if (Message.Contains("The DELETE statement conflicted with the REFERENCE constraint"))
                    Message = MessageStatement.RelationExists;

                objResponse.ErrorMessage = Message;
                Logger.Trace.Error(ex);
            }
            return objResponse;
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing)
            {
                _unitOfWorkAsync.Dispose();
            }
            base.Dispose(disposing);
        }
        [HttpGet]
        [ActionName("Load")]
        public ResponseInfo Load()
        {

            var objResponse = new ResponseInfo();
            try
            {
                decimal CompanyID = Request.CompanyID();
                var dropDownIds = new[] { 18, 19, 41 };
                var allDropDownValues = _sys_drop_down_valueService.Queryable()
    .Where(x => dropDownIds.Contains(x.DropDownID)
                && (x.CompanyID == CompanyID || x.CompanyID == null)).Select(z => new
                {
                    z.ID,
                    z.Value,
                    z.DropDownID,
                })
    .ToList();



                var categoryList = allDropDownValues.Where(e => e.DropDownID == 18).ToList();
                var PaymentMethodList = allDropDownValues.Where(e => e.DropDownID == 19).ToList();
                var PaymentList = allDropDownValues.Where(e => e.DropDownID == 41).ToList();
                var CompanyList = _adm_companyService.Queryable().Where(a => a.ID == CompanyID).Select(a => new { ID = a.ID, CompanyName = a.CompanyName }).ToList();
                objResponse.ResultSet = new
                {
                    categoryList = categoryList,
                    PaymentMethodList = PaymentMethodList,
                    CompanyList = CompanyList,
                    PaymentList = PaymentList,
                };
            }
            catch (Exception ex)
            {
                objResponse.IsSuccess = false;
                objResponse.ErrorMessage = ex.Message;
                Logger.Trace.Error(ex);
            }
            return objResponse;
        }
        [HttpPost]
        [HttpGet]
        [ActionName("searchEmployee")]
        public async Task<ResponseInfo> searchEmployee(string term)
        {
            var objResponse = new ResponseInfo();
            try
            {
                decimal CompanyID = Request.CompanyID();
                decimal UserID = Request.LoginID();
                var empInfo = _pr_employee_mfService.Queryable().Where(a => a.CompanyID == CompanyID &&
                (a.FirstName.Contains(term) || a.LastName.Contains(term))).Select(z => new
                {
                    value = z.ID,
                    label = z.FirstName + " " + z.LastName
                }).ToList();
                objResponse.ResultSet = new
                {
                    empInfo = empInfo
                };
            }
            catch (Exception ex)
            {
                objResponse.IsSuccess = false;
                objResponse.ErrorMessage = ex.Message;
                Logger.Trace.Error(ex);
            }
            return objResponse;
        }
        [HttpPost]
        [HttpGet]
        [ActionName("searchVendor")]
        public async Task<ResponseInfo> searchVendor(string term)
        {
            var objResponse = new ResponseInfo();
            try
            {
                decimal CompanyID = Request.CompanyID();
                decimal UserID = Request.LoginID();
                var empInfo = _pur_vendorService.Queryable().Where(a => a.CompanyID == CompanyID &&
                (a.FirstName.Contains(term) || a.LastName.Contains(term))).Select(z => new
                {
                    value = z.ID,
                    label = z.FirstName + " " + z.LastName
                }).ToList();
                objResponse.ResultSet = new
                {
                    empInfo = empInfo
                };
            }
            catch (Exception ex)
            {
                objResponse.IsSuccess = false;
                objResponse.ErrorMessage = ex.Message;
                Logger.Trace.Error(ex);
            }
            return objResponse;
        }
        // Figures shown at the top of the Expense page. Status 61 is paid, as in the list's "Due" filter.
        private object ExpenseFigures(decimal CompanyID)
        {
            DateTime today = Request.DateTimes().Date;
            DateTime month = today.AddDays(1 - today.Day), nextMonth = month.AddMonths(1);
            var expenses = _service.Queryable().Where(e => e.CompanyId == CompanyID);
            decimal total = expenses.Sum(e => (decimal?)e.Amount) ?? 0;
            decimal paid = expenses.Where(e => e.PaymentStatusId == 61).Sum(e => (decimal?)e.Amount) ?? 0;
            return new
            {
                Total = total,
                Paid = paid,
                Due = total - paid,
                ThisMonth = expenses.Where(e => e.Date >= month && e.Date < nextMonth).Sum(e => (decimal?)e.Amount) ?? 0
            };
        }
        [HttpGet]
        [ActionName("PaginationWithParm")]
        public PaginationResult PaginationWithParm(int CurrentPageNo, int RecordPerPage, string VisibleColumnInfo, string SortName, string SortOrder, string SearchText, string FilterID, bool IgnorePaging = false)
        {
            var objResult = new PaginationResult();
            try
            {
                decimal CompanyID = Request.CompanyID();
                objResult = _service.PaginationWithParm(CompanyID, CurrentPageNo, RecordPerPage, VisibleColumnInfo, SortName, SortOrder, SearchText, FilterID, IgnorePaging);
                objResult.OtherData2Model = ExpenseFigures(CompanyID);
                var categoryList = _sys_drop_down_valueService.Queryable().Where(e => (e.CompanyID == null || e.CompanyID == CompanyID) && e.DropDownID == 18).Select(z => new
                {
                    z.ID,
                    z.Value,
                }).ToList();
                objResult.OtherDataModel = categoryList;

            }
            catch (Exception ex)
            {
                Logger.Trace.Error(ex);
            }
            return objResult;
        }

    }
}
