import { Component, EventEmitter, forwardRef, Input, Output } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/** Date field of the new forms. Its value is 'yyyy-MM-dd' or null, like that of <Datetime-Component>. */
@Component({
    selector: 'date-input',
    template: `<input type="date" max="9999-12-31" [attr.id]="inputId" [value]="value || ''" [disabled]="disabled"
                      (change)="OnChange($event.target.value)" (blur)="onTouched()">`,
    providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => DateInputComponent), multi: true }]
})
export class DateInputComponent implements ControlValueAccessor {
    @Input() inputId: string;
    /** Emitted when the user picks a date; null when the field is cleared. */
    @Output() DateChangeValue = new EventEmitter<any>();
    public value: string = null;
    public disabled: boolean = false;
    public onTouched: () => void = () => { };
    private onModelChange: (value: string) => void = () => { };

    writeValue(value: any): void {
        this.value = this.Format(value);
        // A Date, or a date with a time, becomes a plain date in the model too
        if (value && value !== this.value) Promise.resolve().then(() => this.onModelChange(this.value));
    }

    registerOnChange(fn: any): void { this.onModelChange = fn; }
    registerOnTouched(fn: any): void { this.onTouched = fn; }
    setDisabledState(disabled: boolean): void { this.disabled = disabled; }

    OnChange(value: string): void {
        if (value && Number(value.split('-')[0]) < 1900) return; // the year is still being typed
        this.value = value || null;
        this.onModelChange(this.value);
        if (!value) {
            this.DateChangeValue.emit(null);
            return;
        }
        const parts = value.split('-').map(Number);
        this.DateChangeValue.emit({ jsdate: new Date(parts[0], parts[1] - 1, parts[2]) });
    }

    private Format(value: any): string {
        if (!value) return null;
        if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
        const date = new Date(value);
        if (isNaN(date.getTime())) return null;
        return date.getFullYear() + '-' + ('0' + (date.getMonth() + 1)).slice(-2) + '-' + ('0' + date.getDate()).slice(-2);
    }
}
