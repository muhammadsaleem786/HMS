import { Component, EventEmitter, Input, Output, TemplateRef, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { GlobalVariable } from '../../../../AngularConfig/global';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { EncryptionService } from '../../../../CommonService/encryption.service';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { DialogBox } from '../../../components/dialog-box';
import { emr_patient } from '../Appointment/AppointmentModel';
import { AppointmentService } from '../Appointment/AppointmentService';

const REQUIRED = ['PatientName', 'Gender', 'Age', 'Mobile'];
const OPTIONAL = ['DOB', 'Email', 'CNIC', 'Image', 'Notes', 'MRNO', 'BillTypeId', 'PrefixTittleId', 'Father_Husband', 'Address'];

/** "Add New Patient" dialog of other screens; gives them the patient that was saved. */
@Component({
    selector: 'new-patient-dialog',
    templateUrl: './new-patient-dialog.component.html',
    providers: [AppointmentService]
})
export class NewPatientDialogComponent extends DialogBox {
    @Input() genders: any[] = [];
    @Input() note: string;
    @Output() saved = new EventEmitter<any>();
    @ViewChild('PatientModal') PatientModal: TemplateRef<any>;
    public Form1: FormGroup;
    public model = new emr_patient();
    public BillTypeList: any[] = [];
    public TittleList: any[] = [];
    public PatientImage: string = '';
    public CompanyObj: any;

    constructor(loader: LoaderService, toastr: CommonToastrService, modalService: NgbModal, encrypt: EncryptionService, fb: FormBuilder, private _AppointmentService: AppointmentService) {
        super(loader, toastr, modalService);
        this.CompanyObj = JSON.parse(encrypt.decryptionAES(localStorage.getItem('company')));
        const fields: any = {};
        REQUIRED.forEach(name => fields[name] = ['', [Validators.required]]);
        OPTIONAL.forEach(name => fields[name] = ['']);
        this.Form1 = fb.group(fields);
    }

    Open(): void {
        this.Wait(this._AppointmentService.GetEMRNO(), m => {
            this.BillTypeList = m.ResultSet.BillTypeList;
            this.TittleList = m.ResultSet.TittleList;
            this.model = Object.assign(new emr_patient(), { MRNO: m.ResultSet.MRNO, BillTypeId: 1, PrefixTittleId: 1 });
            if (this.genders.length === 1) {
                this.model.Gender = this.genders[0].ID;
                this.SetTitle(this.model.Gender);
            }
            this.SetPhoto('');
            this.OpenDialog(this.PatientModal, 896);
        });
    }

    /** Mr. or Ms., when the title is one of the two. */
    SetTitle(gender: any): void {
        const id = Number(gender), title = Number(this.model.PrefixTittleId);
        if ((id === 1 || id === 2) && (title === 1 || title === 2)) this.model.PrefixTittleId = id;
    }

    SetPhoto(fileName: string): void {
        this.model.Image = fileName;
        this.PatientImage = fileName ? GlobalVariable.BASE_Temp_File_URL + this.CompanyObj.CompanyID + '/' + fileName : '';
    }

    SavePatient(isValid: boolean): void {
        this.submitted = true;
        if (!isValid) return;
        if (this.CompanyObj.IsCNICMandatory && !this.model.CNIC) {
            this.toastr.Error("Error", "Please enter CNIC.");
            return;
        }
        this.Wait(this._AppointmentService.IsPhoneExist(this.model.Mobile), m => {
            if (!m.IsSuccess) {
                this.AddPatient();
                return;
            }
            swal({
                title: "Are you sure?",
                text: "Are you sure want to add another patient against this " + this.model.Mobile,
                icon: "warning",
                buttons: ['Cancel', 'Yes'],
                dangerMode: true,
            }).then(willAdd => {
                if (willAdd) this.AddPatient();
            });
        });
    }

    private AddPatient(): void {
        this.Save(this._AppointmentService.SaveOrUpdate(this.model), result => this.saved.emit(result.ResultSet.CurrentModel));
    }

    protected Refresh(): void { } // "saved" has the patient
}
