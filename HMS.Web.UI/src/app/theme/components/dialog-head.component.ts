import { Component, EventEmitter, HostBinding, Input, Output } from '@angular/core';

/** Toned head of a dialog: title, a line about it and the close button. Styled in _admit.scss. */
@Component({
    selector: 'dialog-head',
    template: `
        <h2><svg aria-hidden="true" *ngIf="icon"><use [attr.xlink:href]="'assets/app/media/img/icons.svg#' + icon"></use></svg>{{heading}}</h2>
        <p *ngIf="note">{{note}}</p>
        <button type="button" class="dialog-close" aria-label="Close" (click)="close.emit()"><svg aria-hidden="true"><use xlink:href="assets/app/media/img/icons.svg#x"></use></svg></button>`
})
export class DialogHeadComponent {
    @Input() heading: string;
    @Input() note: string;
    @Input() icon: string;
    @Input() tone: string = 'primary';
    @Output() close = new EventEmitter<void>();

    @HostBinding('class') get classes(): string { return 'adm-dialog-head tone-' + this.tone; }
}
