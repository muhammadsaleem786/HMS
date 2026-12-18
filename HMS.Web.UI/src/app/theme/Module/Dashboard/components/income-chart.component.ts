import { AfterViewInit, ChangeDetectorRef, Component, ElementRef, HostListener, Input, OnChanges, OnDestroy } from '@angular/core';
import { IncomeAndExpense } from '../DashboardModel';

interface ChartMonth {
    name: string;
    income: number;
    expense: number;
    left: number;
    center: number;
    showLabel: boolean;
    incomePath: string;
    expensePath: string;
}

const HEIGHT = 260;
const PLOT = { left: 44, top: 8, right: 8, bottom: 202 };
const BAR_GAP = 4;
const MAX_BAR = 14;
const TICKS = 4;

/** Grouped income / expense bars, one pair per month. */
@Component({
    selector: 'income-chart',
    templateUrl: './income-chart.component.html',
    styleUrls: ['./income-chart.component.scss']
})
export class IncomeChartComponent implements AfterViewInit, OnChanges, OnDestroy {
    @Input() data: IncomeAndExpense[] = [];
    public readonly height = HEIGHT;
    public readonly plot = PLOT;
    public width: number = 0;
    public band: number = 0;
    public months: ChartMonth[] = [];
    public ticks: { y: number, label: string }[] = [];
    public hovered: ChartMonth = null;
    private resizeTimer: any;

    constructor(private host: ElementRef, private changes: ChangeDetectorRef) { }

    ngAfterViewInit(): void {
        this.measure();
        this.changes.detectChanges();
    }

    ngOnChanges(): void {
        this.draw();
    }

    ngOnDestroy(): void {
        clearTimeout(this.resizeTimer);
    }

    @HostListener('window:resize')
    onResize(): void {
        this.measure();
        // The sidebar animates its width, so measure again once it has settled.
        clearTimeout(this.resizeTimer);
        this.resizeTimer = setTimeout(() => this.measure(), 250);
    }

    private measure(): void {
        const width = this.host.nativeElement.clientWidth;
        if (width !== this.width) {
            this.width = width;
            this.draw();
        }
    }

    private draw(): void {
        this.hovered = null;
        const data = this.data || [];
        const plotWidth = this.width - PLOT.left - PLOT.right;
        if (plotWidth <= 0 || !data.length) {
            this.months = [];
            this.ticks = [];
            return;
        }

        const values = data.reduce((all, d) => all.concat(d.Income || 0, d.ExAmount || 0), []);
        const step = this.niceStep(Math.max(0, ...values) / TICKS);
        const toY = (value: number) => PLOT.bottom - Math.max(0, value) / (step * TICKS) * (PLOT.bottom - PLOT.top);
        this.ticks = [0, 1, 2, 3, 4].map(i => ({ y: toY(i * step), label: this.tickLabel(i * step, step) }));

        this.band = plotWidth / data.length;
        const slot = Math.max(1, Math.floor((this.band * .8 - BAR_GAP) / 2));
        const bar = Math.min(slot, MAX_BAR);
        const firstBar = this.band * .1 + (slot - bar) / 2;
        const labelEvery = Math.ceil(30 / this.band);

        this.months = data.map((d, i) => {
            const left = PLOT.left + i * this.band;
            return {
                name: (d.MonthName || '').slice(0, 3),
                income: d.Income || 0,
                expense: d.ExAmount || 0,
                left: left,
                center: left + this.band / 2,
                showLabel: (data.length - 1 - i) % labelEvery === 0,
                incomePath: this.barPath(left + firstBar, toY(d.Income || 0), bar),
                expensePath: this.barPath(left + firstBar + slot + BAR_GAP, toY(d.ExAmount || 0), bar)
            };
        });
    }

    private barPath(x: number, y: number, width: number): string {
        const height = PLOT.bottom - y;
        if (height <= 0) return '';
        const r = Math.min(3, width / 2, height);
        return `M${x},${y + r}A${r},${r},0,0,1,${x + r},${y}L${x + width - r},${y}` +
            `A${r},${r},0,0,1,${x + width},${y + r}L${x + width},${PLOT.bottom}L${x},${PLOT.bottom}Z`;
    }

    /** Rounds a raw step up to the next 5% of its power of ten, e.g. 90500 -> 95000. */
    private niceStep(raw: number): number {
        if (raw <= 0) return 1;
        const power = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10) + 1);
        return Math.ceil(+(raw / power / .05).toFixed(6)) * power / 20;
    }

    private tickLabel(value: number, step: number): string {
        return step >= 1000 ? `${Math.round(value / 1000)}k` : `${+value.toFixed(2)}`;
    }
}
