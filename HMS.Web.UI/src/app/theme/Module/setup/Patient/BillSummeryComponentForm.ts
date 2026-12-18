import { Component, Input, OnDestroy, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { GlobalVariable } from '../../../../AngularConfig/global';
import { PaginationModel } from '../../../../CommonComponent/PaginationComponentConfig';
import { CommonService } from '../../../../CommonService/CommonService';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { EncryptionService } from '../../../../CommonService/encryption.service';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { DIALOG_OPTIONS } from '../../../components/dialog';
import { InvoiceCompanyInfo } from './../Appointment/AppointmentModel';
import { AppointmentService } from './../Appointment/AppointmentService';
import { emr_patient_bill } from './../Billing/BillingModel';
import { BillingService } from './../Billing/BillingService';
import { PatientService } from './PatientService';
declare var $: any;

const SEARCH_DELAY = 300;

/** "Billing" tab of the patient summary. */
@Component({
    selector: 'patient-billing',
    templateUrl: './BillSummeryComponentForm.html',
    styleUrls: ['./summary-tab.scss'],
    moduleId: module.id,
    providers: [AppointmentService, BillingService, PatientService],
})
export class BillSummeryComponentForm implements OnInit, OnDestroy {
    @Input() patient: any;
    public PModel = new PaginationModel();
    public BillingList: any[] = [];
    /** Totals of all bills of the patient; undefined until they are known. */
    public Totals: { TotalBilled: number, Paid: number, Outstanding: number };
    public IsLoaded: boolean = false;
    public ControlRights: any;
    public Currency: string;
    // Dialogs
    public Form9: FormGroup;
    public BillModel = new emr_patient_bill();
    public submitted: boolean = false;
    public InvoiceBillModel: any[] = [];
    public InvoiceCompanyInfo = new InvoiceCompanyInfo();
    public SubTotal: number = 0;
    public Total: number = 0;
    public TotalDiscount: number = 0;
    public valueForUser: any;
    @ViewChild("BillContent") BillContent: TemplateRef<any>;
    private CompanyObj: any;
    private dialog: NgbModalRef;
    private searchTimer: any;
    private lastRequest: number = 0;

    constructor(private _fb: FormBuilder, private loader: LoaderService, private toastr: CommonToastrService, encrypt: EncryptionService, commonService: CommonService
        , private _PatientService: PatientService, private _BillingService: BillingService, private _AppointmentService: AppointmentService, private modalService: NgbModal) {
        this.ControlRights = commonService.ScreenRights("12");
        this.Currency = commonService.getCurrency() || 'Rs';
        this.CompanyObj = JSON.parse(encrypt.decryptionAES(localStorage.getItem('company')));
        this.valueForUser = JSON.parse(encrypt.decryptionAES(localStorage.getItem('currentUser')));
        this.PModel.SortName = "";
        this.PModel.TotalRecord = 0;
        this.PModel.VisibleColumnInfo = "BillNO#BillNO,Patient#Patient,Doctor#Doctor,Date#Date,Amount#Amount";
    }

    ngOnInit(): void {
        this.Form9 = this._fb.group({
            PatientId: ['', [Validators.required]],
            ServiceId: ['', [Validators.required]],
            BillDate: ['', [Validators.required]],
            Price: ['', [Validators.required]],
            Discount: [''],
            PaidAmount: ['', [Validators.required]],
            DoctorId: ['', [Validators.required]],
            OutstandingBalance: [''],
            Remarks: [''],
        });
        this.LoadList();
    }

    ngOnDestroy(): void {
        clearTimeout(this.searchTimer);
    }

    Money(value: any): string {
        return value === undefined || value === null ? '—' : this.Currency + ' ' + Number(value).toLocaleString('en-US');
    }

    // List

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
            .GetBillingList(this.PModel.CurrentPage, this.PModel.RecordPerPage, this.PModel.VisibleColumnInfo, this.PModel.SortName, this.PModel.SortOrder, this.PModel.SearchText, this.patient.ID).then(m => {
                if (request !== this.lastRequest) return; // a newer search is on its way
                this.PModel.TotalRecord = m.TotalRecord || 0;
                this.BillingList = m.DataList || [];
                if (m.OtherDataModel) this.Totals = m.OtherDataModel;
                else if (!this.PModel.SearchText && this.BillingList.length === this.PModel.TotalRecord) this.Totals = this.Sum(this.BillingList); // an API without the totals
                this.IsLoaded = true;
                this.loader.HideLoader();
            });
    }

    Delete(id: string): void {
        if (!confirm("Are you sure you want to delete selected record.")) return;
        this.loader.ShowLoader();
        this._BillingService.Delete(id).then(m => {
            if (m.ErrorMessage) this.toastr.Error('Error', m.ErrorMessage);
            this.LoadList();
        });
    }

    private Sum(bills: any[]): any {
        const sum = (value: (bill: any) => number) => bills.reduce((total, bill) => total + value(bill), 0);
        return { TotalBilled: sum(b => b.Amount - b.Discount), Paid: sum(b => b.PaidAmount), Outstanding: sum(b => b.OutstandingBalance) };
    }

    // Bill dialog

    NewBill(): void {
        const bill = new emr_patient_bill();
        bill.BillDate = new Date();
        bill.PatientId = this.patient.ID;
        bill.PatientName = this.patient.PatientName;
        this.OpenBill(bill);
    }

    UpdatebillRecord(id: any): void {
        this.loader.ShowLoader();
        this._BillingService.GetById(id).then(m => {
            this.loader.HideLoader();
            this.OpenBill(m.ResultSet.result);
        });
    }

    IsMissing(name: string): boolean {
        return this.submitted && this.Form9.controls[name].hasError('required');
    }

    SaveOrUpdateBill(isValid: boolean): void {
        this.submitted = true;
        if (!isValid) return;
        this.submitted = false;
        this.loader.ShowLoader();
        this._AppointmentService.SaveOrUpdatebill(this.BillModel).then(m => {
            const result = JSON.parse(m._body);
            this.loader.HideLoader();
            if (!result.IsSuccess) {
                this.toastr.Error('Error', result.ErrorMessage);
                return;
            }
            this.toastr.Success(result.Message);
            this.dialog.close();
            this.LoadList();
        });
    }

    BillCalAmount(): void {
        this.BillModel.PaidAmount = (this.BillModel.Price || 0) - (this.BillModel.Discount || 0);
        this.PaidCalAmount();
    }

    PaidCalAmount(): void {
        const bill = this.BillModel;
        bill.Discount = bill.Discount || 0;
        bill.Price = bill.Price || 0;
        bill.OutstandingBalance = bill.Price - bill.Discount - bill.PaidAmount;
    }

    LoadBillDoctor(): void {
        this.Autocomplete('#BillDoctorSearch', term => this._PatientService.DoctorSearch(term), item => {
            this.BillModel.DoctorId = item.value;
            this.BillModel.DoctorName = item.label;
        });
    }

    LoadBillService(): void {
        this.Autocomplete('#BillServiceSearch', term => this._BillingService.ServiceSearch(term, String(this.BillModel.PatientId || '')), item => {
            this.BillModel.ServiceId = item.value;
            this.BillModel.ServiceName = item.label;
            this.BillModel.Price = item.Price;
            this.BillCalAmount();
        });
    }

    private OpenBill(bill: emr_patient_bill): void {
        this.BillModel = bill;
        this.submitted = false;
        this.Form9.reset(bill);
        this.dialog = this.modalService.open(this.BillContent, DIALOG_OPTIONS);
        this.dialog.result.catch(() => { }); // dismissed
    }

    private Autocomplete(selector: string, find: (term: string) => Promise<any>, pick: (item: any) => void): void {
        const input = $(selector);
        input.autocomplete({
            classes: { 'ui-autocomplete': 'hms-results' },
            source: (request, response) => {
                this.loader.ShowLoader();
                find(request.term).then(m => {
                    response(m.ResultSet.result);
                    this.loader.HideLoader();
                });
            },
            minLength: 3,
            focus: (event, ui) => {
                event.preventDefault();
                input.val(ui.item.label);
            },
            select: (event, ui) => {
                event.preventDefault(); // the field shows the name, not the number
                input.val(ui.item.label);
                pick(ui.item);
            }
        });
    }

    // Invoice

    openInvoiceModal(InvoiceModal: TemplateRef<any>, id: any): void {
        this.loader.ShowLoader();
        this._BillingService.GetBillByPatient(id).then(m => {
            this.loader.HideLoader();
            const lines = m.IsSuccess && m.ResultSet.result;
            if (!lines || !lines.length) return;
            const first = lines[0];
            const company = new InvoiceCompanyInfo();
            company.CompanyName = first.CompanyName;
            company.CompanyAddress = first.CompanyAddress;
            company.CompanyPhone = first.CompanyPhone;
            company.CompanyEmail = first.CompanyEmail;
            company.PatientName = first.PatientName;
            company.PatientAddress = first.PatientAddress;
            company.PatientEmail = first.PatientEmail;
            company.PatientMobile = first.PatientMobile;
            company.BillDate = first.BillDate;
            company.invoiceNo = first.ID;
            if (first.CompanyLogo) company.CompanyLogo = GlobalVariable.BASE_Temp_File_URL + this.CompanyObj.CompanyID + '/' + first.CompanyLogo;
            this.InvoiceCompanyInfo = company;
            this.InvoiceBillModel = lines;
            this.SubTotal = lines.reduce((sum, x) => sum + Number(x.Price), 0);
            this.TotalDiscount = lines.reduce((sum, x) => sum + Number(x.Discount), 0);
            this.Total = this.SubTotal - this.TotalDiscount;
            this.modalService.open(InvoiceModal, DIALOG_OPTIONS).result.catch(() => { }); // dismissed
        });
    }
}
