import { Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output, TemplateRef, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { DomSanitizer } from '@angular/platform-browser';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { GlobalVariable } from '../../../../AngularConfig/global';
import { CommonService } from '../../../../CommonService/CommonService';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { EncryptionService } from '../../../../CommonService/encryption.service';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { DoctorInfo, patientInfo } from './../Appointment/AppointmentModel';
import { AppointmentService } from './../Appointment/AppointmentService';
import { ALLERGIES, ILLNESSES } from './patient-health.component';
import { PatientService } from './PatientService';

/** The tabs and the right each one needs. */
const TABS = [
    { id: 'home', label: 'Home', icon: 'house', right: 23 },
    { id: 'vital', label: 'Vital', icon: 'activity', right: 24 },
    { id: 'basic', label: 'Basic Info', icon: 'user-round', right: 23 },
    { id: 'appointments', label: 'Appointments', icon: 'calendar-clock', right: 13 },
    { id: 'health', label: 'Health Information', icon: 'heart-pulse', right: 23 },
    { id: 'history', label: 'Medical History', icon: 'clipboard-list', right: 23 },
    { id: 'billing', label: 'Billing', icon: 'receipt-text', right: 12 },
    { id: 'documents', label: 'Documents', icon: 'folder-open', right: 25 }
];

/** Summary of one patient, in a panel over the patient list. */
@Component({
    selector: 'patient-summary',
    templateUrl: './SummeryComponentList.html',
    styleUrls: ['./SummeryComponentList.scss'],
    moduleId: module.id,
    providers: [PatientService, AppointmentService],
})
export class SummeryComponentList implements OnInit, OnDestroy {
    @Input() patientId: string;
    @Output() closed = new EventEmitter<void>();
    /** The patient's details were changed. */
    @Output() saved = new EventEmitter<void>();
    public readonly Tabs: any[];
    public Tab: string;
    public model: any;
    public Form7: FormGroup;
    public submitted: boolean = false;
    public BloodList: any[] = [];
    public GenderList: any[] = [];
    public BillTypeList: any[] = [];
    public TittleList: any[] = [];
    public PatientImage: string = '';
    public ClinicName: string;
    public Currency: string;
    public OutStdAmount: number = 0;
    public Visits: any[] = [];
    public CompanyObj: any;
    public ControlRights: any;
    // Printed prescription
    public DoctorInfo = new DoctorInfo();
    public PatientRXmodel = new patientInfo();
    public PatientVitalList: any[] = [];
    public emr_prescription_complaint_dynamicArray = [];
    public emr_prescription_diagnos_dynamicArray = [];
    public emr_prescription_investigation_dynamicArray = [];
    public emr_prescription_observation_dynamicArray = [];
    public emr_prescription_treatment_dynamicArray = [];
    @ViewChild("PrintRx") PrintRxContent: TemplateRef<any>;
    @ViewChild('sheet') private sheet: ElementRef;
    @ViewChild('body') private body: ElementRef;

    constructor(private _fb: FormBuilder, public loader: LoaderService, private _PatientService: PatientService, private sanitizer: DomSanitizer
        , public toastr: CommonToastrService, private encrypt: EncryptionService, public _CommonService: CommonService, public _AppointmentService: AppointmentService, private modalService: NgbModal) {
        const rights = JSON.parse(this.encrypt.decryptionAES(localStorage.getItem('Rights')));
        this.Tabs = TABS.filter(t => rights.indexOf(t.right) > -1);
        this.Tab = this.Tabs.length ? this.Tabs[0].id : '';
        this.ControlRights = this._CommonService.ScreenRights("11");
        this.CompanyObj = JSON.parse(this.encrypt.decryptionAES(localStorage.getItem('company')));
        this.ClinicName = this.CompanyObj.CompanyName;
        this.Currency = this._CommonService.getCurrency() || 'Rs';
    }

    ngOnInit(): void {
        document.body.style.overflow = 'hidden'; // the list behind does not scroll
        this.sheet.nativeElement.focus();
        this.Form7 = this._fb.group({
            PatientName: ['', [Validators.required]],
            Gender: ['', [Validators.required]],
            DOB: [''],
            Age: ['', [Validators.required]],
            Email: [''],
            ContactNo: [''],
            Mobile: ['', [Validators.required]],
            CNIC: ['', this.CompanyObj.IsCNICMandatory ? [Validators.required] : []],
            Notes: [''],
            MRNO: [''],
            BloodGroupId: [''],
            EmergencyNo: [''],
            Address: [''],
            ReferredBy: [''],
            AnniversaryDate: [''],
            Illness_Diabetes: [''],
            Illness_Tuberculosis: [''],
            Illness_HeartPatient: [''],
            Illness_LungsRelated: [''],
            Illness_BloodPressure: [''],
            Illness_Migraine: [''],
            Illness_Other: [''],
            Allergies_Food: [''],
            Allergies_Drug: [''],
            Allergies_Other: [''],
            Habits_Smoking: [''],
            Habits_Drinking: [''],
            Habits_Tobacco: [''],
            Habits_Other: [''],
            MedicalHistory: [''],
            CurrentMedication: [''],
            HabitsHistory: [''],
            BillTypeId: [''],
            PrefixTittleId: [''],
        });
        this.LoadPatient();
    }

    ngOnDestroy(): void {
        document.body.style.overflow = '';
    }

    @HostListener('document:keydown.escape')
    OnEscape(): void {
        if (!document.querySelector('ngb-modal-window, .swal-overlay--show-modal')) this.closed.emit(); // else Escape is for the dialog on top
    }

    get Initials(): string {
        return this.model ? this._CommonService.GetInitials(this.model.PatientName) : '';
    }

    get Gender(): string {
        const gender = this.GenderList.filter(g => g.ID == this.model.Gender)[0];
        return gender ? gender.Value : '';
    }

    get Age(): string {
        const age = this.model.Age;
        return age || age === 0 ? age + (age == 1 ? ' Year' : ' Years') : '';
    }

    /** The filled-in parts of the medical history. */
    get MedicalHistory(): { label: string, text: string }[] {
        const list = (values: any[]) => values.filter(x => !!x).join(', ');
        return [
            { label: 'Illness', text: list(ILLNESSES.filter(x => this.model[x.field]).map(x => x.label).concat(this.model.Illness_Other)) },
            { label: 'Allergies', text: list(ALLERGIES.map(x => this.model[x])) },
            { label: 'Past medical history', text: this.model.MedicalHistory },
            { label: 'Family history', text: this.model.CurrentMedication },
            { label: 'Surgical history', text: this.model.HabitsHistory }
        ].filter(x => !!x.text);
    }

    OpenTab(id: string): void {
        this.Tab = id;
        if (this.body) this.body.nativeElement.scrollTop = 0;
    }

    LoadPatient(): void {
        this.loader.ShowLoader();
        this._AppointmentService.PatientLoadById(this.patientId).then(m => {
            this.loader.HideLoader();
            const result = m.ResultSet;
            if (!result || !result.patientInfo) {
                this.toastr.Error('Error', m.ErrorMessage || 'Patient not found.');
                this.closed.emit();
                return;
            }
            this.OutStdAmount = result.PaidAndOutamount;
            this.BloodList = result.BloodList;
            this.GenderList = result.GenderList;
            this.BillTypeList = result.BillTypeList;
            this.TittleList = result.TittleList;
            this.Visits = (result.prescriptionresult || []).map(p => this.ToVisit(p));
            this.SetImage(result.patientInfo.Image, result.patientInfo);
            this.Form7.patchValue(result.patientInfo);
            this.model = result.patientInfo;
        });
    }

    SetImage(name: string, patient: any = this.model): void {
        patient.Image = name;
        this.PatientImage = name ? GlobalVariable.BASE_Temp_File_URL + this.CompanyObj.CompanyID + '/' + name : '';
    }

    SendReminder(): void {
        this.toastr.Info('Send Reminder', 'Sending payment reminders is not set up yet.');
    }

    PatientSaveOrUpdate(isValid: boolean): void {
        this.submitted = true;
        if (!isValid) {
            this.OpenTab('basic'); // all required fields are there
            return;
        }
        this.submitted = false;
        this.loader.ShowLoader();
        this._PatientService.SaveOrUpdate(this.model).then(m => {
            const result = JSON.parse(m._body);
            if (result.IsSuccess) {
                this.toastr.Success(result.Message);
                this.saved.emit();
            }
            else
                this.toastr.Error('Error', result.ErrorMessage);
            this.loader.HideLoader();
        });
    }

    private ToVisit(p: any): any {
        const line = (label: string, list: any[], field: string) => ({ label: label, text: (list || []).map(x => x[field]).filter(x => !!x).join(', ') });
        return {
            id: p.ID,
            date: p.AppointmentDate,
            paid: p.PaidAmount || 0,
            outstanding: p.OutAmount || 0,
            lines: [
                line('Rx', p.emr_prescription_treatment, 'MedicineName'),
                line('Complaint', p.emr_prescription_complaint, 'Complaint'),
                line('Diagnos', p.emr_prescription_diagnos, 'Diagnos'),
                line('Investigation', p.emr_prescription_investigation, 'Investigation'),
                line('Examination', p.emr_prescription_observation, 'Observation')
            ].filter(x => !!x.text)
        };
    }

PrintRxform(id: any) {
        this.loader.ShowLoader();
        this._AppointmentService.PrintRXById(id).then(m => {
            if (m.IsSuccess) {
                this.emr_prescription_complaint_dynamicArray = [];
                this.emr_prescription_observation_dynamicArray = [];
                this.emr_prescription_investigation_dynamicArray = [];
                this.emr_prescription_diagnos_dynamicArray = [];
                this.emr_prescription_treatment_dynamicArray = [];
                this.PatientRXmodel = new patientInfo();
                this.PatientVitalList = [];
                if (m.ResultSet.doctor.length > 0)
                    this.DoctorInfo = m.ResultSet.doctor[0];
                if (this.DoctorInfo.HeaderDescription) {
                    this.DoctorInfo.safeHeaderDescription = this.sanitizer.bypassSecurityTrustHtml(this.DoctorInfo.HeaderDescription);
                }
                if (this.DoctorInfo.HeaderDescriptionUrdu) {
                    this.DoctorInfo.safeHeaderDescriptionUrdu = this.sanitizer.bypassSecurityTrustHtml(this.DoctorInfo.HeaderDescriptionUrdu);
                }
                if (this.DoctorInfo == null || this.DoctorInfo == undefined) {
                    this.DoctorInfo.Name = "";
                    this.DoctorInfo.Designation = "";
                    this.DoctorInfo.Qualification = "";
                    this.DoctorInfo.PhoneNo = "";
                    this.DoctorInfo.TemplateId = "";
                }
                this.PatientRXmodel.PatientName = m.ResultSet.result.PatientName;
                this.PatientRXmodel.Notes = m.ResultSet.result.Notes;
                this.PatientRXmodel.Gender = m.ResultSet.result.Gender;
                this.PatientRXmodel.Mobile = m.ResultSet.result.Mobile;
                this.PatientRXmodel.Notes = m.ResultSet.result.Notes;
                this.PatientRXmodel.FollowUpDate = m.ResultSet.result.FollowUpDate;
                if (m.ResultSet.result.ClinicalNote) {
                    this.PatientRXmodel.safeClinicalNote = this.sanitizer.bypassSecurityTrustHtml(m.ResultSet.result.ClinicalNote);
                }
                if (m.ResultSet.result.PlanNote) {
                    this.PatientRXmodel.safePlanNote = this.sanitizer.bypassSecurityTrustHtml(m.ResultSet.result.PlanNote);
                }
                var Weight = m.ResultSet.vitallist.filter(a => a.Name == "Weight");
                if (Weight.length == 0)
                    this.PatientRXmodel.Weight = "";
                else
                    this.PatientRXmodel.Weight = Weight[0].Measure;
                if (m.ResultSet.result.ClinicIogo != null)
                    this.PatientRXmodel.ClinicIogo = GlobalVariable.BASE_Temp_File_URL + this.CompanyObj.CompanyID + '/' + m.ResultSet.result.ClinicIogo;
                this.PatientRXmodel.Age = m.ResultSet.result.Age;
                this.PatientRXmodel.AppointmentDate = this._CommonService.GetFormatDate(m.ResultSet.result.AppointmentDate);
                this.PatientVitalList = m.ResultSet.vitallist;
                if (m.ResultSet.result.emr_prescription_complaint != null) {
                    m.ResultSet.result.emr_prescription_complaint.forEach((item, index) => {
                        this.emr_prescription_complaint_dynamicArray.push(item);
                    });
                }
                if (m.ResultSet.result.emr_prescription_diagnos != null) {
                    m.ResultSet.result.emr_prescription_diagnos.forEach((item, index) => {
                        this.emr_prescription_diagnos_dynamicArray.push(item);
                    });
                }
                if (m.ResultSet.result.emr_prescription_investigation != null) {
                    m.ResultSet.result.emr_prescription_investigation.forEach((item, index) => {
                        this.emr_prescription_investigation_dynamicArray.push(item);
                    });
                }
                if (m.ResultSet.result.emr_prescription_observation != null) {

                    m.ResultSet.result.emr_prescription_observation.forEach((item, index) => {
                        this.emr_prescription_observation_dynamicArray.push(item);
                    });
                }
                if (m.ResultSet.result.emr_prescription_treatment != null) {
                    m.ResultSet.result.emr_prescription_treatment.forEach((item, index) => {
                        var medicineName = m.ResultSet.MedicineList.filter(a => a.Id == item.MedicineId && a.Medicine == item.MedicineName)[0];
                        if (medicineName != null && medicineName != undefined) {
                            item.MedicineName = medicineName.Medicine;
                            item.MedicineType = medicineName.Type;
                            item.TypeId = medicineName.TypeId;
                        }
                        else
                            item.MedicineName = item.MedicineName;
                        this.emr_prescription_treatment_dynamicArray.push(item);
                    });
                }
                this.modalService.open(this.PrintRxContent, { size: 'lg' });
            } else
                this.toastr.Error('Error', m.ErrorMessage);
            this.loader.HideLoader();
        });
    }
    getDurationInUrdu(value: string): string {
        switch (value) {
            case 'Day (s)':
                return 'دن';
            case 'Week (s)':
                return 'ہفتہ';
            case 'Month (s)':
                return 'مہینہ';
            case 'Daily':
                return 'روزانہ';
            case 'Weekly':
                return 'ہفتہ وار';
            case 'Monthly':
                return 'ماہانہ';
            case 'Continuously':
                return 'مسلسل';
            case 'When Required':
                return 'جب ضرورت ہو';
            case 'STAT':
                return 'فوری';
            case 'PRN':
                return 'حسبِ ضرورت';
            default:
                return value;
        }
    }
}
