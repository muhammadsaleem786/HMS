import { Component, HostBinding, Input } from '@angular/core';

export interface SummaryCard {
    label: string;
    value: string | number;
    icon: string;
    tone: string;
}

/** A row of small figures at the top of a list page. */
@Component({
    selector: 'summary-cards',
    template: `
        <div class="summary tone-{{card.tone}}" *ngFor="let card of cards">
            <span class="tile"><svg aria-hidden="true"><use [attr.xlink:href]="'assets/app/media/img/icons.svg#' + card.icon"></use></svg></span>
            <div>
                <p class="label">{{card.label}}</p>
                <p class="value">{{card.value}}</p>
            </div>
        </div>`,
    styleUrls: ['./summary-cards.component.scss']
})
export class SummaryCardsComponent {
    @Input() cards: SummaryCard[] = [];

    @HostBinding('class.four') get four(): boolean { return this.cards.length === 4; }
}
