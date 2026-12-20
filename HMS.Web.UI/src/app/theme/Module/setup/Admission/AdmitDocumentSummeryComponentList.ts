import { Component, OnDestroy, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { GlobalVariable } from '../../../../AngularConfig/global';
import { CommonService } from '../../../../CommonService/CommonService';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { EncryptionService } from '../../../../CommonService/encryption.service';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { emr_document } from './../Appointment/AppointmentModel';
import { AppointmentService } from './../Appointment/AppointmentService';
import { AdmissionTab } from './admission-tab';
import { AdmitSummeryComponentList } from './AdmitSummeryComponentList';

const SEARCH_DELAY = 300;

/** "Documents" tab of an admission. */
@Component({
    templateUrl: './AdmitDocumentSummeryComponentList.html',
    moduleId: module.id,
    providers: [AppointmentService],
})
export class AdmitDocumentSummeryComponentList extends AdmissionTab implements OnInit, OnDestroy {
    public DocumentList: any[] = [];
    public ControlRights: any;
    // Add Document
    public Docmodel = new emr_document();
    public DocumentTypeList: any[] = [];
    @ViewChild('DocumentContent') DocumentContent: TemplateRef<any>;
    private fileUrl: string;
    private searchTimer: any;

    constructor(loader: LoaderService, toastr: CommonToastrService, modalService: NgbModal, commonService: CommonService, encrypt: EncryptionService
        , public admission: AdmitSummeryComponentList, private _AppointmentService: AppointmentService) {
        super(loader, toastr, modalService, "Date#Date,Remarks#Remarks,Tag#Tag,Uploaddate#Uploaddate");
        this.ControlRights = commonService.ScreenRights("25");
        this.fileUrl = GlobalVariable.BASE_Temp_File_URL + JSON.parse(encrypt.decryptionAES(localStorage.getItem('company'))).CompanyID + '/';
    }

    ngOnInit(): void {
        this.LoadList();
    }

    ngOnDestroy(): void {
        clearTimeout(this.searchTimer);
    }

    Search(): void {
        clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => this.GoToPage(1), SEARCH_DELAY);
    }

    LoadList(): void {
        this.ShowList(this._AppointmentService.GetAdmitDocList(this.PModel.CurrentPage, this.PModel.RecordPerPage, this.PModel.VisibleColumnInfo, this.PModel.SortName, this.PModel.SortOrder, this.PModel.SearchText, this.PatientId, this.AdmitId),
            rows => this.DocumentList = rows.map(x => Object.assign({}, x, { Url: x.DocumentUpload ? this.fileUrl + x.DocumentUpload : '' })));
    }

    Delete(id: any): void {
        this.ConfirmDelete(() => this._AppointmentService.DeleteDoc(id));
    }

    NewDocument(): void {
        this.Wait(this._AppointmentService.GetDocmentType(), m => {
            if (!m.IsSuccess) return;
            this.Docmodel = new emr_document();
            this.Docmodel.Date = new Date();
            this.DocumentTypeList = m.ResultSet.DocumentType;
            this.OpenDialog(this.DocumentContent, 576, 'white');
        });
    }

    Edit(id: any): void {
        this.Wait(this._AppointmentService.GetDocById(id), m => {
            this.Docmodel = m.ResultSet.emr_documentObj;
            this.DocumentTypeList = m.ResultSet.DocumentType;
            this.OpenDialog(this.DocumentContent, 576, 'white');
        });
    }

    SaveDocument(): void {
        this.submitted = true;
        if (!this.Docmodel.Date || !this.Docmodel.DocumentTypeId) return;
        this.Docmodel.ReferenceNo = this.AdmitId;
        this.Save(this._AppointmentService.DocumentSave(this.Docmodel));
    }
}
