import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { GlobalVariable } from '../../../../AngularConfig/global';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { EncryptionService } from '../../../../CommonService/encryption.service';
import { FileService } from '../../../../CommonService/FileService';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { UploadFile } from '../../../../CommonService/UploadFile';

const FILE_TYPES = ['jpg', 'png', 'pdf'];

/** Panel of a dialog to attach a file: <upload-box [(file)]="model.Image">. */
@Component({
    selector: 'upload-box',
    templateUrl: './upload-box.component.html',
    providers: [FileService]
})
export class UploadBoxComponent implements OnChanges {
    /** Name of the stored file. */
    @Input() file: string;
    @Output() fileChange = new EventEmitter<string>();
    @Input() tone: string = 'primary';
    public Name: string = '';
    public ImageUrl: string = '';
    private folder: string;

    constructor(private files: FileService, private toastr: CommonToastrService, private loader: LoaderService, encrypt: EncryptionService) {
        this.folder = GlobalVariable.BASE_Temp_File_URL + JSON.parse(encrypt.decryptionAES(localStorage.getItem('company'))).CompanyID + '/';
    }

    ngOnChanges(): void {
        this.ImageUrl = /\.(jpe?g|png|gif|bmp)$/i.test(this.file || '') ? this.folder + this.file : '';
    }

    Choose(input: HTMLInputElement): void {
        UploadFile(input, FILE_TYPES, this.files, this.toastr, this.loader).then(file => {
            if (!file) return;
            this.Name = file.original;
            this.fileChange.emit(file.stored);
        });
    }

    Remove(input: HTMLInputElement): void {
        input.value = '';
        this.Name = '';
        this.fileChange.emit('');
    }
}
