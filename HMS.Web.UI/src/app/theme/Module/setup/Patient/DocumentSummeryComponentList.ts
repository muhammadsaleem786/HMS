import { Component, Input, OnDestroy, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { GlobalVariable } from '../../../../AngularConfig/global';
import { PaginationModel } from '../../../../CommonComponent/PaginationComponentConfig';
import { CommonService } from '../../../../CommonService/CommonService';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { EncryptionService } from '../../../../CommonService/encryption.service';
import { FileService } from '../../../../CommonService/FileService';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { UploadFile } from '../../../../CommonService/UploadFile';
import { DIALOG_OPTIONS } from '../../../components/dialog';
import { emr_document } from './../Appointment/AppointmentModel';
import { AppointmentService } from './../Appointment/AppointmentService';

const SEARCH_DELAY = 300;
const FILE_TYPES = ['jpg', 'png', 'pdf'];

/** "Documents" tab of the patient summary. */
@Component({
    selector: 'patient-documents',
    templateUrl: './DocumentSummeryComponentList.html',
    styleUrls: ['./summary-tab.scss'],
    moduleId: module.id,
    providers: [AppointmentService, FileService],
})
export class DocumentSummeryComponentList implements OnInit, OnDestroy {
    @Input() patientId: any;
    public PModel = new PaginationModel();
    public DocumentList: any[] = [];
    public IsLoaded: boolean = false;
    public ControlRights: any;
    // Document dialog
    public Form4: FormGroup;
    public Docmodel = new emr_document();
    public submitted: boolean = false;
    public DocumentTypeList: any[] = [];
    public DocumentImage: string = '';
    public FileName: string = '';
    @ViewChild("DocumentContent") DocumentContent: TemplateRef<any>;
    private fileUrl: string;
    private dialog: NgbModalRef;
    private searchTimer: any;
    private lastRequest: number = 0;

    constructor(private _fb: FormBuilder, private loader: LoaderService, private toastr: CommonToastrService, encrypt: EncryptionService, commonService: CommonService
        , private files: FileService, private _AppointmentService: AppointmentService, private modalService: NgbModal) {
        this.ControlRights = commonService.ScreenRights("25");
        this.fileUrl = GlobalVariable.BASE_Temp_File_URL + JSON.parse(encrypt.decryptionAES(localStorage.getItem('company'))).CompanyID + '/';
        this.PModel.SortName = "";
        this.PModel.TotalRecord = 0;
        this.PModel.VisibleColumnInfo = "Date#Date,Remarks#Remarks,Tag#Tag,Uploaddate#Uploaddate";
    }

    ngOnInit(): void {
        this.Form4 = this._fb.group({
            Remarks: [''],
            Date: ['', [Validators.required]],
            DocumentTypeId: ['', [Validators.required]],
        });
        this.LoadList();
    }

    ngOnDestroy(): void {
        clearTimeout(this.searchTimer);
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
            .GetPatientDocList(this.PModel.CurrentPage, this.PModel.RecordPerPage, this.PModel.VisibleColumnInfo, this.PModel.SortName, this.PModel.SortOrder, this.PModel.SearchText, this.patientId).then(m => {
                if (request !== this.lastRequest) return; // a newer search is on its way
                this.PModel.TotalRecord = m.TotalRecord || 0;
                this.DocumentList = m.DataList || [];
                this.DocumentList.forEach(x => x.DocumentImage = x.DocumentUpload ? this.fileUrl + x.DocumentUpload : '');
                this.IsLoaded = true;
                this.loader.HideLoader();
            });
    }

    Delete(id: any): void {
        if (!confirm("Are you sure you want to delete selected record.")) return;
        this.loader.ShowLoader();
        this._AppointmentService.DeleteDoc(id).then(m => {
            if (m.ErrorMessage) this.toastr.Error('Error', m.ErrorMessage);
            this.LoadList();
        });
    }

    // Document dialog

    get IsImage(): boolean {
        return /\.(jpe?g|png|gif|bmp)$/i.test(this.DocumentImage);
    }

    /** Opens the Add Document form. */
    NewDocument(): void {
        this.loader.ShowLoader();
        this._AppointmentService.GetDocmentType().then(m => {
            this.loader.HideLoader();
            if (!m.IsSuccess) {
                this.toastr.Error('Error', m.ErrorMessage);
                return;
            }
            const document = new emr_document();
            document.Date = new Date();
            this.OpenDocument(document, m.ResultSet.DocumentType, '');
        });
    }

    UpdateDocRecord(id: any): void {
        this.loader.ShowLoader();
        this._AppointmentService.GetDocById(id).then(m => {
            this.loader.HideLoader();
            this.OpenDocument(m.ResultSet.emr_documentObj, m.ResultSet.DocumentType, '');
        });
    }

    ChooseFile(input: HTMLInputElement): void {
        UploadFile(input, FILE_TYPES, this.files, this.toastr, this.loader).then(file => {
            if (file) this.SetFile(file.stored, file.original);
        });
    }

    SetFile(stored: string, original: string): void {
        this.Docmodel.DocumentUpload = stored;
        this.DocumentImage = stored ? this.fileUrl + stored : '';
        this.FileName = original;
    }

    IsMissing(name: string): boolean {
        return this.submitted && this.Form4.controls[name].hasError('required');
    }

    DocSaveOrUpdate(isValid: boolean): void {
        this.submitted = true;
        if (!isValid) return;
        this.submitted = false;
        this.Docmodel.ReferenceNo = this.patientId;
        this.loader.ShowLoader();
        this._AppointmentService.DocumentSave(this.Docmodel).then(m => {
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

    private OpenDocument(document: emr_document, types: any[], fileName: string): void {
        this.Docmodel = document;
        this.DocumentTypeList = types;
        this.SetFile(document.DocumentUpload, fileName);
        this.submitted = false;
        this.Form4.reset(document);
        this.dialog = this.modalService.open(this.DocumentContent, DIALOG_OPTIONS);
        this.dialog.result.catch(() => { }); // dismissed
    }
}
