import { Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { GlobalVariable } from '../../../../AngularConfig/global';
import { CommonService } from '../../../../CommonService/CommonService';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { EncryptionService } from '../../../../CommonService/encryption.service';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { AdmissionTab } from './admission-tab';
import { ipd_admission_imaging } from './AdmitModel';
import { AdmitService } from './AdmitService';

/** "Imaging" tab of an admission. */
@Component({
    templateUrl: './AdmitImagingList.html',
    moduleId: module.id,
    providers: [AdmitService],
})
export class AdmitImagingList extends AdmissionTab implements OnInit {
    public ImagingList: any[] = [];
    public ControlRights: any;
    // Imaging Request
    public model = new ipd_admission_imaging();
    public ImagingTypeList: any[] = [];
    public StatusList: any[] = [];
    public ResultList: any[] = [];
    @ViewChild('Imaging') Imaging: TemplateRef<any>;
    private fileUrl: string;

    constructor(loader: LoaderService, toastr: CommonToastrService, modalService: NgbModal, commonService: CommonService, encrypt: EncryptionService, private _AdmitService: AdmitService) {
        super(loader, toastr, modalService, "Requested#Requested,ImagingType#ImagingType,Notes#Notes");
        this.ControlRights = commonService.ScreenRights("41");
        this.fileUrl = GlobalVariable.BASE_Temp_File_URL + JSON.parse(encrypt.decryptionAES(localStorage.getItem('company'))).CompanyID + '/';
    }

    ngOnInit(): void {
        this.LoadList();
    }

    LoadList(): void {
        this.ShowList(this._AdmitService.GetImagingList(this.PModel.CurrentPage, this.PModel.RecordPerPage, this.PModel.VisibleColumnInfo, this.PModel.SortName, this.PModel.SortOrder, this.PModel.SearchText, this.AdmitId, this.PatientId),
            rows => this.ImagingList = rows.map(x => Object.assign({}, x, { Url: x.Image ? this.fileUrl + x.Image : '' })));
    }

    Delete(id: any): void {
        this.ConfirmDelete(() => this._AdmitService.DeleteImaging(id));
    }

    OpenImaging(): void {
        this.Wait(this._AdmitService.GetAppointmentList(this.PatientId), m => {
            if (m.IsSuccess) this.ShowRequest(new ipd_admission_imaging(), m.ResultSet);
        });
    }

    Edit(id: any): void {
        this.Wait(this._AdmitService.ImagingGetById(id, this.PatientId), m => this.ShowRequest(m.ResultSet.Result, m.ResultSet));
    }

    private ShowRequest(model: ipd_admission_imaging, lists: any): void {
        this.model = model;
        this.ImagingTypeList = lists.ImagingTypeList;
        this.StatusList = lists.StatusList;
        this.ResultList = lists.ResultList;
        this.OpenDialog(this.Imaging, 576);
    }

    SaveImaging(): void {
        this.submitted = true;
        if (!this.model.ImagingTypeId || !this.model.StatusId || !this.model.ResultId) return;
        this.model.AdmissionId = this.AdmitId;
        this.model.PatientId = this.PatientId;
        this.Save(this._AdmitService.ImagingSaveOrUpdate(this.model));
    }
}
