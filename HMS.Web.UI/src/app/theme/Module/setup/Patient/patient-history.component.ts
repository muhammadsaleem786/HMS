import { Component, Input } from '@angular/core';
import { FormGroup } from '@angular/forms';

/** Past, family and surgical history of a patient. */
@Component({
    selector: 'patient-history',
    templateUrl: './patient-history.component.html',
    styles: [`
        .one-column { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; max-width: 768px; }
        .one-column .small { min-height: 64px; }
    `]
})
export class PatientHistoryComponent {
    @Input() form: FormGroup;
    @Input() model: any;
}
