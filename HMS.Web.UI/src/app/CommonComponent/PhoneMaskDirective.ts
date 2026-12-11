import { Directive, HostListener } from '@angular/core';
import { NgControl } from '@angular/forms';

@Directive({
    selector: '[formControlName][appPhoneMask]',
})
export class PhoneMaskDirective {

    constructor(public ngControl: NgControl) { }

    @HostListener('ngModelChange', ['$event'])
    onModelChange(event) {
        this.applyMask(event, false);
        //this.onInputChange(event, false);
    }

    @HostListener('keydown.backspace', ['$event'])
    keydownBackspace(event) {
        this.applyMask(event.target['value'], true);
        //this.onInputChange(event.target.value, true);
    }

    applyMask(event, backspace) {
        debugger;
        if (event) {
            const hasPlus = String(event).trim().startsWith('+');
            const digitsOnly = String(event).replace(/\D/g, '');
            const maxDigits = hasPlus ? 15 : 11;
            const x = digitsOnly.substring(0, maxDigits).match(/(\d{0,3})(\d{0,3})(\d{0,9})/);
            const digitsPart = !x || !x[1] ? '' : '' + x[1] + (x[2] || '') + (x[3] || '');
            const value = (hasPlus ? '+' : '') + digitsPart;

            this.ngControl.valueAccessor.writeValue(value);

            // Validate Pakistani (03xx / +923xx / 923xx) or international (+CC...) phone numbers
            const phoneRegex = /^(?:(?:\+|00)?92|0)3\d{9}$|^\+[1-9]\d{6,14}$/;
            const cleaned = String(value).replace(/[\s\-()]/g, '');
            const control = this.ngControl && this.ngControl.control;

            if (control) {
                const currentErrors = control.errors || {};
                if (phoneRegex.test(cleaned)) {
                    const { invalidPhone, ...remainingErrors } = currentErrors;
                    control.setErrors(Object.keys(remainingErrors).length ? remainingErrors : null);
                } else {
                    control.setErrors({ ...currentErrors, invalidPhone: true });
                }
            }
        }
    }
}
