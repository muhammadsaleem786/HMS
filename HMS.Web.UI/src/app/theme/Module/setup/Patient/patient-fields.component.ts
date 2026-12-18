import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { CommonService } from '../../../../CommonService/CommonService';

/** Main fields of a patient: the "Quick Add" tab of the patient form and the "Add New Patient" dialog. */
@Component({
    selector: 'patient-fields',
    templateUrl: './patient-fields.component.html'
})
export class PatientFieldsComponent {
    @Input() form: FormGroup;
    @Input() model: any;
    @Input() titles: any[] = [];
    @Input() genders: any[] = [];
    @Input() billTypes: any[] = [];
    @Input() submitted: boolean = false;
    @Input() cnicRequired: boolean = false;
    /** The patient form has the address on another tab. */
    @Input() showAddress: boolean = false;
    /** The patient summary leaves this field out. */
    @Input() showFather: boolean = true;
    @Input() photoUrl: string;
    @Output() genderChange = new EventEmitter<any>();
    @Output() photoUploaded = new EventEmitter<string>();
    @Output() photoRemoved = new EventEmitter<void>();

    constructor(private commonService: CommonService) { }

    get Initials(): string {
        return this.model.ID && this.model.PatientName ? this.commonService.GetInitials(this.model.PatientName) : '';
    }

    IsMissing(name: string): boolean {
        return this.submitted && this.form.controls[name].hasError('required');
    }

    OnAge(): void {
        this.model.DOB = null;
    }

    OnBirthDate(event: any): void {
        if (event) this.model.Age = new Date().getFullYear() - event.jsdate.getFullYear();
    }

    /** Puts the dashes of 12345-1234567-1 in place while typing. */
    FormatCnic(input: HTMLInputElement): void {
        const digits = input.value.replace(/\D/g, '').slice(0, 13);
        const text = [digits.slice(0, 5), digits.slice(5, 12), digits.slice(12)].filter(x => !!x).join('-');
        input.value = text;
        this.model.CNIC = text;
    }
}
