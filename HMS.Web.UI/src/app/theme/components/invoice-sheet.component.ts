import { Component, Input } from '@angular/core';

/**
 * Black and white sheet of every bill, invoice and receipt. Details of its own go between the tags.
 * ngxPrint copies only the HTML into the print window, without any stylesheet, so the styles are inline.
 */
@Component({
    selector: 'invoice-sheet',
    templateUrl: './invoice-sheet.component.html'
})
export class InvoiceSheetComponent {
    /** Company and patient, with the names used by InvoiceCompanyInfo. */
    @Input() info: any = {};
    @Input() heading: string;
    @Input() dateLabel: string = 'Date of Invoice';
    @Input() date: any;
    @Input() toLabel: string = 'INVOICE TO';
    @Input() doctor: string;
    /** Rows of the table; without them the sheet shows only the details between the tags. */
    @Input() lines: any[];
    @Input() nameField: string = 'ServiceName';
    @Input() priceField: string = 'Price';
    /** Shows this field as the total of a row without a price. */
    @Input() paidField: string;
    /** Sums under the table; the last one is the grand total. */
    @Input() totals: { label: string, value: any }[] = [];
    @Input() footer: string;

    RowTotal(line: any): any {
        return this.paidField && line[this.priceField] == 0 ? line[this.paidField] : line[this.priceField];
    }
}
