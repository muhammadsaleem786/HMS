import { Component, EventEmitter, Input, Output, TemplateRef, ViewChild } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { AdmissionBox } from './admission-tab';
import { ipd_admission_notes } from './AdmitModel';
import { AdmitService } from './AdmitService';

/** "Add Nurse Note" dialog of the overview and the Nurse Notes tab. */
@Component({
    selector: 'nurse-note-dialog',
    templateUrl: './nurse-note-dialog.component.html',
    providers: [AdmitService]
})
export class NurseNoteDialogComponent extends AdmissionBox {
    /** After the discharge a note can only be read. */
    @Input() discharged: boolean = false;
    @Output() saved = new EventEmitter<void>();
    @ViewChild('NoteModal') NoteModal: TemplateRef<any>;
    public noteModel = new ipd_admission_notes();

    constructor(loader: LoaderService, toastr: CommonToastrService, modalService: NgbModal, private _AdmitService: AdmitService) {
        super(loader, toastr, modalService);
    }

    Add(): void {
        this.noteModel = new ipd_admission_notes();
        this.OpenDialog(this.NoteModal, 576);
    }

    Edit(id: any): void {
        this.Wait(this._AdmitService.NoteGetById(id, this.PatientId), m => {
            this.noteModel = m.ResultSet.Result;
            this.OpenDialog(this.NoteModal, 576);
        });
    }

    SaveNote(): void {
        this.noteModel.AdmissionId = this.AdmitId;
        this.noteModel.PatientId = this.PatientId;
        this.Save(this._AdmitService.NoteSaveOrUpdate(this.noteModel));
    }

    protected Refresh(): void { this.saved.emit(); }
}
