import { Component, Input, OnChanges } from '@angular/core';
import { code128Modules, isCode128Encodable } from './Code128';

/**
 * Renders a Code 128 barcode as SVG, with the value printed underneath.
 *
 *   <hms-barcode [value]="model.Barcode"></hms-barcode>
 */
@Component({
    selector: 'hms-barcode',
    template: `
        <svg *ngIf="bars.length"
             class="hms-barcode"
             xmlns="http://www.w3.org/2000/svg"
             [attr.viewBox]="'0 0 ' + svgWidth + ' ' + svgHeight"
             [attr.width]="svgWidth"
             [attr.height]="svgHeight"
             role="img"
             [attr.aria-label]="'Barcode ' + value">
            <rect x="0" y="0" [attr.width]="svgWidth" [attr.height]="svgHeight" fill="#fff"></rect>
            <rect *ngFor="let b of bars" [attr.x]="b.x" y="0" [attr.width]="b.w" [attr.height]="height" fill="#000"></rect>
            <text *ngIf="showText" [attr.x]="svgWidth / 2" [attr.y]="height + 12" text-anchor="middle"
                  font-family="ui-monospace, Menlo, Consolas, monospace" font-size="11" fill="#111">{{ value }}</text>
        </svg>
        <small *ngIf="value && !bars.length" class="hms-barcode__error">
            Use letters, numbers and symbols only.
        </small>
    `
})
export class BarcodeComponent implements OnChanges {
    @Input() value: string;
    /** Bar height in px. */
    @Input() height: number = 48;
    /** Width of the narrowest bar in px. */
    @Input() moduleWidth: number = 2;
    @Input() showText: boolean = true;

    public bars: { x: number, w: number }[] = [];
    public svgWidth = 0;
    public svgHeight = 0;

    // Code 128 needs a 10-module quiet zone on both sides to scan reliably.
    private readonly quietModules = 10;

    ngOnChanges(): void {
        const value = (this.value || '').trim();
        this.bars = [];
        if (!value || !isCode128Encodable(value)) {
            return;
        }

        const modules = code128Modules(value);
        let x = this.quietModules;
        modules.forEach((w, i) => {
            if (i % 2 === 0) {
                this.bars.push({ x: x * this.moduleWidth, w: w * this.moduleWidth });
            }
            x += w;
        });
        this.svgWidth = (x + this.quietModules) * this.moduleWidth;
        this.svgHeight = this.height + (this.showText ? 16 : 0);
    }
}
