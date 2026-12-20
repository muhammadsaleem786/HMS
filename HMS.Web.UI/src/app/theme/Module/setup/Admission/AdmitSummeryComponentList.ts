import { Component, OnDestroy, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { GlobalVariable } from '../../../../AngularConfig/global';
import { CommonService } from '../../../../CommonService/CommonService';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { EncryptionService } from '../../../../CommonService/encryption.service';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { ToClock } from '../../../components/dialog';
import { AppointmentService } from './../Appointment/AppointmentService';
import { AdmissionBox } from './admission-tab';
import { emr_patient, ipd_diagnosis } from './AdmitModel';
import { AdmitService } from './AdmitService';
import { PatientAmountSummaryService } from './PatientAmountSummaryService';

const HOME = '/home/AdmitSummary';

/** An admission: its patient, amounts and tabs. The overview is shown here, the other tabs in the router-outlet. */
@Component({
    templateUrl: './AdmitSummeryComponentList.html',
    styleUrls: ['./AdmitSummeryComponentList.scss'],
    moduleId: module.id,
    providers: [AdmitService, AppointmentService],
})
export class AdmitSummeryComponentList extends AdmissionBox implements OnInit, OnDestroy {
    /** Path, label and screen right of the tabs. */
    public readonly Tabs = [
        { path: '', label: 'Overview', right: 48 },
        { path: 'AdmitNote', label: 'Nurse Notes', right: 44 },
        { path: 'AdmitMedication', label: 'Medication', right: 40 },
        { path: 'AdmitDetail', label: 'Consultant Register', right: 39 },
        { path: 'AdmitLabs', label: 'Labs', right: 42 },
        { path: 'AdmitImaging', label: 'Imaging', right: 41 },
        { path: 'PatientInfo', label: 'Medical History', right: 23 },
        { path: 'AdmitDocSummery', label: 'Documents', right: 25 },
        { path: 'AdmitCharge', label: 'Charges', right: 47 },
    ];
    public Tab: string = '';
    public Rights: any;
    public Currency: string;
    public IsLoaded: boolean = false;
    public model: any = new emr_patient();
    public Admission: any = {};
    public GenderName: string = '';
    public Initials: string = '';
    public PatientImage: string = '';
    public ProcedureAmount: number = 0;
    public PayAmount: number = 0;
    public DueAmount: number = 0;
    // Overview
    public PrimaryList: any[] = [];
    public SecondaryList: any[] = [];
    public AllergyList: any[] = [];
    public HistoryList: { label: string, text: string }[] = [];
    public InputOutputList: any[] = [];
    public MedicationLogList: any[] = [];
    public MedicationList: any[] = [];
    public DocumentList: any[] = [];
    public NotesList: any[] = [];
    // Diagnosis and allergy dialog
    public diagnosisModel = new ipd_diagnosis();
    @ViewChild('PrimaryModal') PrimaryModal: TemplateRef<any>;
    private fileUrl: string;
    private subscriptions = new Subscription();

    constructor(loader: LoaderService, toastr: CommonToastrService, modalService: NgbModal, encrypt: EncryptionService, private _CommonService: CommonService
        , private amounts: PatientAmountSummaryService, private _AdmitService: AdmitService, private _AppointmentService: AppointmentService, private _router: Router) {
        super(loader, toastr, modalService);
        this.Rights = JSON.parse(encrypt.decryptionAES(localStorage.getItem('Rights')));
        this.Currency = _CommonService.getCurrency() || 'Rs';
        this.fileUrl = GlobalVariable.BASE_Temp_File_URL + JSON.parse(encrypt.decryptionAES(localStorage.getItem('company'))).CompanyID + '/';
    }

    ngOnInit(): void {
        this.ShowTab();
        this.Refresh();
        this.subscriptions.add(this._router.events.pipe(filter(event => event instanceof NavigationEnd)).subscribe(() => {
            this.ShowTab();
            if (!this.Tab) this.Refresh(); // the other tabs change what the overview shows
        }));
        this.subscriptions.add(this.amounts.amount$.subscribe(x => this.SetAmounts(x.procedureAmount, x.payAmount, x.discountAmount)));
    }

    ngOnDestroy(): void {
        this.subscriptions.unsubscribe();
    }

    get IsDischarged(): boolean { return this.model.DischargeDate != null; }
    /** For the heads of the dialogs. */
    get PatientLine(): string { return [this.model.PatientName, this.model.AdmissionNo].filter(x => x).join(' · '); }
    get Place(): string { return [this.Admission.Ward, this.Admission.Bed, this.Admission.Room].filter(x => x).join(' › '); }

    HasRight(right: number): boolean { return this.Rights.indexOf(right) > -1; }

    OpenTab(path: string): void {
        this._router.navigate([path ? HOME + '/' + path : HOME]);
    }

    private ShowTab(): void {
        this.Tab = this._router.url.split(/[?#]/)[0].split('/')[3] || '';
    }

    Refresh(): void {
        this.Wait(this._AppointmentService.AdmitPatientLoadById(this.PatientId, this.AdmitId), m => {
            const data = m.ResultSet;
            this.model = Object.assign(data.patientInfo, { AdmissionNo: data.AdmissionNo, DischargeDate: data.DischargeDate });
            this.Admission = Object.assign({}, data.Admission, { Time: ToClock(data.Admission.AdmissionTime), Days: this.CountDays(data.Admission.AdmissionDate, data.DischargeDate) });
            this.GenderName = ['', 'Male', 'Female', 'Other'][this.model.Gender] || '';
            this.Initials = this._CommonService.GetInitials(this.model.PatientName);
            this.PatientImage = this.model.Image ? this.fileUrl + this.model.Image : '';
            this.SetAmounts(data.procedureAmount, data.payAmount, data.discountAmount);
            this.ShowDiagnosis(data.Diagnosislist);
            this.HistoryList = [
                { label: 'Past Medical History', text: this.model.MedicalHistory },
                { label: 'Family History', text: this.model.CurrentMedication },
                { label: 'Surgical History', text: this.model.HabitsHistory }
            ].filter(x => x.text);
            this.InputOutputList = data.InputOutputList;
            this.MedicationLogList = data.MedicationLogList;
            this.NotesList = data.NotesList;
            this.DocumentList = data.DocumentList.map(x => Object.assign({}, x, { Url: x.DocumentUpload ? this.fileUrl + x.DocumentUpload : '' }));
            this.IsLoaded = true;
        });
        this._AdmitService.GetMedicationList(1, 10, "Name#Name", "", "", "", this.AdmitId, this.PatientId).then(m => {
            this.MedicationList = (m.DataList || []).filter(x => x.IsActive);
        });
    }

    private SetAmounts(procedure: number, paid: number, discount: number): void {
        this.ProcedureAmount = procedure || 0;
        this.PayAmount = paid || 0;
        this.DueAmount = Math.max(0, this.ProcedureAmount - this.PayAmount - (discount || 0));
    }

    private CountDays(from: any, to: any): number {
        const start = new Date(from), end = to ? new Date(to) : new Date();
        return Math.max(0, Math.round((end.setHours(0, 0, 0, 0) - start.setHours(0, 0, 0, 0)) / (24 * 60 * 60 * 1000)));
    }

    // Diagnosis and allergies

    private ShowDiagnosis(list: any[]): void {
        this.PrimaryList = list.filter(a => a.IsType == "P");
        this.SecondaryList = list.filter(a => a.IsType == "S");
        this.AllergyList = list.filter(a => a.IsType == "A");
    }

    get DiagnosisTitle(): string {
        return this.diagnosisModel.IsType === 'P' ? 'Add Primary Diagnosis' : this.diagnosisModel.IsType === 'S' ? 'Add Secondary Diagnosis' : 'Add Allergy';
    }

    AddDiagnosis(type: 'P' | 'S' | 'A'): void {
        this.diagnosisModel = new ipd_diagnosis();
        this.diagnosisModel.Date = new Date();
        this.diagnosisModel.IsType = type;
        this.OpenDialog(this.PrimaryModal, 576);
    }

    SaveDiagnosis(): void {
        this.submitted = true;
        if (!this.diagnosisModel.Description) return;
        this.diagnosisModel.PatientId = this.PatientId;
        this.diagnosisModel.AdmissionId = this.AdmitId;
        this.Save(this._AdmitService.DiagnosisSaveOrUpdate(this.diagnosisModel));
    }
}
