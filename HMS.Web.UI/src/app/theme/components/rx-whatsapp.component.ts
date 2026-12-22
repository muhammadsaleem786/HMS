import { Component, Input } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { CommonToastrService } from '../../CommonService/CommonToastrService';
import { EncryptionService } from '../../CommonService/encryption.service';
import { LoaderService } from '../../CommonService/LoaderService';
import { ElementToPdf } from './pdf';
import { InternationalNumber } from './whatsapp';
import { WhatsAppDialogComponent } from './whatsapp-dialog.component';

/** Button of the "Print Prescription" windows: makes a PDF of the paper and offers it for WhatsApp. */
@Component({
    selector: 'rx-whatsapp',
    template: `<button type="button" class="btn btn-light" [disabled]="busy" (click)="Send()">{{busy ? 'Making the PDF...' : 'Send PDF on WhatsApp'}}</button>`
})
export class RxWhatsAppComponent {
    /** The patient as the paper shows it. */
    @Input() patient: any;
    @Input() doctorName: string;
    public busy: boolean = false;

    constructor(private modalService: NgbModal, private toastr: CommonToastrService, private encrypt: EncryptionService, private loader: LoaderService) { }

    Send(): void {
        const number = InternationalNumber(this.patient.Mobile);
        if (!number) {
            this.toastr.Error('Error', 'This patient has no valid mobile number.');
            return;
        }
        const name = this.patient.PatientName || '';
        const company = JSON.parse(this.encrypt.decryptionAES(localStorage.getItem('company')) || '{}');
        const from = [this.doctorName && ' from ' + this.doctorName, company.CompanyName && ' at ' + company.CompanyName].filter(x => x).join('');
        this.busy = true;
        this.loader.ShowLoader();
        const done = () => {
            this.busy = false;
            this.loader.HideLoader();
        };
        ElementToPdf(document.getElementById('print-RxPrintModal'), 'Prescription ' + name.replace(/[\\/:*?"<>|]/g, ' ').trim() + '.pdf').then(file => {
            done();
            WhatsAppDialogComponent.Open(this.modalService, { PhoneNumber: number, PatientName: name, Text: 'Dear ' + name + ', your prescription' + from + ' is attached.' }, file);
        }).catch(() => {
            done();
            this.toastr.Error('Error', 'The PDF could not be made. Please use Print instead.');
        });
    }
}
