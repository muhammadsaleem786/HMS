import { Component, Input } from '@angular/core';

/** White box with a toned head: icon, title and, as [box-buttons], its buttons. Styled in _admit.scss. */
@Component({
    selector: 'tone-box',
    template: `
        <section class="adm-box">
            <div class="adm-box-head tone-{{tone}}">
                <span class="adm-tile tone-{{tone}}"><svg aria-hidden="true"><use [attr.xlink:href]="'assets/app/media/img/icons.svg#' + icon"></use></svg></span>
                <h2>{{heading}}</h2>
                <div class="adm-box-buttons"><ng-content select="[box-buttons]"></ng-content></div>
            </div>
            <div [class.adm-box-body]="!flush"><ng-content></ng-content></div>
        </section>`,
    styles: [':host { display: block; min-width: 0; }']
})
export class ToneBoxComponent {
    @Input() heading: string;
    @Input() icon: string;
    @Input() tone: string = 'primary';
    /** For tables, which reach the edges of the box. */
    @Input() flush: boolean = false;
}
