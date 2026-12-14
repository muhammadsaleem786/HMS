using HMS.Entities.CustomModel;
using HMS.Entities.Enum;
using HMS.Entities.Models;
using HMS.Service;
using HMS.Service.Services.Admin;
using HMS.Service.Services.Appointment;
using HMS.Service.Services.Items;
using HMS.Web.API.Common;
using HMS.Web.API.Filters;
using HMS.Web.API.Interface;
using NPOI.XSSF.UserModel;
using Repository.Pattern.Infrastructure;
using Repository.Pattern.UnitOfWork;
using Service.Pattern;
using System;
using System.Collections;
using System.Collections.Generic;
using System.Data;
using System.Data.Entity;
using System.Data.Entity.Infrastructure;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Web;
using System.Web.Http;
using static iTextSharp.text.pdf.AcroFields;

namespace HMS.Web.API.Areas.Admin.Controllers
{
    [JwtAuthentication]
    public class pur_sale_mfController : ApiController, IERPAPIInterface<pur_sale_mf>, IDisposable
    {
        private readonly IStoredProcedureService _procedureService;
        private readonly Isys_drop_down_valueService _sys_drop_down_valueService;
        private readonly IUnitOfWorkAsync _unitOfWorkAsync;
        private readonly Ipur_sale_mfService _service;
        private readonly Ipur_sale_hold_mfService _pur_sale_hold_mfService;
        private readonly Ipur_sale_hold_dtService _pur_sale_hold_dtService;
        private readonly Iemr_incomeService _emr_incomeService;
        private readonly Ipur_sale_dtService _pur_sale_dtService;
        private readonly Iadm_companyService _adm_companyService;
        private readonly Ipur_vendorService _pur_vendorService;
        private readonly Iadm_itemService _adm_itemService;
        private readonly Iadm_userService _adm_userService;
        private readonly Iinv_stockService _inv_stockService;
        private readonly Iemr_patientService _emr_patientService;
        private readonly Iadm_user_companyService _adm_user_companyService;
        private readonly Iadm_item_logService _adm_item_logService;
        private readonly Iemr_medicineService _emr_medicineService;
        private readonly Iadm_user_sessionService _adm_user_sessionService;
        private readonly Iemr_prescription_mfService _emr_prescription_mfService;

        public pur_sale_mfController(IUnitOfWorkAsync unitOfWorkAsync,
         Ipur_sale_mfService Service,
         Ipur_sale_dtService pur_sale_dtService,
         Isys_drop_down_valueService sys_drop_down_valueService,
         Iadm_itemService adm_itemService,
         Iadm_userService adm_userService,
         Iemr_incomeService emr_incomeService,
         Ipur_vendorService pur_vendorService,
         Iadm_user_companyService adm_user_companyService,
         Iinv_stockService inv_stockService,
         Iemr_patientService emr_patientService,
         Iadm_item_logService adm_item_logService,
         Ipur_sale_hold_mfService pur_sale_hold_mfService,
        Ipur_sale_hold_dtService pur_sale_hold_dtService,
        Iemr_medicineService emr_medicineService,
        Iadm_user_sessionService adm_user_sessionService,

        IStoredProcedureService ProcedureService, Iadm_role_dtService adm_role_dtService, Iadm_companyService adm_companyService, Iemr_prescription_mfService emr_prescription_mfService)
        {
            _unitOfWorkAsync = unitOfWorkAsync;
            _sys_drop_down_valueService = sys_drop_down_valueService;
            _procedureService = ProcedureService;
            _pur_vendorService = pur_vendorService;
            _service = Service;
            _pur_sale_hold_mfService = pur_sale_hold_mfService;
            _pur_sale_hold_dtService = pur_sale_hold_dtService;
            _emr_incomeService = emr_incomeService;
            _pur_sale_dtService = pur_sale_dtService;
            _adm_companyService = adm_companyService;
            _adm_itemService = adm_itemService;
            _adm_userService = adm_userService;
            _adm_user_companyService = adm_user_companyService;
            _inv_stockService = inv_stockService;
            _emr_patientService = emr_patientService;
            _adm_item_logService = adm_item_logService;
            _emr_medicineService = emr_medicineService;
            _adm_user_sessionService = adm_user_sessionService;
            _emr_prescription_mfService = emr_prescription_mfService;
        }

