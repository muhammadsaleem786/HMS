import { Component, EventEmitter, Input, OnDestroy, OnInit, Output, TemplateRef } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { PaginationModel } from '../../../../CommonComponent/PaginationComponentConfig';
import { CommonService } from '../../../../CommonService/CommonService';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { EncryptionService } from '../../../../CommonService/encryption.service';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { DIALOG_OPTIONS, PrintCoupon, StylePatientResults } from '../../../components/dialog';
import { emr_Appointment } from './../Appointment/AppointmentModel';
import { AppointmentService } from './../Appointment/AppointmentService';
import { BillingService } from './../Billing/BillingService';
declare var $: any;

const SEARCH_DELAY = 300;
const SCHEDULED = 25;

/** "Appointments" tab of the patient summary. */
@Component({
    selector: 'patient-appointments',
    templateUrl: './AppointSummeryComponentList.html',
    styleUrls: ['./summary-tab.scss'],
    moduleId: module.id,
    providers: [AppointmentService, BillingService],
})
export class AppointSummeryComponentList implements OnInit, OnDestroy {
    @Input() patient: any;
    /** An appointment was added or deleted. */
    @Output() changed = new EventEmitter<void>();
    public PModel = new PaginationModel();
    public FutureAppList: any[] = [];
    public PreviousAppList: any[] = [];
    public FutureSearch: string = '';
    public IsFutureOpen: boolean = true;
    public IsPreviousOpen: boolean = true;
    public IsLoaded: boolean = false;
    public ControlRights: any;
    public HasBilling: boolean;
    public CompanyObj: any;
    public Currency: string;
    // Appointment dialog
    public Form2: FormGroup;
    public AppointmentModel = new emr_Appointment();
    public submitted: boolean = false;
    public DoctorList: any[] = [];
    public StatusList: any[] = [];
    public ReminderList: any[] = [];
    private appointments: any[] = [];
    private dialog: NgbModalRef;
    private searchTimer: any;
    private lastRequest: number = 0;

    constructor(private _fb: FormBuilder, private loader: LoaderService, private toastr: CommonToastrService, encrypt: EncryptionService, private _CommonService: CommonService
        , private _AppointmentService: AppointmentService, private _BillingService: BillingService, private modalService: NgbModal) {
        this.ControlRights = this._CommonService.ScreenRights("13");
        this.HasBilling = JSON.parse(encrypt.decryptionAES(localStorage.getItem('Rights'))).indexOf(12) > -1;
        this.CompanyObj = JSON.parse(encrypt.decryptionAES(localStorage.getItem('company')));
        this.Currency = this._CommonService.getCurrency() || 'Rs';
        this.PModel.SortName = "";
        this.PModel.TotalRecord = 0;
        this.PModel.VisibleColumnInfo = "StartDate#StartDate,Doctor#Doctor,Note#Note,Status#Status,BillingStatus#BillingStatus";
    }

    ngOnInit(): void {
        this.Form2 = this._fb.group({
            PatientName: [''],
            PatientId: ['', [Validators.required]],
            CNIC: [''],
            Mobile: [''],
            DoctorId: [''],
            PatientProblem: [''],
            Notes: [''],
            AppointmentDate: ['', [Validators.required]],
            AppointmentTime: [''],
            ReminderId: [''],
            StatusId: [''],
            //bill field
            AppointmentId: [''],
            ServiceId: [''],
            BillDate: [''],
            Price: [''],
            Discount: [''],
            PaidAmount: [''],
            DoctorName: [''],
            ServiceName: [''],
            Remarks: [''],
            OutstandingBalance: [''],
        });
        this.LoadList();
    }

    ngOnDestroy(): void {
        clearTimeout(this.searchTimer);
    }

    // Lists

    get FutureShown(): any[] {
        const text = this.FutureSearch.trim().toLowerCase();
        if (!text) return this.FutureAppList;
        return this.FutureAppList.filter(x => [x.Time, x.DoctorName, x.PatientProblem, x.Note, x.Status].join(' ').toLowerCase().indexOf(text) > -1);
    }

