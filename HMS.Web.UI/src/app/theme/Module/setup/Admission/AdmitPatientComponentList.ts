import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { GlobalVariable } from '../../../../AngularConfig/global';
import { CommonService } from '../../../../CommonService/CommonService';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { EncryptionService } from '../../../../CommonService/encryption.service';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { AppointmentService } from './../Appointment/AppointmentService';
import { AdmissionBox } from './admission-tab';
import { AdmitService } from './AdmitService';
import { AdmitSummeryComponentList } from './AdmitSummeryComponentList';

const REQUIRED = ['PatientName', 'Gender', 'Age', 'Mobile'];
const OPTIONAL = ['DOB', 'Email', 'CNIC', 'Notes', 'MRNO', 'BloodGroupId', 'ContactNo', 'EmergencyNo', 'Address', 'ReferredBy', 'AnniversaryDate',
    'Illness_Diabetes', 'Illness_Tuberculosis', 'Illness_HeartPatient', 'Illness_LungsRelated', 'Illness_BloodPressure', 'Illness_Migraine', 'Illness_Other',
    'Allergies_Food', 'Allergies_Drug', 'Allergies_Other', 'Habits_Smoking', 'Habits_Drinking', 'Habits_Tobacco', 'Habits_Other',
    'MedicalHistory', 'CurrentMedication', 'HabitsHistory', 'BillTypeId', 'PrefixTittleId'];

/** "Medical History" tab of an admission: the record of the patient and the appointments. */
@Component({
    templateUrl: './AdmitPatientComponentList.html',
    styleUrls: ['./AdmitPatientComponentList.scss'],
    moduleId: module.id,
    providers: [AdmitService, AppointmentService],
})
export class AdmitPatientComponentList extends AdmissionBox implements OnInit {
    public Form7: FormGroup;
    public model: any;
    public BasicOpen: boolean = false;
    public DischargeDate: any;
    public VisitRights: any;
    public HasAppointments: boolean;
    public PatientImage: string = '';
    public GenderList: any[] = [];
    public BloodList: any[] = [];
    public BillTypeList: any[] = [];
    public TittleList: any[] = [];
    private fileUrl: string;
    private genderIds: any;

    constructor(loader: LoaderService, toastr: CommonToastrService, modalService: NgbModal, commonService: CommonService, encrypt: EncryptionService, fb: FormBuilder
        , private admission: AdmitSummeryComponentList, private _AdmitService: AdmitService, private _AppointmentService: AppointmentService) {
        super(loader, toastr, modalService);
        this.VisitRights = commonService.ScreenRights("39");
        this.HasAppointments = admission.HasRight(13);
        this.genderIds = JSON.parse(encrypt.decryptionAES(localStorage.getItem('currentUser'))).IsGenderDropdown;
        this.fileUrl = GlobalVariable.BASE_Temp_File_URL + JSON.parse(encrypt.decryptionAES(localStorage.getItem('company'))).CompanyID + '/';
        const fields: any = {};
        REQUIRED.forEach(name => fields[name] = ['', [Validators.required]]);
        OPTIONAL.forEach(name => fields[name] = ['']);
        this.Form7 = fb.group(fields);
    }

    ngOnInit(): void {
        this.Wait(this._AppointmentService.AdmitPatientLoadById(this.PatientId, this.AdmitId), m => {
            const data = m.ResultSet;
            this.GenderList = this.genderIds ? data.GenderList.filter(x => this.genderIds.includes(x.ID)) : data.GenderList;
            this.BloodList = data.BloodList;
            this.BillTypeList = data.BillTypeList;
            this.TittleList = data.TittleList;
            this.DischargeDate = data.DischargeDate;
            this.Form7.patchValue(data.patientInfo); // now, not while the page is drawn: the form shows its state before its fields
            this.model = data.patientInfo;
            this.SetPhoto(this.model.Image);
        });
    }

    SetPhoto(fileName: string): void {
        this.model.Image = fileName;
        this.PatientImage = fileName ? this.fileUrl + fileName : '';
    }

    SavePatient(isValid: boolean): void {
        this.submitted = true;
        if (!isValid) {
            this.BasicOpen = true; // where the required fields are
            return;
        }
        this.Save(this._AdmitService.PatientSaveOrUpdate(this.model));
    }

    /** Back to the overview, as before. */
    protected Refresh(): void { this.admission.OpenTab(''); }
}
