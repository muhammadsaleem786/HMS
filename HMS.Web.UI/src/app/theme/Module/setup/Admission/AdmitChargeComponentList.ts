import { Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { GlobalVariable } from '../../../../AngularConfig/global';
import { CommonService } from '../../../../CommonService/CommonService';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { EncryptionService } from '../../../../CommonService/encryption.service';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { BillingService } from '../Billing/BillingService';
import { AdmissionBox } from './admission-tab';
import { ipd_admission_charges, ipd_payment } from './AdmitModel';
import { AdmitService } from './AdmitService';
import { PatientAmountSummaryService } from './PatientAmountSummaryService';

const CASH = 2;

/** "Charges" tab of an admission: procedures, charges and payments. */
@Component({
    templateUrl: './AdmitChargeComponentList.html',
    styleUrls: ['./AdmitChargeComponentList.scss'],
    moduleId: module.id,
    providers: [AdmitService, BillingService],
})
export class AdmitChargeComponentList extends AdmissionBox implements OnInit {
    /** Boxes with the fields of ipd_admission_charges. */
    public readonly Sections = [
        { name: 'General Charges', icon: 'receipt-text', tone: 'teal', fields: [{ name: 'AnnualPE', label: 'Annual PE' }, { name: 'General', label: 'General' }, { name: 'Medical', label: 'Medical' }] },
        { name: 'ICU Charges', icon: 'activity', tone: 'info', fields: [{ name: 'ICUCharges', label: 'ICU charges' }] },
        { name: 'Private Charges', icon: 'bed-double', tone: 'warning', fields: [{ name: 'ExamRoom', label: 'Exam room' }, { name: 'PrivateWard', label: 'Private Ward' }, { name: 'RIP', label: 'RIP' }] },
        { name: 'Other All Charges', icon: 'receipt-text', tone: 'danger', fields: [{ name: 'OtherAllCharges', label: 'Other All charges' }] },
    ];
    public model = new ipd_admission_charges();
    public ChargeRights: any;
    public PaymentRights: any;
    public Currency: string;
    public DischargeDate: any;
    public ProcedureCount: number = 0;
    public ProcedureTotal: number = 0;
    public PaymentList: any[] = [];
    public PaymentTotal: number = 0;
    public IsLoaded: boolean = false;
    // Payment dialog
    public Payments: any[] = [];
    public PaymentMethodList: any[] = [];
    public IsNewPayment: boolean = true;
    @ViewChild('NewPayment') NewPayment: TemplateRef<any>;
    // Invoice
    public invoiceModel: any;
    public ProcedureItem: any[] = [];
    public ProcedureMedicine: any[] = [];
    public ProcedurePayment: any[] = [];
    private fileUrl: string;

    constructor(loader: LoaderService, toastr: CommonToastrService, modalService: NgbModal, commonService: CommonService, encrypt: EncryptionService
        , private amounts: PatientAmountSummaryService, private _AdmitService: AdmitService, private _BillingService: BillingService) {
        super(loader, toastr, modalService);
        this.ChargeRights = commonService.ScreenRights("47");
        this.PaymentRights = commonService.ScreenRights("75");
        this.Currency = commonService.getCurrency() || 'Rs';
        this.fileUrl = GlobalVariable.BASE_Temp_File_URL + JSON.parse(encrypt.decryptionAES(localStorage.getItem('company'))).CompanyID + '/';
    }

    ngOnInit(): void {
        this.GetCharge();
        this.LoadPayment();
    }

    get IsDischarged(): boolean { return this.DischargeDate != null; }

    protected Refresh(): void { this.LoadPayment(); }

    // Charges

    private GetCharge(): void {
        this.Wait(this._AdmitService.ChargeGetById(this.AdmitId, this.PatientId), m => {
            this.model = m.ResultSet.Result || new ipd_admission_charges();
            this.DischargeDate = m.ResultSet.dischargeInfo.DischargeDate;
        });
    }

    Amounts(section: any): number[] { return section.fields.map(x => Number(this.model[x.name]) || 0).filter(x => x > 0); }
    Total(section: any): number { return this.Amounts(section).reduce((sum, x) => sum + x, 0); }
    CountLabel(count: number): string { return count + (count === 1 ? ' charge' : ' charges'); }

    SaveCharges(): void {
        this.model.AdmissionId = this.AdmitId;
        this.model.PatientId = this.PatientId;
        this.Save(this._AdmitService.ChargeSaveOrUpdate(this.model), () => this.GetCharge());
    }

    // Payments

    /** Also brings the amounts above the tabs up to date. */
    LoadPayment(): void {
        this._AdmitService.PaymentList(this.AdmitId, this.PatientId).then(m => {
            const data = m.ResultSet;
            if (!data || !data.result) return;
            this.PaymentList = data.result;
            this.PaymentTotal = data.payAmount || 0;
            this.ProcedureTotal = (data.ProcedureAmount || 0) - (data.discountAmount || 0);
            this.amounts.updateAmount({ procedureAmount: Number(data.ProcedureAmount || 0), payAmount: Number(data.payAmount || 0), discountAmount: Number(data.discountAmount || 0) });
            this.IsLoaded = true;
        });
    }

    AddNewPayment(): void {
        this.Wait(this._AdmitService.PaymentFormLoad(), m => {
            if (!m.IsSuccess) return;
            this.PaymentMethodList = m.ResultSet.paymentList;
            this.IsNewPayment = true;
            this.Payments = [];
            this.AddPayment();
            this.OpenDialog(this.NewPayment, 896);
        });
    }

    EditPayment(id: any): void {
        this.Wait(this._AdmitService.EditPaymentById(id), m => {
            if (!m.IsSuccess) return;
            this.PaymentMethodList = m.ResultSet.paymentList;
            this.IsNewPayment = false;
            this.Payments = [m.ResultSet.payment];
            this.OpenDialog(this.NewPayment, 896);
        });
    }

    DeletePayment(id: any): void {
        this.ConfirmDelete(() => this._AdmitService.DeletePayment(id));
    }

    AddPayment(): void {
        const payment = new ipd_payment();
        payment.PaymentDate = new Date();
        payment.PaymentMethodID = CASH;
        this.Payments.push(payment);
    }

    SavePayments(): void {
        const undated = this.Payments.findIndex(x => !x.PaymentDate);
        if (undated > -1) {
            this.toastr.Error('Error', 'Payment date is required at the row no. ' + (undated + 1));
            return;
        }
        if (!this.Payments.length) return;
        this.Save(this._AdmitService.PaymentSaveOrUpdateList(this.Payments.map(x => Object.assign(new ipd_payment(), {
            ID: x.ID, CompanyId: x.CompanyId, AdmissionId: this.AdmitId, PatientId: this.PatientId, PaymentMethodID: x.PaymentMethodID,
            PaymentDate: new Date(x.PaymentDate), Amount: x.Amount, Notes: x.Notes
        }))));
    }

    // Invoice

    get TotalAmount(): number {
        return (this.ProcedurePayment || []).reduce((sum, item) => sum + (Number(item.Amount) || 0), 0);
    }

    openInvoiceModal(InvoiceModal: TemplateRef<any>): void {
        this.Wait(this._BillingService.GetIPDBillingList(this.PatientId, this.AdmitId), m => {
            if (!m.IsSuccess) return;
            this.invoiceModel = m.ResultSet.result[0][0] || {};
            this.ProcedureItem = m.ResultSet.result[1];
            this.ProcedureMedicine = m.ResultSet.result[2];
            this.ProcedurePayment = m.ResultSet.result[3];
            if (this.invoiceModel.CompanyLogo) this.invoiceModel.CompanyLogo = this.fileUrl + this.invoiceModel.CompanyLogo;
            this.OpenDialog(InvoiceModal, 896);
        });
    }
}