    Search(): void {
        clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => this.GoToPage(1), SEARCH_DELAY);
    }

    GoToPage(page: number): void {
        this.PModel.CurrentPage = page;
        this.LoadList();
    }

    LoadList(): void {
        const request = ++this.lastRequest;
        this.loader.ShowLoader();
        this._AppointmentService
            .GetPreviousList(this.PModel.CurrentPage, this.PModel.RecordPerPage, this.PModel.VisibleColumnInfo, this.PModel.SortName, this.PModel.SortOrder, this.PModel.SearchText, this.patient.ID).then(m => {
                if (request !== this.lastRequest) return; // a newer search is on its way
                this.PModel.TotalRecord = m.TotalRecord || 0;
                this.PreviousAppList = this.ToRows(m.DataList);
                this.FutureAppList = this.ToRows(m.OtherDataModel);
                this.IsLoaded = true;
                this.loader.HideLoader();
            });
    }

    Delete(id: string): void {
        if (!confirm("Are you sure you want to delete selected record.")) return;
        this.loader.ShowLoader();
        this._AppointmentService.DeleteAppoint(id).then(m => {
            if (m.ErrorMessage) this.toastr.Error('Error', m.ErrorMessage);
            else this.changed.emit();
            this.LoadList();
        });
    }

    private ToRows(list: any[]): any[] {
        return (list || []).map(x => {
            const start = x.StartDate.split(' '); // "2026-12-24 11:30:00"
            x.Time = start[0].split('-').reverse().join('/') + ' · ' + this._CommonService.GetTimeLabel(start[1]);
            x.Tone = this._CommonService.StatusTone(x.Status);
            return x;
        });
    }

    // Appointment dialog

    openAppointmentModal(longContent: TemplateRef<any>): void {
        this.loader.ShowLoader();
        this._AppointmentService.GetAllDoctorList().then(m => {
            this.loader.HideLoader();
            if (!m.IsSuccess) return;
            const result = m.ResultSet;
            this.appointments = result.AppointmentList || [];
            this.DoctorList = result.DoctorList;
            this.StatusList = result.AllStatusList;
            this.ReminderList = result.ReminderList || [];
            const model = new emr_Appointment();
            model.PatientId = this.patient.ID;
            model.PatientName = this.patient.PatientName;
            model.CNIC = this.patient.CNIC;
            model.Mobile = this.patient.Mobile;
            model.MrNo = this.patient.MRNO;
            model.StatusId = SCHEDULED;
            model.AppointmentDate = new Date();
            this.AppointmentModel = model;
            if (this.HasBilling && result.ServiceType) {
                model.ServiceId = result.ServiceType.ID;
                model.ServiceName = result.ServiceType.ServiceName;
                model.Price = result.ServiceType.Price;
                model.TokenNo = result.TokenNo;
                model.BillDate = new Date();
                if (this.ReminderList.length) model.ReminderId = this.ReminderList[0].ID;
                this.CalAmount();
            }
            this.submitted = false;
            this.Form2.reset(model);
            this.dialog = this.modalService.open(longContent, DIALOG_OPTIONS);
            this.dialog.result.catch(() => { }); // dismissed
        });
    }

    CalAmount(): void {
        this.AppointmentModel.PaidAmount = (this.AppointmentModel.Price || 0) - (this.AppointmentModel.Discount || 0);
        this.PaidCalAmount();
    }

    PaidCalAmount(): void {
        const model = this.AppointmentModel;
        model.Discount = model.Discount || 0;
        model.Price = model.Price || 0;
        model.OutstandingBalance = model.Price - model.Discount - model.PaidAmount;
    }

    Save(print: boolean): void {
        this.submitted = true;
        const error = this.FindError();
        if (error) {
            this.toastr.Error("Error", error);
            return;
        }
        this.submitted = false;
        this.loader.ShowLoader();
        const entity = Object.assign(new emr_Appointment(), this.AppointmentModel, { AppointmentTime: this.To24Hours(this.AppointmentModel.AppointmentTime), IsExistFollowUp: false });
        this._AppointmentService.AppSaveOrUpdate(entity).then(m => {
            const result = JSON.parse(m._body);
            this.loader.HideLoader();
            if (!result.IsSuccess) {
                this.toastr.Error('Error', result.ErrorMessage);
                return;
            }
            this.toastr.Success(result.Message);
            if (print) PrintCoupon();
            this.dialog.close();
            this.LoadList();
            this.changed.emit();
        });
    }

    private FindError(): string {
        const model = this.AppointmentModel;
        if (!model.PatientId) return "Please select patient.";
        if (!model.AppointmentDate) return "Please select appointment date.";
        if (this.IsPast(model.AppointmentDate)) return "You can not add appointment previous date.";
        if (!model.AppointmentTime) return "Please select time.";
        if (!this.HasBilling) return null;
        if (!model.ServiceId) return "Please select service.";
        if (!model.BillDate) return "Please select bill date.";
        if (model.Price === undefined || model.Price === null) return "Please select price.";
        if (Number(model.Discount) > Number(model.Price)) return "discount not greater price amount.";
        return null;
    }

    private IsPast(date: any): boolean {
        return this._CommonService.GetFormatDate(date) < this._CommonService.GetFormatDate(new Date());
    }

    /** "02:30 PM" as "14:30:00". */
    private To24Hours(time: string): string {
        const parts = /^(\d+):(\d+)\s*(am|pm)?/i.exec(time || '');
        if (!parts) return time;
        let hours = Number(parts[1]);
        const half = (parts[3] || '').toLowerCase();
        if (half === 'pm' && hours < 12) hours += 12;
        if (half === 'am' && hours === 12) hours = 0;
        return hours + ':' + parts[2] + ':00';
    }

    onAppDateChanged(event: any): void {
        if (event && this.IsPast(event.jsdate)) this.toastr.Error("You can not add appointment previous date.");
    }

    DoctorChange(): void {
        this.AppointmentModel.AppointmentTime = null;
        $('#basicExample').timepicker('remove'); // the next list is made for the new doctor
    }

    SelectTime(): void {
        debugger;
        const doctor = this.DoctorList.filter(a => a.ID == this.AppointmentModel.DoctorId)[0];
        if (!doctor) {
            this.toastr.Error("please select doctor.");
            return;
        }
        if (!doctor.SlotTime) {
            this.toastr.Error("Please set the doctor's checkup duration first.");
            return;
        }
        const time = (value: string) => this._CommonService.GetTimeLabel(value).replace(' ', '').toLowerCase(); // "9:30am"
        const input = $('#basicExample');
        input.timepicker({
            'disableTimeRanges': this.appointments.filter(a => a.DoctorId == doctor.ID).map(a => [time(a.StartDate.split('T')[1]), time(a.EndDate.split('T')[1])]),
            'minTime': time(doctor.StartTime),
            'maxTime': time(doctor.EndTime),
            'step': parseInt(doctor.SlotTime.split(':')[1]) || 60,
            'timeFormat': 'h:i A'
        });
        input.timepicker('show'); // the click that brought us here came before the list was there
        if (input.val()) this.AppointmentModel.AppointmentTime = input.val();
    }

    LoadPatient(): void {
        $('#PatientSearchByName').autocomplete({
            source: (request, response) => {
                this.loader.ShowLoader();
                this._AppointmentService.searchByName(request.term).then(m => {
                    response(m.ResultSet.PatientInfo);
                    this.loader.HideLoader();
                });
            },
            minLength: 3,
            focus: (event, ui) => {
                event.preventDefault();
                $('#PatientSearchByName').val(ui.item.label);
            },
            select: (event, ui) => {
                this.AppointmentModel.PatientName = ui.item.label;
                this.AppointmentModel.PatientId = ui.item.value;
                this.AppointmentModel.CNIC = ui.item.CNIC;
                this.AppointmentModel.Mobile = ui.item.Phone;
                this.AppointmentModel.MrNo = ui.item.MRNO;
            }
        });
        StylePatientResults('#PatientSearchByName');
    }

    LoadService(): void {
        let patientBill: any[] = [];
        $("#ServiceSearch").autocomplete({
            source: (request, response) => {
                this.loader.ShowLoader();
                this._BillingService.ServiceSearch(request.term, String(this.AppointmentModel.PatientId || '')).then(m => {
                    if (m.ResultSet.result.length === 0) $("#ServiceSearch").val('');
                    patientBill = m.ResultSet.patientBillList || [];
                    response(m.ResultSet.result);
                    this.loader.HideLoader();
                });
            },
            minLength: 3,
            focus: (event, ui) => {
                event.preventDefault();
                $('#ServiceSearch').val(ui.item.label);
            },
            select: (event, ui) => {
                const model = this.AppointmentModel, service = ui.item, bill = patientBill[0];
                const isPackage = service.CategoryId == 3 || service.CategoryId == 4;
                model.ServiceId = service.value;
                model.ServiceName = service.label;
                model.CategoryId = service.CategoryId;
                model.TotalSessions = service.TotalSessions;
                // Sessions left of a package the patient has paid for; a new package has them all
                model.ConsumedSessions = bill && bill.TotalSessions ? bill.ConsumedSessions : service.TotalSessions;
                model.Price = isPackage && model.TotalSessions != model.ConsumedSessions ? 0 : service.Price;
                this.CalAmount();
                return service.label;
            }
        });
    }
}