        [HttpGet]
        [ActionName("Load")]
        public ResponseInfo Load()
        {
            var objResponse = new ResponseInfo();
            try
            {
                var CompanyID = Request.CompanyID();

                var Companylist = _adm_companyService.Queryable().Where(a => a.ID == CompanyID).Select(a => new { a.Email, a.ID }).ToList();

                objResponse.ResultSet = new
                {
                    Companylist = Companylist,
                };
                objResponse.IsSuccess = true;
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
        [ActionName("LoadDropdown")]
        public ResponseInfo LoadDropdown(string DropdownIds)
        {
            var objResponse = new ResponseInfo();
            try
            {
                var CompanyID = Request.CompanyID();
                List<sys_drop_down_value> dropdownValues = new List<sys_drop_down_value>();
                var Ids = DropdownIds.Split(',').Select(s => int.Parse(s)).ToArray();
                dropdownValues = _sys_drop_down_valueService.Queryable().Where(e => (e.CompanyID == null || e.CompanyID == CompanyID) && Ids.Contains(e.DropDownID)).ToList();
                var PatientInfo = _emr_patientService.Queryable().Where(a => a.CompanyId == CompanyID && (a.PatientName.Contains("Walk In")))
                .Select(z => new
                {
                    value = z.ID,
                    label = z.PatientName + " " + (z.Mobile),
                    Phone = z.Mobile,
                    CNIC = z.CNIC,
                    Age = z.Age,
                    Gender = z.Gender,
                }).FirstOrDefault();
                var companyInfo = _adm_companyService.Queryable().Where(a => a.ID == CompanyID).Select(z => new
                {
                    CompanyAddress1 = z.CompanyAddress1,
                    CompanyAddress2 = z.CompanyAddress2,
                    CompanyName = z.CompanyName,
                    Province = z.Province,
                    PostalCode = z.PostalCode,
                    FaxFax = z.Fax,
                    Phone = z.Phone,
                    Email = z.Email,
                    Website = z.Website,
                    CompanyLogo = z.IsPharmacy == true ? z.CompanyLogo : null,
                    PharmacyLogo = z.IsPharmacy == true ? z.PharmacyLogo : null,
                    PharmacyName = z.IsPharmacy == true ? z.PharmacyName : null,
                    InvoiceNote = z.IsPharmacy == true ? z.InvoiceNote : null,
                    IsPOSCategory = z.IsPOSCategory,
                }).FirstOrDefault();
                if (dropdownValues != null)
                {
                    objResponse.ResultSet = new
                    {
                        dropdownValues = dropdownValues,
                        PatientInfo = PatientInfo,
                        companyInfo = companyInfo,
                    };
                    objResponse.IsSuccess = true;
                }
                else
                {
                    objResponse.IsSuccess = false;
                    objResponse.ErrorMessage = "Email does not exist";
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
        [HttpPost]
        [HttpGet]
        [ActionName("searchByName")]
        public async Task<ResponseInfo> searchByName(string term)
        {
            var objResponse = new ResponseInfo();
            try
            {
                decimal CompanyID = Request.CompanyID();
                decimal UserID = Request.LoginID();
                var ItemInfo = _adm_itemService.Queryable().Where(a => a.CompanyId == CompanyID && (a.Name.Contains(term))).Include(a => a.inv_stock).Select(z => new
                {
                    value = z.ID,
                    label = z.Name,
                    SalePrice = z.SalePrice,
                    CostPrice = z.CostPrice,
                    Type = z.ItemTypeId,
                    TypeValue = z.sys_drop_down_value2.Value,
                    CategoryId = z.CategoryID,
                    stock = z.inv_stock.Any() ? z.inv_stock.Sum(a => a.Quantity) : 0,
                    Instructions = z.emr_instruction.Instructions,
                    InstructionId = z.InstructionId,
                    IsAllowNegativeStock = z.IsAllowNegativeStock,
                }).ToList();
                objResponse.ResultSet = new
                {
                    ItemInfo = ItemInfo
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
        [ActionName("searchByNamePrescription")]
        public async Task<ResponseInfo> searchByNamePrescription(string term)
        {
            var objResponse = new ResponseInfo();
            try
            {
                decimal CompanyID = Request.CompanyID();
                decimal UserID = Request.LoginID();
                var itemResult = _adm_itemService.Queryable()
                     .AsNoTracking()
                     .Where(a => a.CompanyId == CompanyID &&
                     (
                     a.Name.StartsWith(term))
                     ||
                     a.adm_generic.GenericName.StartsWith(term)
                     ).Select(z => new
                     {
                         value = z.ID,
                         label = z.Name,
                         GenericName = z.adm_generic.GenericName,
                         Instructions = z.emr_instruction.Instructions,
                         InstructionId = z.InstructionId,
                         IsAllowNegativeStock = z.IsAllowNegativeStock,
                         stock = z.inv_stock.Any() ? z.inv_stock.Sum(a => a.Quantity) : 0,
                         IsInventory = true,
                     }).Take(20).ToList();
                var medicineResult = _emr_medicineService.Queryable().AsNoTracking().Where(a => a.CompanyID == CompanyID && (a.Medicine.StartsWith(term))).Select(z => new
                {
                    value = z.ID,
                    label = z.Medicine,
                    GenericName = "",
                    Instructions = z.emr_instruction.Instructions,
                    InstructionId = z.InstructionId,
                    IsAllowNegativeStock = false,
                    stock = 0m,
                    IsInventory = false,
                }).Take(20).ToList();
                var combined = itemResult
    .Concat(medicineResult)
    .GroupBy(x => x.label)
    .Select(g => g.First())
    .ToList();

                //var combined = itemResult.Union(medicineResult).ToList();
                objResponse.ResultSet = new
                {
                    ItemInfo = combined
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
        [ActionName("SaleItemByName")]
        public async Task<ResponseInfo> SaleItemByName(string term)
        {
            var objResponse = new ResponseInfo();
            try
            {
                decimal CompanyID = Request.CompanyID();
                decimal UserID = Request.LoginID();
                var ItemInfo = _adm_itemService.Queryable()
      .AsNoTracking()
      .Where(a =>
          a.CompanyId == CompanyID
          && a.POSItem == true
          && (
              a.Name.Contains(term)
              || (a.adm_generic != null
                  && a.adm_generic.GenericName.StartsWith(term))
          )
      )
      .Select(z => new
      {
          value = z.ID,
          label = z.Name,
          SalePrice = z.SalePrice,
          CostPrice = z.CostPrice,
          Type = z.ItemTypeId,
          TypeValue = z.sys_drop_down_value2.Value,
          CategoryId = z.CategoryID,
          stock = z.inv_stock.Any()
              ? z.inv_stock.Sum(a => a.Quantity)
              : 0,
          GroupId = z.GroupId,
          TrackInventory = z.TrackInventory,
          IsAllowNegativeStock = z.IsAllowNegativeStock,
      })
      .OrderByDescending(x => x.stock)
      .Take(20)
      .ToList();
                objResponse.ResultSet = new
                {
                    ItemInfo = ItemInfo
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

        /// <summary>
        /// POS barcode scan: exact match on adm_item.Barcode within the clinic.
        /// Same item shape as SaleItemByName, plus POSItem so the screen can say
        /// why a scanned item cannot be sold. ResultSet.ItemInfo is null when no
        /// item has that barcode.
        /// </summary>
        [HttpGet]
        [ActionName("SaleItemByBarcode")]
        public ResponseInfo SaleItemByBarcode(string barcode)
        {
            var objResponse = new ResponseInfo();
            try
            {
                decimal CompanyID = Request.CompanyID();
                var code = (barcode ?? "").Trim();
                object item = null;
                if (code.Length > 0)
                {
                    item = _adm_itemService.Queryable()
                        .AsNoTracking()
                        .Where(a => a.CompanyId == CompanyID && a.Barcode == code)
                        .Select(z => new
                        {
                            value = z.ID,
                            label = z.Name,
                            SalePrice = z.SalePrice,
                            CostPrice = z.CostPrice,
                            Type = z.ItemTypeId,
                            TypeValue = z.sys_drop_down_value2.Value,
                            CategoryId = z.CategoryID,
                            stock = z.inv_stock.Any() ? z.inv_stock.Sum(a => a.Quantity) : 0,
                            GroupId = z.GroupId,
                            TrackInventory = z.TrackInventory,
                            IsAllowNegativeStock = z.IsAllowNegativeStock,
                            POSItem = z.POSItem,
                        })
                        .FirstOrDefault();
                }
                objResponse.ResultSet = new
                {
                    ItemInfo = item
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
        [ActionName("ServiceItemByName")]
        public async Task<ResponseInfo> ServiceItemByName(string term)
        {
            var objResponse = new ResponseInfo();
            try
            {
                decimal CompanyID = Request.CompanyID();
                decimal UserID = Request.LoginID();
                var ItemInfo = _adm_itemService.Queryable().Where(a => a.CompanyId == CompanyID && a.TrackInventory == true && (a.Name.Contains(term))).Include(a => a.inv_stock).Select(z => new
                {
                    value = z.ID,
                    label = z.Name,
                    SalePrice = z.SalePrice,
                    CostPrice = z.CostPrice,
                    Type = z.ItemTypeId,
                    TypeValue = z.sys_drop_down_value2.Value,
                    CategoryId = z.CategoryID,
                    IsAllowNegativeStock = z.IsAllowNegativeStock,
                    stock = z.inv_stock.Any() ? z.inv_stock.Sum(a => a.Quantity) : 0
                }).ToList();
                objResponse.ResultSet = new
                {
                    ItemInfo = ItemInfo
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
        [ActionName("SearchAllItemByName")]
        public async Task<ResponseInfo> SearchAllItemByName(string term)
        {
            var objResponse = new ResponseInfo();
            try
            {
                decimal CompanyID = Request.CompanyID();
                decimal UserID = Request.LoginID();

                var ItemInfo = _adm_itemService.Queryable().Where(a => a.CompanyId == CompanyID && (a.Name.Contains(term))).Include(a => a.inv_stock).Select(z => new
                {
                    value = z.ID,
                    label = z.Name,
                    SalePrice = z.SalePrice,
                    PurchasePrice = z.CostPrice,
                    Type = z.ItemTypeId,
                    TypeValue = z.sys_drop_down_value2.Value,
                    CategoryId = z.CategoryID,
                    IsAllowNegativeStock = z.IsAllowNegativeStock,
                    stock = z.inv_stock.Any() ? z.inv_stock.Sum(a => a.Quantity) : 0,
                    GroupId = z.GroupId
                }).ToList();
                objResponse.ResultSet = new
                {
                    ItemInfo = ItemInfo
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
        [ActionName("searchBatchNo")]
        public async Task<ResponseInfo> searchBatchNo(string itemId, string term)
        {
            var objResponse = new ResponseInfo();
            try
            {
                decimal CompanyID = Request.CompanyID();
                decimal UserID = Request.LoginID();
                var BatchInfo = _inv_stockService.Queryable().Where(a => a.ItemID.ToString() == itemId && a.CompanyId == CompanyID && (a.BatchSarialNumber.ToString().Contains(term))).Select(z => new
                {
                    value = z.ID,
                    label = z.BatchSarialNumber
                }).ToList();
                objResponse.ResultSet = new
                {
                    BatchInfo = BatchInfo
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
        [HttpGet]
        [ActionName("GetList")]
        public ResponseInfo GetList()
        {
            var objResponse = new ResponseInfo();

            return objResponse;
        }
        [HttpGet]
        [ActionName("GetByIdParam")]
        public ResponseInfo GetByIdParam(string Id)
        {
            var objResponse = new ResponseInfo();
            try
            {
                var CompanyID = Request.CompanyID();
                var result = _service.Queryable().Where(e => e.CompanyID == CompanyID && e.ID.ToString() == Id).Include(x => x.pur_sale_dt).FirstOrDefault();
                var IsRefund = _service.Queryable().Any(e => e.CompanyID == CompanyID && e.ReturnInvoiceId.ToString() == Id);
                var itemids = result.pur_sale_dt.Where(e => e.CompanyID == CompanyID).Select(a => a.ItemID).ToList();
                var ItemList = _adm_itemService.Queryable().Where(a => a.CompanyId == CompanyID && (itemids.Contains(a.ID))).Include(a => a.inv_stock).Select(z => new
                {
                    value = z.ID,
                    label = z.Name,
                    SalePrice = z.SalePrice,
                    CostPrice = z.CostPrice,
                    Type = z.ItemTypeId,
                    TypeValue = z.sys_drop_down_value2.Value,
                    CategoryId = z.CategoryID,
                    IsAllowNegativeStock = z.IsAllowNegativeStock,
                    stock = z.inv_stock.Any() ? z.inv_stock.Sum(a => a.Quantity) : 0,
                    GroupId = z.GroupId,
                }).ToList();
                var PatientInfo = _emr_patientService.Queryable().Where(a => a.CompanyId == CompanyID && a.ID == result.CustomerId)
                        .Select(z => new
                        {
                            value = z.ID,
                            label = z.PatientName + " " + (z.Mobile),
                            Phone = z.Mobile,
                            CNIC = z.CNIC,
                            Age = z.Age,
                            Gender = z.Gender,
                        }).FirstOrDefault();
                objResponse.ResultSet = new
                {
                    result = result,
                    ItemList = ItemList,
                    IsRefund = IsRefund,
                    PatientInfo = PatientInfo,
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

        [HttpGet]
        [ActionName("GetById")]
        public ResponseInfo GetById(string Id)
        {
            var objResponse = new ResponseInfo();
            try
            {
                var CompanyID = Request.CompanyID();
                var companyInfo = _adm_companyService.Queryable().Where(a => a.ID == CompanyID).Select(z => new
                {
                    CompanyAddress1 = z.CompanyAddress1,
                    CompanyAddress2 = z.CompanyAddress2,
                    CompanyName = z.CompanyName,
                    Province = z.Province,
                    PostalCode = z.PostalCode,
                    FaxFax = z.Fax,
                    Phone = z.Phone,
                    Email = z.Email,
                    Website = z.Website,
                    CompanyLogo = z.CompanyLogo,
                }).FirstOrDefault();
                var Customer = _pur_vendorService.Queryable().Where(a => a.CompanyID == CompanyID).FirstOrDefault();

                objResponse.ResultSet = new
                {
                    Customer = Customer,
                    companyInfo = companyInfo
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
        [HttpGet]
        [ActionName("GetMedicineByPatientId")]
        public ResponseInfo GetMedicineByPatientId(string Id)
        {
            var objResponse = new ResponseInfo();
            try
            {
                var CompanyID = Request.CompanyID();
                var latestPrescription = _emr_prescription_mfService.Queryable()
    .Where(a => a.CompanyID == CompanyID && a.PatientId.ToString() == Id)
    .OrderByDescending(a => a.ID).Include(a => a.emr_prescription_treatment)
    .FirstOrDefault();

                var medicineData = latestPrescription?.emr_prescription_treatment
    .Where(t => t.IsInventory)
    .Select(t => new
    {
        MedicineId = t.MedicineId,
        Duration = t.Duration,
        DurationValue = t.DurationValue,
        t.Morning,
        t.AfterNoon,
        t.Evening,
        t.Night
    })
    .Distinct()
    .ToList();
                var medicineIds = medicineData.Select(m => m.MedicineId).ToList();
                var items = _adm_itemService.Queryable()
    .Where(a => a.CompanyId == CompanyID && medicineIds.Contains(a.ID))
    .Include(a => a.inv_stock).Include(a => a.sys_drop_down_value2)
    .ToList();
                var ItemInfo = items.Select(z =>
                {
                    var med = medicineData.First(m => m.MedicineId == z.ID);
                    return new
                    {
                        value = z.ID,
                        label = z.Name,
                        SalePrice = z.SalePrice,
                        CostPrice = z.CostPrice,
                        Type = z.ItemTypeId,
                        TypeValue = z.sys_drop_down_value2.Value,
                        CategoryId = z.CategoryID,
                        stock = z.inv_stock.Any() ? z.inv_stock.Sum(a => a.Quantity) : 0,
                        GroupId = z.GroupId,
                        TrackInventory = z.TrackInventory,
                        IsAllowNegativeStock = z.IsAllowNegativeStock,
                        Morning = med.Morning,
                        AfterNoon = med.AfterNoon,
                        Evening = med.Evening,
                        Night = med.Night,
                        Duration = med.Duration,
                        DurationValue = med.DurationValue,
                        Quantity = CalculateQuantity(
                                Convert.ToInt32(med.Morning),
                                Convert.ToInt32(med.AfterNoon),
                                Convert.ToInt32(med.Evening),
                                Convert.ToInt32(med.Night),
                                Convert.ToInt32(med.Duration),
                                med.DurationValue
                            )
                    };
                }).ToList();
                objResponse.IsSuccess = true;
                objResponse.ResultSet = new
                {
                    ItemInfo = ItemInfo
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
        public int CalculateQuantity(int morning, int evening, int afternoon, int night,
                              int duration, string durationValue)
        {
            int dailyDose = morning + evening + afternoon + night;
            int days = duration;
            switch (durationValue)
            {
                case "Day (s)":
                case "Daily":
                    days = duration;
                    break;
                case "Week (s)":
                case "Weekly":
                    days = duration * 7;
                    break;
                case "Month (s)":
                case "Monthly":
                    days = duration * 30;
                    break;
                case "Continuously":
                    days = duration;
                    break;
                default:
                    days = duration;
                    break;
            }
            return dailyDose * days;
        }
        public ResponseInfo GetById(string Id, int NextPreviousIndex)
        {
            throw new NotImplementedException();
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

        public async Task<ResponseInfo> Save(pur_sale_mf Model)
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
                decimal userID = Request.LoginID();
                string errorMessage;
                if (!IsUserShiftOpen(userID, CompanyID, out errorMessage))
                {
                    objResponse.IsSuccess = false;
                    objResponse.ErrorMessage = errorMessage;
                    return objResponse;
                }
                List<pur_sale_dt> purorderitem = new List<pur_sale_dt>();
                purorderitem.AddRange(Model.pur_sale_dt);
                var itemIds = purorderitem.Select(x => x.ItemID).ToList();
               
                //insert pur_sale_mf
                decimal ID = 1;
                if (_service.Queryable().Count() > 0)
                    ID = (_service.Queryable().Where(e => e.CompanyID == CompanyID).Max(x => (decimal?)x.ID) ?? 0) + 1;
                Model.ID = ID;
                Model.CompanyID = CompanyID;
                Model.CreatedBy = Request.LoginID();
                Model.CreatedDate = Request.DateTimes();
                Model.ModifiedBy = Request.LoginID();
                Model.ModifiedDate = Request.DateTimes();
                Model.SaleTypeDropDownId = (int)sys_dropdown_mfEnum.SaleType;
                Model.Date = DateTime.Now;
                Model.ObjectState = ObjectState.Added;
                Model.pur_sale_dt = null;
                Model.adm_user_mf = null;
                Model.adm_company = null;
                Model.adm_user_mf1 = null;
                _service.Insert(Model);
                //insert pur_sale_dt
                decimal saleItemID = 1;
                if (_pur_sale_dtService.Queryable().Count() > 0)
                    saleItemID = (_pur_sale_dtService.Queryable().Where(e => e.CompanyID == CompanyID).Max(x => (decimal?)x.ID) ?? 0) + 1;
                decimal LogID = 1;
                if (_adm_item_logService.Queryable().Count() > 0)
                    LogID = (_adm_item_logService.Queryable().Where(e => e.CompanyId == CompanyID).Max(x => (decimal?)x.ID) ?? 0) + 1;

                foreach (pur_sale_dt item in purorderitem)
                {
                    adm_item_log adm_item_log_obj = new adm_item_log();

                    item.ID = saleItemID;
                    item.SaleID = Model.ID;
                    item.CompanyID = CompanyID;
                    item.CreatedBy = Request.LoginID();
                    item.CreatedDate = Request.DateTimes();
                    item.ModifiedBy = Request.LoginID();
                    item.ModifiedDate = Request.DateTimes();
                    item.ObjectState = ObjectState.Added;
                    item.adm_company = null;
                    _pur_sale_dtService.Insert(item);
                    saleItemID++;
                    var findItem = _adm_itemService.Queryable().Where(a => a.ID == item.ItemID && a.CompanyId==CompanyID).FirstOrDefault();
                    if (findItem.TrackInventory)
                    {
                        var batchNo = (item.BatchSarialNumber ?? "0").ToString();
                        inv_stock inv_stockModel = _inv_stockService.Queryable()
                        .Where(e => e.ItemID == item.ItemID
                            && e.CompanyId == CompanyID
                            && (e.BatchSarialNumber ?? "0") == batchNo)
                        .FirstOrDefault();
                        if (inv_stockModel != null)
                        {
                            inv_stockModel.Quantity -= Convert.ToDecimal(item.Quantity);
                            _inv_stockService.Update(inv_stockModel);
                            //log maintain                               
                            adm_item_log_obj.ID = LogID;
                            adm_item_log_obj.CompanyId = CompanyID;
                            adm_item_log_obj.ItemId = item.ItemID;
                            adm_item_log_obj.Quantity = "-" + item.Quantity;
                            adm_item_log_obj.Type = "Sale";
                            adm_item_log_obj.CreatedBy = Request.LoginID();
                            adm_item_log_obj.CreatedDate = Request.DateTimes();
                            adm_item_log_obj.ModifiedBy = Request.LoginID();
                            adm_item_log_obj.ModifiedDate = Request.DateTimes();
                            adm_item_log_obj.ObjectState = ObjectState.Added;
                            _adm_item_logService.Insert(adm_item_log_obj);
                            LogID++;
                        }
                    }
                }

                try
                {
                    await _unitOfWorkAsync.SaveChangesAsync();
                    var PatientInfo = _emr_patientService.Queryable().Where(a => a.CompanyId == CompanyID && (a.PatientName.Contains("Walk In")))
               .Select(z => new
               {
                   value = z.ID,
                   label = z.PatientName + " " + (z.Mobile),
                   Phone = z.Mobile,
                   CNIC = z.CNIC,
                   Age = z.Age,
                   Gender = z.Gender,
                   InvoiveNo= Model.ID,
               }).FirstOrDefault();
                    objResponse.Message = MessageStatement.Save;
                    objResponse.IsSuccess = true;
                    objResponse.ResultSet = PatientInfo;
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
        private bool ModelExists(string key)
        {
            return _service.Query(e => e.ID.ToString() == key).Select().Any();
        }
        [HttpPut]
        [HttpGet]
        [ActionName("Update")]
        public async Task<ResponseInfo> Update(pur_sale_mf Model)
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
                pur_sale_mf saleobj = _service.Queryable().Where(a => a.ID == Model.ID && a.CompanyID==CompanyID).FirstOrDefault();
                if (saleobj != null && saleobj.Total < Model.Total)
                {
                    objResponse.IsSuccess = false;
                    objResponse.ErrorMessage = MessageStatement.Return;
                    return objResponse;
                }
                decimal ReturnInvoiceId = Model.ID;

                List<pur_sale_dt> purorderitem = new List<pur_sale_dt>();
                purorderitem.AddRange(Model.pur_sale_dt);
                var itemIds = purorderitem.Select(x => x.ItemID).ToList();
               
                decimal ID = 1;
                if (_service.Queryable().Count() > 0)
                    ID = (_service.Queryable().Where(e => e.CompanyID == CompanyID).Max(x => (decimal?)x.ID) ?? 0) + 1;
                Model.ID = ID;
                Model.CompanyID = CompanyID;
                Model.CreatedBy = Request.LoginID();
                Model.CreatedDate = Request.DateTimes();
                Model.ModifiedBy = Request.LoginID();
                Model.ModifiedDate = Request.DateTimes();
                Model.ReturnInvoiceId = ReturnInvoiceId;
                Model.SaleTypeDropDownId = (int)sys_dropdown_mfEnum.SaleType;
                Model.Date = DateTime.Now;
                Model.ObjectState = ObjectState.Added;
                Model.pur_sale_dt = null;
                Model.adm_user_mf = null;
                Model.adm_company = null;
                Model.adm_user_mf1 = null;
                _service.Insert(Model);
                //insert pur_sale_dt
                decimal saleItemID = 1;
                if (_pur_sale_dtService.Queryable().Count() > 0)
                    saleItemID = (_pur_sale_dtService.Queryable().Where(e => e.CompanyID == CompanyID).Max(x => (decimal?)x.ID) ?? 0) + 1;
                decimal LogID = 1;
                if (_adm_item_logService.Queryable().Count() > 0)
                    LogID = (_adm_item_logService.Queryable().Where(e => e.CompanyId == CompanyID).Max(x => (decimal?)x.ID) ?? 0) + 1;
                foreach (pur_sale_dt item in purorderitem)
                {
                    item.ID = saleItemID;
                    item.SaleID = Model.ID;
                    item.CompanyID = CompanyID;
                    item.CreatedBy = Request.LoginID();
                    item.CreatedDate = Request.DateTimes();
                    item.ModifiedBy = Request.LoginID();
                    item.ModifiedDate = Request.DateTimes();
                    item.ObjectState = ObjectState.Added;
                    item.adm_company = null;
                    _pur_sale_dtService.Insert(item);
                    adm_item_log adm_item_log_obj = new adm_item_log();
                    saleItemID++;
                    var findItem = _adm_itemService.Queryable().Where(a => a.ID == item.ItemID && a.CompanyId == CompanyID).FirstOrDefault();
                    if (findItem.TrackInventory)
                    {
                        inv_stock inv_stockModel = _inv_stockService.Queryable().Where(e => e.ItemID == item.ItemID
                        && (e.BatchSarialNumber == null && item.BatchSarialNumber == null
                            || e.BatchSarialNumber.ToString() == item.BatchSarialNumber.ToString())
                        && e.CompanyId == CompanyID).FirstOrDefault();
                        if (inv_stockModel != null)
                        {
                            inv_stockModel.Quantity += Convert.ToDecimal(item.Quantity);
                            _inv_stockService.Update(inv_stockModel);

                            //log maintain                               
                            adm_item_log_obj.ID = LogID;
                            adm_item_log_obj.CompanyId = CompanyID;
                            adm_item_log_obj.ItemId = item.ItemID;
                            adm_item_log_obj.Quantity = "+" + item.Quantity;
                            adm_item_log_obj.Type = "Sale Update";
                            adm_item_log_obj.CreatedBy = Request.LoginID();
                            adm_item_log_obj.CreatedDate = Request.DateTimes();
                            adm_item_log_obj.ModifiedBy = Request.LoginID();
                            adm_item_log_obj.ModifiedDate = Request.DateTimes();
                            adm_item_log_obj.ObjectState = ObjectState.Added;
                            _adm_item_logService.Insert(adm_item_log_obj);
                            LogID++;
                        }
                    }
                }

                try
                {
                    await _unitOfWorkAsync.SaveChangesAsync();
                    objResponse.Message = MessageStatement.Update;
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
        [ActionName("Delete")]
        public async Task<ResponseInfo> Delete(string Id)
        {
            var objResponse = new ResponseInfo();
            try
            {
                decimal CompanyID = Request.CompanyID();
                decimal[] IdList = Id.Split(',').Select(decimal.Parse).ToArray();
                decimal id = Convert.ToInt64(Id);
                decimal userID = Request.LoginID();
                string errorMessage;
                if (!IsUserShiftOpen(userID, CompanyID, out errorMessage))
                {
                    objResponse.IsSuccess = false;
                    objResponse.ErrorMessage = errorMessage;
                    return objResponse;
                }
                pur_sale_mf Model = _service.Queryable().Where(e => e.ID == id && e.CompanyID == CompanyID).FirstOrDefault();

                if (Model == null)
                {
                    objResponse.IsSuccess = false;
                    objResponse.ErrorMessage = MessageStatement.NotFound;
                    return objResponse;
                }

                var DelAllsale_sale_item = _pur_sale_dtService.Queryable().Where(e => e.SaleID.ToString() == Id && e.CompanyID == CompanyID).ToList();

                foreach (var obj in DelAllsale_sale_item)
                {
                    obj.ObjectState = ObjectState.Deleted;
                    _pur_sale_dtService.Delete(obj);
                }



                Model.ObjectState = ObjectState.Deleted;
                _service.Delete(Model);



                await _unitOfWorkAsync.SaveChangesAsync();
                objResponse.Message = MessageStatement.Delete;
                objResponse.IsSuccess = true;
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
        [HttpGet]
        [ActionName("Pagination")]
        public PaginationResult Pagination(int CurrentPageNo, int RecordPerPage, string VisibleColumnInfo, string SortName, string SortOrder, string SearchText, bool IgnorePaging = false)
        {
            var objResponse = new PaginationResult();
            try
            {
                decimal CompanyID = Request.CompanyID();
                objResponse = _service.Pagination(CompanyID, CurrentPageNo, RecordPerPage, VisibleColumnInfo, SortName, SortOrder, SearchText, IgnorePaging);
            }
            catch (Exception ex)
            {
                Logger.Trace.Error(ex);
            }
            return objResponse;
        }

        public ResponseInfo ExportData(int ExportType, int CurrentPageNo, int RecordPerPage, string VisibleColumnInfo, string SortName, string SortOrder, string SearchText)
        {
            throw new NotImplementedException();
        }

        public PaginationResult PaginationWithParm(int CurrentPageNo, int RecordPerPage, string VisibleColumnInfo, string SortName, string SortOrder, string SearchText, string FilterID, bool IgnorePaging = false)
        {
            throw new NotImplementedException();
        }
    }
}
