/** One curve of a vital, with the normal range of an adult. Blood pressure has two. */
interface VitalLine { index: number; low?: number; high?: number; }

export interface Vital {
    field: string;
    label: string;
    unit: string;
    normal?: string;
    lines: VitalLine[];
    Values(reading: any): number[];
}

const one = (field: string) => (reading: any) => [parseFloat(reading[field])];

/** Vitals in the order of the overview. */
export const VITALS: Vital[] = [
    { field: 'Temperature', label: 'Temperature', unit: '°F', normal: '97–99', lines: [{ index: 0, low: 97, high: 99 }], Values: one('Temperature') },
    {
        field: 'BP', label: 'Blood Pressure', unit: 'mmHg', normal: '90–120 / 60–80', lines: [{ index: 0, low: 90, high: 120 }, { index: 1, low: 60, high: 80 }],
        Values: reading => String(reading.BP || '').split('/').map(x => parseFloat(x))
    },
    { field: 'SPO2', label: 'SPO2', unit: '%', normal: '95–100', lines: [{ index: 0, low: 95, high: 100 }], Values: one('SPO2') },
    { field: 'HeartRate', label: 'Heart Rate', unit: 'bpm', normal: '60–100', lines: [{ index: 0, low: 60, high: 100 }], Values: one('HeartRate') },
    { field: 'RespiratoryRate', label: 'Respiratory Rate', unit: '/min', normal: '12–20', lines: [{ index: 0, low: 12, high: 20 }], Values: one('RespiratoryRate') },
    { field: 'Weight', label: 'Weight', unit: 'kg', lines: [{ index: 0 }], Values: one('Weight') }
];

interface Point { x: number; y: number; }

/** A curve and its normal band, drawn in a box. */
export class Line {
    points: Point[] = [];
    path: string;
    bandTop: number;
    bandHeight: number;

    static Tag(line: VitalLine, values: number[]): 'High' | 'Low' | 'Normal' {
        const value = values[line.index];
        return value > line.high ? 'High' : value < line.low ? 'Low' : 'Normal';
    }
}

/** The readings of a vital since a time, as the tile and the dialog show them. */
export class Trend {
    readings: any[];
    last: any;
    /** Of the last reading: "High", "Low" or "Normal", or nothing without a normal range. */
    tag: string;
    /** Icon for the change since the reading before. */
    direction: string = 'minus';
    small: Line[];
    large: Line[];
    ticks: { y: number, label: string }[] = [];
    dates: { x: number, label: string }[] = [];
    private min: number;
    private max: number;

    /** readings: newest first. */
    constructor(public vital: Vital, readings: any[], from: number) {
        const known = readings.filter(x => !isNaN(vital.Values(x)[0]));
        this.last = known[0];
        this.readings = known.filter(x => x.When >= from).reverse();
        if (!this.last) return;

        if (vital.normal) {
            const tags = vital.lines.map(line => Line.Tag(line, vital.Values(this.last)));
            this.tag = tags.find(x => x !== 'Normal') || 'Normal';
        }
        if (known[1]) {
            const change = vital.Values(this.last)[0] - vital.Values(known[1])[0];
            this.direction = change > 0 ? 'trending-up' : change < 0 ? 'trending-down' : 'minus';
        }
        this.SetScale();
        this.small = this.Draw(4, 4, 224, 40);
        this.large = this.Draw(LEFT, TOP, WIDTH, HEIGHT);
        this.SetAxes();
    }

    get LargeWidth(): number { return WIDTH; }

    private SetScale(): void {
        const numbers: number[] = [];
        this.readings.forEach(x => numbers.push(...this.vital.Values(x)));
        this.vital.lines.forEach(line => { if (line.low) numbers.push(line.low, line.high); });
        const values = numbers.filter(x => !isNaN(x));
        const low = Math.min(...values), high = Math.max(...values);
        const step = Step((high - low) || 4);
        this.min = Math.floor(low / step - .2) * step;
        this.max = Math.ceil(high / step + .2) * step;
        for (let value = this.min; value <= this.max + step / 2; value += step)
            this.ticks.push({ y: this.Y(value, TOP, HEIGHT), label: String(Math.round(value * 10) / 10) });
    }

    private Y(value: number, top: number, height: number): number {
        return Round(top + height * (this.max - value) / (this.max - this.min));
    }

    private Draw(left: number, top: number, width: number, height: number): Line[] {
        const last = this.readings.length - 1;
        return this.vital.lines.map(line => {
            const drawn = new Line();
            this.readings.forEach((reading, i) => {
                const value = this.vital.Values(reading)[line.index];
                if (!isNaN(value)) drawn.points.push({ x: Round(left + (last ? width * i / last : width / 2)), y: this.Y(value, top, height) });
            });
            drawn.path = Curve(drawn.points);
            if (line.low) {
                drawn.bandTop = this.Y(line.high, top, height);
                drawn.bandHeight = this.Y(line.low, top, height) - drawn.bandTop;
            }
            return drawn;
        });
    }

    /** At most five dates, the last reading included. */
    private SetAxes(): void {
        const last = this.readings.length - 1, every = Math.max(1, Math.ceil(last / 4));
        for (let i = last; i >= 0; i -= every) {
            const reading = this.readings[i], day = String(reading.DateRecorded).slice(5, 10).split('-').reverse().join('/');
            this.dates.push({ x: last ? LEFT + WIDTH * i / last : LEFT + WIDTH / 2, label: day + ' ' + reading.Time });
        }
    }
}

// Chart of the dialog, inside 630 x 256
const LEFT = 40, TOP = 8, WIDTH = 560, HEIGHT = 216;

function Round(value: number): number { return Math.round(value * 100) / 100; }

/** 1, 2 or 5 times a power of ten, for about four steps. */
function Step(span: number): number {
    const power = Math.pow(10, Math.floor(Math.log(span / 4) / Math.LN10));
    return [1, 2, 5, 10].find(x => x * power >= span / 4) * power;
}

/** Smooth path that never rises above or drops below its points. */
function Curve(points: Point[]): string {
    if (points.length < 2) return '';
    const slopes = points.slice(1).map((p, i) => (p.y - points[i].y) / (p.x - points[i].x));
    const tangents = points.map((p, i) => {
        const before = slopes[i - 1], after = slopes[i];
        if (before === undefined || after === undefined) return before === undefined ? after : before;
        return before * after <= 0 ? 0 : 2 * before * after / (before + after);
    });
    return points.slice(1).reduce((path, p, i) => {
        const from = points[i], third = (p.x - from.x) / 3;
        return path + ' C' + [from.x + third, from.y + tangents[i] * third, p.x - third, p.y - tangents[i + 1] * third, p.x, p.y].map(Round).join(' ');
    }, 'M' + points[0].x + ' ' + points[0].y);
}
