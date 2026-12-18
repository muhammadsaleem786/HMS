import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { FileService } from '../../../../CommonService/FileService';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { UploadFile } from '../../../../CommonService/UploadFile';

/** Photo panel of the patient forms. */
@Component({
    selector: 'patient-photo',
    templateUrl: './patient-photo.component.html',
    providers: [FileService]
})
export class PatientPhotoComponent {
    /** Address of the current photo. */
    @Input() url: string;
    @Input() initials: string;
    /** Name of the uploaded file. */
    @Output() uploaded = new EventEmitter<string>();
    @Output() removed = new EventEmitter<void>();
    public fileName: string = '';

    constructor(private files: FileService, private toastr: CommonToastrService, private loader: LoaderService) { }

    OnFile(input: HTMLInputElement): void {
        UploadFile(input, ['jpg', 'png'], this.files, this.toastr, this.loader).then(file => {
            if (!file) return;
            this.fileName = file.original;
            this.uploaded.emit(file.stored);
        });
    }

    Remove(): void {
        this.fileName = '';
        this.removed.emit();
    }
}
