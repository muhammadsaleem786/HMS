import { AfterViewInit, Component, ElementRef, forwardRef, Input, OnDestroy, ViewChild } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
declare var $: any;

/** Time field of the new forms with a list of half hours. Its value is text such as "10:30 AM". */
@Component({
    selector: 'time-input',
    template: `
        <span class="adm-time">
            <input type="text" #field autocomplete="off" [attr.id]="inputId" [disabled]="disabled" (blur)="onTouched()">
            <svg aria-hidden="true"><use xlink:href="assets/app/media/img/icons.svg#clock"></use></svg>
        </span>`,
    styles: [':host { display: block; min-width: 0; }'],
    providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TimeInputComponent), multi: true }]
})
export class TimeInputComponent implements ControlValueAccessor, AfterViewInit, OnDestroy {
    @Input() inputId: string;
    @Input() step: number = 30;
    @ViewChild('field') field: ElementRef;
    public disabled: boolean = false;
    public onTouched: () => void = () => { };
    private onModelChange: (value: string) => void = () => { };

    ngAfterViewInit(): void {
        $(this.field.nativeElement)
            .timepicker({ step: this.step, timeFormat: 'h:i A', scrollDefault: 'now', className: 'hms-times' })
            .on('change', () => this.onModelChange(this.field.nativeElement.value));
    }

    ngOnDestroy(): void {
        $(this.field.nativeElement).off('change').timepicker('remove');
    }

    writeValue(value: any): void { this.field.nativeElement.value = value || ''; }
    registerOnChange(fn: any): void { this.onModelChange = fn; }
    registerOnTouched(fn: any): void { this.onTouched = fn; }
    setDisabledState(disabled: boolean): void { this.disabled = disabled; }
}
