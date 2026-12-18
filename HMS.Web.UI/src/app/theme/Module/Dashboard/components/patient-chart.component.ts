import { Component, Input, OnChanges } from '@angular/core';

interface PatientGroup {
    label: string;
    value: number;
    percent: number;
    color: string;
    path: string;
}

const CENTER = 110;
const INNER = 81.9;
const OUTER = 102.9;
const CORNER = 6;
const PADDING_ANGLE = 3;
const COLORS = ['#7d4de7', '#45c1b5', '#d49648', '#2b8cad'];

/** Donut of patients split by group, with its legend. */
@Component({
    selector: 'patient-chart',
    templateUrl: './patient-chart.component.html',
    styleUrls: ['./patient-chart.component.scss']
})
export class PatientChartComponent implements OnChanges {
    @Input() male: number = 0;
    @Input() female: number = 0;
    @Input() child: number = 0;
    @Input() others: number = 0;
    public total: number = 0;
    public groups: PatientGroup[] = [];
    public hovered: PatientGroup = null;

    ngOnChanges(): void {
        const values = [this.male || 0, this.female || 0, this.child || 0, this.others || 0];
        const labels = ['Male', 'Female', 'Child', 'Others'];
        this.hovered = null;
        this.total = values.reduce((sum, v) => sum + v, 0);
        const available = 360 - values.filter(v => v > 0).length * PADDING_ANGLE;
        let angle = 0;
        this.groups = values.map((value, i) => {
            const share = this.total ? value / this.total : 0;
            const start = angle;
            const end = start + share * available;
            if (value > 0) angle = end + PADDING_ANGLE;
            return {
                label: labels[i],
                value: value,
                percent: Math.round(share * 100),
                color: COLORS[i],
                path: value > 0 ? this.sectorPath(start, end) : ''
            };
        });
    }

    /** Ring sector with rounded corners; angles run counter-clockwise from 3 o'clock. */
    private sectorPath(startDeg: number, endDeg: number): string {
        const start = startDeg * Math.PI / 180;
        const end = endDeg * Math.PI / 180;
        const point = (radius: number, angle: number) =>
            `${CENTER + radius * Math.cos(angle)},${CENTER - radius * Math.sin(angle)}`;
        // Shrink the corners on slices too thin to hold two of them.
        const half = Math.sin(Math.min((end - start) / 2, Math.PI / 2));
        const c = Math.min(CORNER, INNER * half / (1 + half));
        const outerOffset = Math.asin(c / (OUTER - c));
        const innerOffset = Math.asin(c / (INNER + c));
        const large = (offset: number) => end - start - 2 * offset > Math.PI ? 1 : 0;
        const outerEdge = (OUTER - c) * Math.cos(outerOffset);
        const innerEdge = (INNER + c) * Math.cos(innerOffset);
        return `M${point(outerEdge, start)}` +
            `A${c},${c},0,0,0,${point(OUTER, start + outerOffset)}` +
            `A${OUTER},${OUTER},0,${large(outerOffset)},0,${point(OUTER, end - outerOffset)}` +
            `A${c},${c},0,0,0,${point(outerEdge, end)}` +
            `L${point(innerEdge, end)}` +
            `A${c},${c},0,0,0,${point(INNER, end - innerOffset)}` +
            `A${INNER},${INNER},0,${large(innerOffset)},1,${point(INNER, start + innerOffset)}` +
            `A${c},${c},0,0,0,${point(innerEdge, start)}Z`;
    }
}
