import { Component, Input } from '@angular/core';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { DialogOptions } from './dialog';
import { DownloadFile } from './pdf';
import { OnComputer, OpenChat, SetUsesApp, UsesApp, WhatsAppMessage } from './whatsapp';

/**
 * Shows the message for a patient and opens the chat, where the user presses Send.
 * No website may put a file into a chat: a file goes through the share window of the phone or of Windows
 * (which hands it to the WhatsApp app), or else it is downloaded for the user to attach.
 */
@Component({
    selector: 'whatsapp-dialog',
    templateUrl: './whatsapp-dialog.component.html',
    styleUrls: ['./whatsapp-dialog.component.scss']
})
export class WhatsAppDialogComponent {
    @Input() message: WhatsAppMessage;
    @Input() file: File;
    public readonly OnComputer: boolean = OnComputer();

    constructor(public modal: NgbActiveModal) { }

    get App(): boolean {
        return UsesApp();
    }

    set App(app: boolean) {
        SetUsesApp(app);
    }

    /** The phone, or Windows for the WhatsApp app, can hand the file to WhatsApp; WhatsApp Web can't take it that way. */
    get CanShare(): boolean {
        const browser = navigator as any;
        return !!this.file && (!this.OnComputer || this.App) && !!browser.canShare && browser.canShare({ files: [this.file] });
    }

    Share(): void {
        // The app of a computer has the text from the chat already
        const data: any = this.OnComputer ? { files: [this.file] } : { files: [this.file], text: this.message.Text };
        (navigator as any).share(data).then(() => this.modal.close(), () => { }); // cancelled
    }

    Download(): void {
        DownloadFile(this.file);
    }

    /** A file that can't be shared is downloaded; the dialog then stays to tell what to do with it. */
    OpenChat(): void {
        OpenChat(this.message.PhoneNumber, this.message.Text);
        if (this.file && !this.CanShare) this.Download();
        else if (!this.file) this.modal.close();
    }

    static Open(modalService: NgbModal, message: WhatsAppMessage, file?: File): void {
        const dialog = modalService.open(WhatsAppDialogComponent, DialogOptions(512, 'white'));
        dialog.componentInstance.message = message;
        dialog.componentInstance.file = file;
        dialog.result.catch(() => { }); // dismissed
    }
}
