import { Component, Input } from '@angular/core';
import { InternationalNumber, OpenChat } from './whatsapp';

/** WhatsApp button beside a mobile number. Shows nothing when the number is not valid. */
@Component({
    selector: 'whatsapp-link',
    template: `
        <button type="button" *ngIf="Valid" title="Send on WhatsApp" [attr.aria-label]="'Send a WhatsApp message to ' + name" (click)="Open($event)">
            <svg aria-hidden="true"><use xlink:href="assets/app/media/img/icons.svg#message-circle"></use></svg>
        </button>`,
    styleUrls: ['./whatsapp-link.component.scss']
})
export class WhatsAppLinkComponent {
    @Input() mobile: string;
    @Input() name: string = '';

    get Valid(): boolean {
        return !!InternationalNumber(this.mobile);
    }

    Open(event: Event): void {
        event.stopPropagation();
        OpenChat(this.mobile, this.name ? 'Dear ' + this.name + ', ' : '');
    }
}
