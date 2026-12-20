import { Component, OnInit } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { CommonService } from '../../../../CommonService/CommonService';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { AdmissionTab } from './admission-tab';
import { AdmitService } from './AdmitService';

/** "Nurse Notes" tab of an admission. */
@Component({
    templateUrl: './AdmitNoteComponentList.html',
    moduleId: module.id,
    providers: [AdmitService],
})
export class AdmitNoteComponentList extends AdmissionTab implements OnInit {
    public NoteList: any[] = [];
    public NoteRights: any;

    constructor(loader: LoaderService, toastr: CommonToastrService, modalService: NgbModal, commonService: CommonService, private _AdmitService: AdmitService) {
        super(loader, toastr, modalService, "Note#Note,Date#Date");
        this.NoteRights = commonService.ScreenRights("44");
    }

    ngOnInit(): void {
        this.LoadList();
    }

    LoadList(): void {
        this.ShowList(this._AdmitService.GetNoteList(this.PModel.CurrentPage, this.PModel.RecordPerPage, this.PModel.VisibleColumnInfo, this.PModel.SortName, this.PModel.SortOrder, this.PModel.SearchText, this.AdmitId, this.PatientId, '0'),
            rows => this.NoteList = rows);
    }

    Delete(id: any): void {
        this.ConfirmDelete(() => this._AdmitService.DeleteNote(id));
    }
}
