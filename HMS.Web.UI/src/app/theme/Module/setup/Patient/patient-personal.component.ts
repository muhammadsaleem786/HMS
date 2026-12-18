import { Component, Input } from '@angular/core';
import { FormGroup } from '@angular/forms';

/** Second part of a patient's details: blood group, contacts, address. */
@Component({
    selector: 'patient-personal',
    templateUrl: './patient-personal.component.html',
    styles: [`
        .two-columns { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; max-width: 896px; }
        @media (min-width: 640px) {
            .two-columns { grid-template-columns: repeat(2, minmax(0, 1fr)); }
            .wide { grid-column: span 2; }
        }
    `]
})
export class PatientPersonalComponent {
    @Input() form: FormGroup;
    @Input() model: any;
    @Input() bloodGroups: any[] = [];
    /** False where <patient-fields>, which has the note too, is on the same tab. */
    @Input() showNotes: boolean = true;
}
