import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { CommonService } from '../../../../CommonService/CommonService';

/**
 * Content of the "Appointment Detail" dialog of the schedule, the dashboard and the patient summary.
 * The page that opens it owns the appointment and attaches its jQuery plugins to
 * #PatientSearchByName, #ServiceSearch and #basicExample (the time).
 */
@Component({
    selector: 'appointment-dialog',
    templateUrl: './appointment-dialog.component.html'
})
export class AppointmentDialogComponent {
    @Input() form: FormGroup;
    @Input() model: any;
    @Input() doctors: any[] = [];
    @Input() statuses: any[] = [];
    @Input() reminders: any[] = [];
    @Input() companyName: string;
    @Input() submitted: boolean = false;
    /** Users without the billing right save from the first tab. */
    @Input() hasBilling: boolean = true;
    @Input() canSave: boolean = true;
    @Input() canAddPatient: boolean = true;
    /** The schedule saves before it prints; the dashboard only prints the coupon. */
    @Input() savesBeforePrint: boolean = true;
    @Input() canPrintPrescription: boolean = true;

    @Output() dismiss = new EventEmitter<void>();
    @Output() patientSearch = new EventEmitter<void>();
    @Output() patientLeft = new EventEmitter<void>();
    @Output() addPatient = new EventEmitter<void>();
    @Output() doctorChange = new EventEmitter<void>();
    @Output() dateChange = new EventEmitter<any>();
    @Output() timeOpen = new EventEmitter<void>();
    @Output() timeChange = new EventEmitter<void>();
    @Output() serviceSearch = new EventEmitter<void>();
    @Output() amountChange = new EventEmitter<void>();
    @Output() paidChange = new EventEmitter<void>();
    @Output() save = new EventEmitter<void>();
    @Output() printCoupon = new EventEmitter<void>();
    @Output() printPrescription = new EventEmitter<void>();

    public tab: 'appointment' | 'billing' = 'appointment';
    public currency: string;

    constructor(private commonService: CommonService) {
        this.currency = commonService.getCurrency() || 'Rs';
    }

    get DoctorName(): string {
        const doctor = (this.doctors || []).filter(d => d.ID == this.model.DoctorId)[0];
        return doctor ? doctor.Name : this.model.DoctorName || '';
    }

    get MrNo(): string {
        return this.model.MrNo || this.model.MRNO || '';
    }

    get PatientInitials(): string {
        return this.commonService.GetInitials(this.model.PatientName || '');
    }

    IsMissing(name: string): boolean {
        return this.submitted && this.form.controls[name].hasError('required');
    }

    OpenBilling(): void {
        this.tab = 'billing';
        this.serviceSearch.emit();
    }

    /** The page checks the appointment; a missing patient, date or time is on the first tab. */
    Submit(action: EventEmitter<void>): void {
        if (!this.model.PatientId || !this.model.AppointmentDate || !this.model.AppointmentTime) this.tab = 'appointment';
        action.emit();
    }

    /** Amounts are digits with at most one decimal point. */
    CleanAmount(input: HTMLInputElement, field: string): void {
        const text = input.value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
        if (text === input.value) return;
        input.value = text;
        this.model[field] = text;
    }
}
