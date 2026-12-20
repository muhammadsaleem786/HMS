import { Component, EventEmitter, HostBinding, Input, Output } from '@angular/core';

/** Rows shown of a list, with Previous and Next when there is more than one page. */
@Component({
    selector: 'list-pager',
    templateUrl: './list-pager.component.html',
    styleUrls: ['./list-pager.component.scss']
})
export class ListPagerComponent {
    @Input() page: number = 1;
    @Input() pageSize: number = 10;
    @Input() total: number = 0;
    /** Shows the total and the buttons for a single page too. */
    @Input() full: boolean = false;
    /** What the list holds, such as "cases"; shows the total, and arrows without a text. */
    @Input() noun: string;
    @Output() pageChange = new EventEmitter<number>();

    @HostBinding('class.arrows') get arrows(): boolean { return !!this.noun; }

    get First(): number { return this.total ? (this.page - 1) * this.pageSize + 1 : 0; }
    get Last(): number { return Math.min(this.page * this.pageSize, this.total || 0); }
    get Pages(): number { return Math.max(1, Math.ceil((this.total || 0) / this.pageSize)); }
}
