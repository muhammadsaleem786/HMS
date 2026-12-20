import { Component, OnDestroy, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { GlobalVariable } from '../../../../AngularConfig/global';
import { CommonService } from '../../../../CommonService/CommonService';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { EncryptionService } from '../../../../CommonService/encryption.service';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { DIALOG_OPTIONS, DialogOptions, StylePatientResults, TimeNow, To24Hours, ToClock } from '../../../components/dialog';
import { emr_patient, ipd_admission } from './AdmitModel';
import { AdmitService } from './AdmitService';
declare var $: any;

type FormTab = 'detail' | 'personal' | 'health' | 'history';

// Details of the patient that are edited with the admission
const PATIENT_FIELDS = ['BloodGroupId', 'AnniversaryDate', 'ContactNo', 'EmergencyNo', 'Address', 'Notes', 'ReferredBy',
    'Illness_Diabetes', 'Illness_Tuberculosis', 'Illness_HeartPatient', 'Illness_BloodPressure', 'Illness_Migraine', 'Illness_LungsRelated', 'Illness_Other',
    'Allergies_Food', 'Allergies_Drug', 'Allergies_Other', 'Habits_Smoking', 'Habits_Drinking', 'Habits_Tobacco', 'Habits_Other',
    'MedicalHistory', 'CurrentMedication', 'HabitsHistory'];

@Component({
    selector: 'setup-AdmitComponentForm',
    templateUrl: './AdmitComponentForm.html',
    styleUrls: ['./AdmitComponentForm.scss'],
    moduleId: module.id,
    providers: [AdmitService],
})
export class AdmitComponentForm implements OnInit, OnDestroy {
    /** The "Add New Patient" dialog. */
    public Form1: FormGroup;
    /** The admission, with the patient's details on the other tabs. */
    public Form2: FormGroup;
    public Tab: FormTab = 'detail';
    public readonly Tabs: { id: FormTab, label: string }[] = [
        { id: 'detail', label: 'Patient Detail' },
        { id: 'personal', label: 'Personal Information' },
        { id: 'health', label: 'Health Information' },
        { id: 'history', label: 'Medical History' },
    ];
    public modelAdmission = new ipd_admission();
    /** Patient of the admission; an empty one until it is chosen. */
    public Patient: any = new emr_patient();
    public IsEdit: boolean = false;
    public submitted: boolean = false;
    public ControlRights: any;
    public GenderList: any[] = [];
    public DoctorList: any[] = [];
    public BloodList: any[] = [];
    public AdmissionTypeList: any[] = [];
    public BillTypeList: any[] = [];
    public TittleList: any[] = [];
    // Bed allotment
    public Allotment: any = {};
    public WardList: any[] = [];
    public RoomList: any[] = [];
    public AllBedList: any[] = [];
    public OccupiedBedIds: number[] = [];
    // New patient
    public model = new emr_patient();
    public PatientImage: string = '';
    public PatientSubmitted: boolean = false;
    @ViewChild("content") PatientContent: TemplateRef<any>;
    private patientInfo: any[] = [];
    private companyId: any;
    private sub: Subscription;

    constructor(private _CommonService: CommonService, private _fb: FormBuilder, private loader: LoaderService, private _AdmitService: AdmitService, private modalService: NgbModal
        , private toastr: CommonToastrService, encrypt: EncryptionService, private route: ActivatedRoute, private _router: Router) {
        this.ControlRights = this._CommonService.ScreenRights("11");
        this.companyId = JSON.parse(encrypt.decryptionAES(localStorage.getItem('company'))).CompanyID;
    }

    ngOnInit(): void {
        this.Form1 = this._fb.group({
            PrefixTittleId: [''],
            PatientName: [''],
            Gender: [''],
            DOB: [''],
            Age: [''],
            Email: [''],
            Mobile: ['', [Validators.required]],
            CNIC: [''],
            Notes: [''],
            MRNO: [''],
            BillTypeId: [''],
        });
        const fields: any = {
            PatientName: ['', [Validators.required]],
            AdmissionTypeId: ['', [Validators.required]],
            DoctorId: [''],
            AdmissionDate: ['', [Validators.required]],
            AdmissionTime: [''],
            Location: [''],
            ReasonForVisit: [''],
        };
        PATIENT_FIELDS.forEach(field => fields[field] = ['']);
        this.Form2 = this._fb.group(fields);
        this.sub = this.route.queryParams.pipe(filter(params => params.id)).subscribe(params => {
            this.IsEdit = params.id > 0;
            if (this.IsEdit) this.LoadAdmission(params.id);
            this.LoadBeds(this.IsEdit ? params.id : 0);
        });
        this.loadDropdown();
    }

    ngOnDestroy(): void {
        this.sub.unsubscribe();
    }

    private LoadAdmission(id: any): void {
        this.loader.ShowLoader();
        this._AdmitService.GetById(id).then(m => {
            this.loader.HideLoader();
            const admission = m.ResultSet.obj;
            admission.AdmissionTime = ToClock(admission.AdmissionTime);
            this.modelAdmission = admission;
            this.SetPatient(admission.emr_patient_mf);
        });
    }

    private loadDropdown(): void {
        this.loader.ShowLoader();
        this._AdmitService.FormLoad().then(m => {
            this.loader.HideLoader();
            if (!m.IsSuccess) return;
            this.GenderList = m.ResultSet.GenderList;
            this.DoctorList = m.ResultSet.DoctorList;
            this.BloodList = m.ResultSet.BloodList;
            this.BillTypeList = m.ResultSet.BillTypeList;
            this.TittleList = m.ResultSet.TittleList;
            this.AdmissionTypeList = m.ResultSet.AdmissionTypeList;
            if (this.IsEdit) return;
            this.model.MRNO = m.ResultSet.MRNO;
            this.model.BillTypeId = 1;
            this.model.PrefixTittleId = 1;
            this.modelAdmission.AdmissionNo = m.ResultSet.AdmissionNo;
            this.modelAdmission.AdmissionDate = new Date();
            this.modelAdmission.AdmissionTime = TimeNow();
        });
    }

    private SetPatient(patient: any): void {
        this.Patient = patient;
        this.modelAdmission.emr_patient_mf = patient;
        this.modelAdmission.PatientId = patient.ID;
        this.modelAdmission.PatientName = patient.PatientName;
        this.modelAdmission.CNIC = patient.CNIC;
        this.modelAdmission.Mobile = patient.Mobile;
    }

    SaveOrUpdate(isValid: boolean): void {
        this.submitted = true;
        if (!isValid) {
            this.Tab = 'detail'; // where the required fields are
            return;
        }
        if (!this.modelAdmission.AdmissionTime) {
            this.toastr.Error("Error", "Please select time.");
            return;
        }
        this.submitted = false;
        this.loader.ShowLoader();
        const entity = Object.assign({}, this.modelAdmission, { AdmissionTime: To24Hours(this.modelAdmission.AdmissionTime) });
        this._AdmitService.SaveOrUpdate(entity).then(m => {
            const result = JSON.parse(m._body);
            this.loader.HideLoader();
            if (!result.IsSuccess) {
                this.toastr.Error('Error', result.ErrorMessage);
                return;
            }
            this.toastr.Success(result.Message);
            this._router.navigate(['home/Admit']);
        });
    }

    Delete(): void {
        if (!confirm("Are you sure you want to delete selected record.")) return;
        this.loader.ShowLoader();
        this._AdmitService.Delete(this.modelAdmission.ID.toString()).then(m => {
            this.loader.HideLoader();
            if (m.ErrorMessage)
                this.toastr.Error('Error', m.ErrorMessage);
            else
                this._router.navigate(['home/Admit']);
        });
    }

    // Bed allotment

    private LoadBeds(id: any): void {
        this._AdmitService.WardDropDown(id).then(m => {
            if (!m.IsSuccess) return;
            this.WardList = m.ResultSet.WardList;
            this.RoomList = m.ResultSet.RoomList;
            this.AllBedList = m.ResultSet.BedList;
            this.OccupiedBedIds = m.ResultSet.OccupiedBedIds || [];
        });
    }

    get Ward(): string { return this.FindName(this.WardList, this.modelAdmission.WardTypeId) || this.FindName(this.RoomList, this.modelAdmission.RoomId); }
    get Bed(): string { return this.FindName(this.AllBedList, this.modelAdmission.BedId) || (this.modelAdmission.RoomId ? 'Room' : 'No bed selected'); }

    private FindName(list: any[], id: any): string {
        const item = id && list.find(x => x.ID == id);
        return item ? item.Value : '';
    }

    OpenAllotment(AllotNo: TemplateRef<any>): void {
        const admission = this.modelAdmission;
        this.Allotment = { TypeId: admission.TypeId, WardTypeId: admission.WardTypeId || null, BedId: admission.BedId || null, RoomId: admission.RoomId || null };
        this.modalService.open(AllotNo, DialogOptions(672)).result.catch(() => { }); // dismissed
    }

    SaveAllotment(): void {
        Object.assign(this.modelAdmission, this.Allotment);
    }

    // Patient search

    LoadPatient(): void {
        $('#PatientSearchByName').autocomplete({
            source: (request, response) => {
                this.loader.ShowLoader();
                this._AdmitService.searchByName(request.term).then(m => {
                    this.patientInfo = m.ResultSet.PatientInfo;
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
                event.preventDefault(); // it would show the ID
                this.loader.ShowLoader();
                this.modelAdmission.PatientName = ui.item.label;
                this.modelAdmission.PatientId = ui.item.value;
                this.modelAdmission.CNIC = ui.item.CNIC;
                this.modelAdmission.Mobile = ui.item.Phone;
                this._AdmitService.getPatientById(ui.item.value).then(m => {
                    this.loader.HideLoader();
                    if (m.IsSuccess) this.SetPatient(m.ResultSet.result[0].model);
                });
            }
        });
        StylePatientResults('#PatientSearchByName');
    }

    /** Offers to register a name that is not on the list. */
    onPatientNameEvent(name: string): void {
        if (!name || name === this.Patient.PatientName || this.patientInfo.some(a => a.label == name)) return;
        swal({
            title: "Are you sure?",
            text: "Are you sure to add new patient.",
            icon: "warning",
            buttons: ['Cancel', 'Yes'],
            dangerMode: true,
        }).then((willAdd) => {
            if (!willAdd) return;
            this.model.PatientName = name;
            this.OpenPatientDialog(this.PatientContent);
        });
    }

    // New patient

    openNewPatient(content: TemplateRef<any>): void {
        this.loader.ShowLoader();
        this._AdmitService.GetEMRNO().then(m => {
            this.loader.HideLoader();
            this.model = new emr_patient();
            this.model.MRNO = m.ResultSet.MRNO;
            this.BillTypeList = m.ResultSet.BillTypeList;
            this.TittleList = m.ResultSet.TittleList;
            this.model.BillTypeId = 1;
            this.model.PrefixTittleId = 1;
            this.OpenPatientDialog(content);
        });
    }

    private OpenPatientDialog(content: TemplateRef<any>): void {
        this.PatientImage = '';
        this.PatientSubmitted = false;
        this.modalService.open(content, DIALOG_OPTIONS).result.catch(() => { }); // dismissed
    }

    getImageUrlName(fileName: string): void {
        this.model.Image = fileName;
        this.PatientImage = GlobalVariable.BASE_Temp_File_URL + this.companyId + '/' + fileName;
    }

    ClearImageUrl(): void {
        this.model.Image = '';
        this.PatientImage = '';
    }

    PatientSaveOrUpdate(isValid: boolean): void {
        this.PatientSubmitted = true;
        const missing = !this.model.PatientName ? 'Patient name' : !this.model.Gender ? 'Gender' : this.model.Age == null ? 'Age' : !this.model.CNIC ? 'CNIC' : !this.model.Mobile ? 'Mobile' : '';
        if (missing) {
            this.toastr.Error('Error', missing + ' is mandatory');
            return;
        }
        if (!isValid) return;
        this.loader.ShowLoader();
        this._AdmitService.PatientSaveOrUpdate(this.model).then(m => {
            const result = JSON.parse(m._body);
            this.loader.HideLoader();
            if (!result.IsSuccess) {
                this.toastr.Error('Error', result.ErrorMessage);
                return;
            }
            this.toastr.Success(result.Message);
            this.SetPatient(result.ResultSet.CurrentModel);
            this.modalService.dismissAll();
        });
    }
}
