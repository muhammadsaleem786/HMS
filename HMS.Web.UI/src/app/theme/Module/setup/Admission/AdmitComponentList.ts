import { Component, OnDestroy, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { GlobalVariable } from '../../../../AngularConfig/global';
import { PaginationModel } from '../../../../CommonComponent/PaginationComponentConfig';
import { CommonService } from '../../../../CommonService/CommonService';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { EncryptionService } from '../../../../CommonService/encryption.service';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { DialogOptions } from '../../../components/dialog';
import { SummaryCard } from '../../../components/summary-cards.component';
import { InvoiceCompanyInfo } from './../Appointment/AppointmentModel';
import { BillingService } from './../Billing/BillingService';
import { ipd_admission_discharge } from './AdmitModel';
import { AdmitService } from './AdmitService';

const SEARCH_DELAY = 300;
const ALL = 'A';

@Component({
    moduleId: module.id,
    templateUrl: 'AdmitComponentList.html',
    styleUrls: ['AdmitComponentList.scss'],
    providers: [AdmitService, BillingService],
})
export class AdmitComponentList implements OnInit, OnDestroy {
    public Form1: FormGroup;
    public PModel = new PaginationModel();
    public model = new ipd_admission_discharge();
    public PatientAdmitList: any[] = [];
    public Cards: SummaryCard[] = [];
    public IsLoaded: boolean = false;
    public ControlRights: any;
    /** IP type shown; the choice is kept for the next visit. */
    public selectedValue: string = ALL;
    public CategoryList: any[] = [];
    // Discharge dialog
    public Discharging: any;
    public DischargeDate: any;
    // Invoice and discharge report
    public InvoiceCompanyInfo = new InvoiceCompanyInfo();
    public InvoiceBillModel: any[] = [];
    public SubTotal: number = 0;
    public Total: number = 0;
    public TotalPaid: number = 0;
    public TotalDiscount: number = 0;
    public CompanyObj: any;
    public valueForUser: any;
    public submitted: boolean;
    @ViewChild("ReportModal") ReportModal: TemplateRef<any>;
    private searchTimer: any;
    private lastRequest: number = 0;

    constructor(private modalService: NgbModal, encrypt: EncryptionService, private _fb: FormBuilder, private _BillingService: BillingService, private _CommonService: CommonService, private loader: LoaderService
        , private _AdmitService: AdmitService, private _router: Router, private toastr: CommonToastrService) {
        this.ControlRights = this._CommonService.ScreenRights("11");
        this.valueForUser = JSON.parse(encrypt.decryptionAES(localStorage.getItem('currentUser')));
        this.CompanyObj = JSON.parse(encrypt.decryptionAES(localStorage.getItem('company')));
    }

    ngOnInit(): void {
        this.Form1 = this._fb.group({
            AdmissionId: [''],
            PatientId: [''],
            Weight: [''],
            Temperature: [''],
            DiagnosisAdmission: [''],
            ComplaintSummary: [''],
            ConditionAdmission: [''],
            GeneralCondition: [''],
            RespiratoryRate: [''],
            BP: [''],
            Other: [''],
            Systemic: [''],
            PA: [''],
            PV: [''],
            UrineProteins: [''],
            Sugar: [''],
            Microscopy: [''],
            BloodHB: [''],
            TLC: [''],
            P: [''],
            L: [''],
            E: [''],
            ESR: [''],
            BloodSugar: [''],
            BloodGroup: [''],
            Ultrasound: [''],
            UltrasoundRemark: [''],
            XRay: [''],
            XRayRemark: [''],
            Advice: [''],
            Conservative: [''],
            Operation: [''],
            Date: [''],
            Surgeon: [''],
            Assistant: [''],
            Anaesthesia: [''],
            Incision: [''],
            OperativeFinding: [''],
            OprationNotes: [''],
            OPMedicines: [''],
            OPProgress: [''],
            ConditionDischarge: [''],
            CheckedBy: [''],
            RemovalDate: [''],
            ConditionWound: [''],
            AdviseMedicine: [''],
            FollowUpDate: [''],
            OtherRemarks: ['']
        });
        this.PModel.SortName = "";
        this.PModel.VisibleColumnInfo = "PatientName#PatientName,DOB#DOB,Email#Email,Mobile#Mobile,MRNO#MRNO,CNIC#CNIC";
        const saved = localStorage.getItem('selectedValue');
        if (saved && saved !== 'null') this.selectedValue = saved;
        this.ShowFigures(null);
        this.Refresh();
    }

    ngOnDestroy(): void {
        clearTimeout(this.searchTimer);
    }

    // List

    Refresh(): void {
        const request = ++this.lastRequest;
        this.loader.ShowLoader();
        this.PModel.FilterID = this.selectedValue === ALL ? "0" : this.selectedValue;
        this._AdmitService
            .GetList(this.PModel.CurrentPage, this.PModel.RecordPerPage, this.PModel.VisibleColumnInfo, this.PModel.SortName, this.PModel.SortOrder, this.PModel.SearchText, this.PModel.FilterID, false).then(m => {
                if (request !== this.lastRequest) return; // a newer search is on its way
                this.PModel.TotalRecord = m.TotalRecord;
                this.PatientAdmitList = m.DataList || [];
                this.CategoryList = [{ ID: ALL, Value: 'All' }].concat(m.OtherDataModel || []);
                this.ShowFigures(m.OtherData2Model);
                this.PatientAdmitList.forEach(x => {
                    x.Image = x.Image ? GlobalVariable.BASE_Temp_File_URL + this.CompanyObj.CompanyID + '/' + x.Image : null;
                    x.Initials = this._CommonService.GetInitials(x.PatientName);
                    x.Places = [x.Ward, x.Room, x.Bed].filter(place => place);
                });
                this.IsLoaded = true;
                this.loader.HideLoader();
            });
    }

    Search(): void {
        clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => this.selectPage(1), SEARCH_DELAY);
    }

    selectPage(page: number): void {
        this.PModel.CurrentPage = page;
        this.Refresh();
    }

    getFilterData(): void {
        localStorage.setItem('selectedValue', this.selectedValue);
        this.selectPage(1);
    }

    private ShowFigures(figures: any): void {
        const value = (name: string) => figures ? Number(figures[name]).toLocaleString('en-US') : '—';
        const currency = this._CommonService.getCurrency() || 'Rs';
        this.Cards = [
            { label: 'Currently admitted', value: value('Admitted'), icon: 'user-round-check', tone: 'success' },
            { label: 'Occupied beds', value: value('OccupiedBeds'), icon: 'bed-double', tone: 'primary' },
            { label: 'Discharged', value: value('Discharged'), icon: 'log-out', tone: 'teal' },
            { label: 'Outstanding balance', value: figures ? currency + ' ' + value('Outstanding') : '—', icon: 'circle-dollar-sign', tone: 'warning' },
        ];
    }

    ViewSummery(id: any, PatientId: any): void {
        localStorage.setItem("PatientId", PatientId);
        localStorage.setItem("AdmitId", id);
        this._router.navigate(['home/AdmitSummary']);
    }

    AddRecord(id: string): void {
        this._router.navigate(['home/Admit/saveAdmit'], { queryParams: { id: id } });
    }

    // Discharge

    OpenDischarge(DischargeModal: TemplateRef<any>, item: any): void {
        this.Discharging = item;
        this.DischargeDate = this._CommonService.GetFormatDate(new Date());
        this.modalService.open(DischargeModal, DialogOptions(512, 'white')).result.catch(() => { }); // dismissed
    }

    DischargePatient(): void {
        if (!this.DischargeDate) {
            this.toastr.Error('Error', 'Please select the discharge date.');
            return;
        }
        this.loader.ShowLoader();
        this._AdmitService.DischargePatient(this.Discharging.ID, this.DischargeDate).then(m => {
            this.loader.HideLoader();
            if (!m.IsSuccess) {
                this.toastr.Error('Error', m.ErrorMessage);
                return;
            }
            this.toastr.Success(m.Message);
            this.modalService.dismissAll();
            this.Refresh();
        });
    }

    // Invoice and discharge report

    openInvoiceModal(InvoiceModal: any, id: any, patientid: any) {
        this.loader.ShowLoader();
        this._BillingService.GetBillByAdmissionId(id, patientid).then(m => {
            if (m.IsSuccess) {
                this.InvoiceBillModel = m.ResultSet.result;
                if (m.ResultSet.result != null && m.ResultSet.result.length > 0) {
                    this.InvoiceCompanyInfo.CompanyName = m.ResultSet.result[0].CompanyName;
                    this.InvoiceCompanyInfo.CompanyAddress = m.ResultSet.result[0].CompanyAddress;
                    this.InvoiceCompanyInfo.CompanyPhone = m.ResultSet.result[0].CompanyPhone;
                    this.InvoiceCompanyInfo.CompanyEmail = m.ResultSet.result[0].CompanyEmail;

                    this.InvoiceCompanyInfo.PatientName = m.ResultSet.result[0].PatientName;
                    this.InvoiceCompanyInfo.PatientAddress = m.ResultSet.result[0].PatientAddress;
                    this.InvoiceCompanyInfo.PatientEmail = m.ResultSet.result[0].PatientEmail;
                    this.InvoiceCompanyInfo.PatientMobile = m.ResultSet.result[0].PatientMobile;
                    this.InvoiceCompanyInfo.BillDate = m.ResultSet.result[0].BillDate;
                    this.InvoiceCompanyInfo.invoiceNo = m.ResultSet.result[0].ID;
                    if (m.ResultSet.result[0].CompanyLogo != null)
                        this.InvoiceCompanyInfo.CompanyLogo = GlobalVariable.BASE_Temp_File_URL + this.CompanyObj.CompanyID + '/' + m.ResultSet.result[0].CompanyLogo;
                    this.SubTotal = 0;
                    this.Total = 0;
                    this.TotalDiscount = 0;
                    this.TotalPaid = 0;
                    m.ResultSet.result.forEach((item, index) => {
                        this.SubTotal += parseInt(item.Price);
                        this.TotalDiscount += parseInt(item.Discount);
                        this.TotalPaid += parseInt(item.PaidAmount);
                    });
                    this.Total = this.SubTotal != 0 ? (this.SubTotal - this.TotalDiscount - this.TotalPaid) : this.TotalPaid;
                }
                this.modalService.open(InvoiceModal, DialogOptions(896)).result.catch(() => { }); // dismissed
                this.loader.HideLoader();
            } else
                this.loader.HideLoader();
        });
    }

    ViewReportModal(ReportModal: any, AdmissionId: any, PatientId: any) {
        this.loader.ShowLoader();
        this._AdmitService.GetDischargRpt(AdmissionId, PatientId).then(m => {
            if (m.IsSuccess) {
                localStorage.setItem("PatientID", PatientId);
                localStorage.setItem("AdmissionId", AdmissionId);
                this.model = new ipd_admission_discharge();
                if (m.ResultSet.Detaildata.length != 0) {
                    this.model = m.ResultSet.Detaildata[0];
                }
                if (m.ResultSet.Masterdata != null) {
                    this.InvoiceCompanyInfo.CompanyName = m.ResultSet.Masterdata[0].CompanyName;
                    this.InvoiceCompanyInfo.CompanyAddress = m.ResultSet.Masterdata[0].CompanyAddress1;
                    this.InvoiceCompanyInfo.CompanyPhone = m.ResultSet.Masterdata[0].Phone;
                    this.InvoiceCompanyInfo.CompanyEmail = m.ResultSet.Masterdata[0].Email;
                    this.InvoiceCompanyInfo.PatientName = m.ResultSet.Masterdata[0].PatientName;
                    this.InvoiceCompanyInfo.MRNo = m.ResultSet.Masterdata[0].MRNO;
                    this.InvoiceCompanyInfo.DoctorName = m.ResultSet.Masterdata[0].DrName;
                    this.InvoiceCompanyInfo.Father_Husband = m.ResultSet.Masterdata[0].Father_Husband;
                    this.InvoiceCompanyInfo.Room = m.ResultSet.Masterdata[0].Room;
                    this.InvoiceCompanyInfo.Ward = m.ResultSet.Masterdata[0].Ward;
                    this.InvoiceCompanyInfo.Department = m.ResultSet.Masterdata[0].Dept;
                    this.InvoiceCompanyInfo.Age = m.ResultSet.Masterdata[0].Age;
                    this.InvoiceCompanyInfo.DOB = m.ResultSet.Masterdata[0].DOB;
                    this.InvoiceCompanyInfo.Specialty = m.ResultSet.Masterdata[0].Specialty;
                    this.InvoiceCompanyInfo.DepartmentType = m.ResultSet.Masterdata[0].Value;
                    this.InvoiceCompanyInfo.AdmissionDate = m.ResultSet.Masterdata[0].AdmissionDate;
                    this.InvoiceCompanyInfo.Sex = m.ResultSet.Masterdata[0].Sex;
                    this.InvoiceCompanyInfo.Temperature = m.ResultSet.Masterdata[0].Temperature;
                    this.InvoiceCompanyInfo.Weight = m.ResultSet.Masterdata[0].Weight;
                    this.InvoiceCompanyInfo.BP = m.ResultSet.Masterdata[0].BP;
                    this.InvoiceCompanyInfo.RespiratoryRate = m.ResultSet.Masterdata[0].RespiratoryRate;
                    this.InvoiceCompanyInfo.HeartRate = m.ResultSet.Masterdata[0].HeartRate;
                    if (m.ResultSet.Masterdata[0].CompanyLogo != null)
                        this.InvoiceCompanyInfo.CompanyLogo = GlobalVariable.BASE_Temp_File_URL + this.CompanyObj.CompanyID + '/' + m.ResultSet.Masterdata[0].CompanyLogo;
                }
                this.modalService.open(ReportModal, DialogOptions(896)).result.catch(() => { }); // dismissed
                this.loader.HideLoader();
            } else
                this.loader.HideLoader();
        });
    }
    SaveOrUpdateDischarge(isValid: boolean): void {
        if (isValid) {
            this.submitted = false;
            this.loader.ShowLoader();
            this.model.AdmissionId = parseInt(localStorage.getItem("AdmissionId"));
            this.model.PatientId = parseInt(localStorage.getItem("PatientID"));
            this._AdmitService.SaveOrUpdateDischargeRpt(this.model).then(m => {
                localStorage.removeItem("PatientID");
                localStorage.removeItem("AdmissionId");
                var result = JSON.parse(m._body);
                if (result.IsSuccess) {
                    this.modalService.dismissAll(this.ReportModal);
                    this.toastr.Success(result.Message);
                    this.loader.HideLoader();
                }
                else {
                    this.toastr.Error('Error', result.ErrorMessage);
                    this.loader.HideLoader();
                }
            });
        }
    }
}