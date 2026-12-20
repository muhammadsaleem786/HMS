import { Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { CommonService } from '../../../../CommonService/CommonService';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { EncryptionService } from '../../../../CommonService/encryption.service';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { TimeNow, To24Hours } from '../../../components/dialog';
import { emr_Appointment } from './../Appointment/AppointmentModel';
import { AppointmentService } from './../Appointment/AppointmentService';
import { AdmissionTab } from './admission-tab';
import { AdmitSummeryComponentList } from './AdmitSummeryComponentList';

/** "Consultant Register" tab of an admission: the visits of the doctors. */
@Component({
    templateUrl: './AdmitDetailComponentList.html',
    moduleId: module.id,
    providers: [AppointmentService],
})
export class AdmitDetailComponentList extends AdmissionTab implements OnInit {
    public Visits: any[] = [];
    public VisitRights: any;
    public ClinicName: string;
    // Add Visit Detail
    public model = new emr_Appointment();
    public VisitList: any[] = [];
    public DoctorList: any[] = [];
    @ViewChild('NewVisit') NewVisit: TemplateRef<any>;

    constructor(loader: LoaderService, toastr: CommonToastrService, modalService: NgbModal, encrypt: EncryptionService, private _CommonService: CommonService
        , public admission: AdmitSummeryComponentList, private _AppointmentService: AppointmentService) {
        super(loader, toastr, modalService, "PatientName#PatientName,AppointmentTime#AppointmentTime");
        this.ClinicName = JSON.parse(encrypt.decryptionAES(localStorage.getItem('company'))).CompanyName;
        this.VisitRights = _CommonService.ScreenRights("39");
    }

    ngOnInit(): void {
        this.LoadList();
    }

    LoadList(): void {
        this.ShowList(this._AppointmentService.AdmitAppointmentLoad(this.PModel.CurrentPage, this.PModel.RecordPerPage, this.PModel.VisibleColumnInfo, this.PModel.SortName, this.PModel.SortOrder, this.PModel.SearchText, this.PatientId, this.AdmitId),
            rows => this.Visits = rows.map(x => Object.assign({}, x, { Time: this._CommonService.GetTimeLabel(x.AppointmentTime) })));
    }

    Delete(id: any): void {
        this.ConfirmDelete(() => this._AppointmentService.DeleteAppoint(id));
    }

    OpenVisitModal(): void {
        this.Wait(this._AppointmentService.GetAdmitAppointmentDropdown(this.PatientId), m => {
            if (!m.IsSuccess) return;
            this.VisitList = m.ResultSet.VisitList;
            this.DoctorList = m.ResultSet.DoctorList;
            this.model = new emr_Appointment();
            this.model.AppointmentDate = new Date();
            this.model.AppointmentTime = TimeNow();
            this.OpenDialog(this.NewVisit, 672);
        });
    }

    SaveVisit(): void {
        this.submitted = true;
        if (!this.model.AppointmentDate || !this.model.AppointmentTime || !this.model.DoctorId) return;
        this.Save(this._AppointmentService.AppSaveOrUpdate(Object.assign({}, this.model, {
            PatientId: Number(this.PatientId), AdmissionId: this.AdmitId, IsAdmission: true, IsAdmit: false, AppointmentTime: To24Hours(this.model.AppointmentTime)
        })));
    }
}
