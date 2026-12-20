import { Component, EventEmitter, Input, Output } from '@angular/core';

/** Like <tone-box>, but its head opens and closes it. */
@Component({
    selector: 'fold-box',
    template: `
        <section class="adm-box">
            <button type="button" class="adm-fold-head tone-{{tone}}" [attr.aria-expanded]="open" (click)="open = !open; openChange.emit(open)">
                <span class="adm-tile tone-{{tone}}"><svg aria-hidden="true"><use [attr.xlink:href]="'assets/app/media/img/icons.svg#' + icon"></use></svg></span>
                <span class="fold-text"><b>{{heading}}</b><small *ngIf="note">{{note}}</small></span>
                <strong *ngIf="amount">{{amount}}</strong>
                <span class="fold-count" *ngIf="count != null">{{count}}</span>
                <svg aria-hidden="true"><use xlink:href="assets/app/media/img/icons.svg#chevron-down"></use></svg>
            </button>
            <div class="adm-fold-body" [class.flush]="flush" [hidden]="!open"><ng-content></ng-content></div>
        </section>`,
    styles: [':host { display: block; min-width: 0; } [hidden] { display: none !important; }']
})
export class FoldBoxComponent {
    @Input() heading: string;
    @Input() note: string;
    @Input() icon: string;
    @Input() tone: string = 'primary';
    @Input() amount: string;
    @Input() count: number;
    @Input() open: boolean = false;
    @Input() flush: boolean = false;
    @Output() openChange = new EventEmitter<boolean>();
}
