import { Component, Input } from '@angular/core';
import { FormGroup } from '@angular/forms';

type HealthSection = 'illness' | 'allergies' | 'habits';

export const ILLNESSES = [
    { field: 'Illness_Diabetes', label: 'Diabetes' },
    { field: 'Illness_Tuberculosis', label: 'Tuberculosis' },
    { field: 'Illness_HeartPatient', label: 'Heart Patient' },
    { field: 'Illness_BloodPressure', label: 'Blood Pressure' },
    { field: 'Illness_Migraine', label: 'Migraine' },
    { field: 'Illness_LungsRelated', label: 'Lungs related' }
];
export const ALLERGIES = ['Allergies_Food', 'Allergies_Drug', 'Allergies_Other'];

/** Illnesses, allergies and habits of a patient, one section open at a time. */
@Component({
    selector: 'patient-health',
    templateUrl: './patient-health.component.html',
    styleUrls: ['./patient-health.component.scss']
})
export class PatientHealthComponent {
    @Input() form: FormGroup;
    @Input() model: any;
    @Input() showCounts: boolean = false;
    public Section: HealthSection | '' = 'illness';
    public readonly Illnesses = ILLNESSES;
    public readonly Habits = [
        { field: 'Habits_Smoking', label: 'Smoking' },
        { field: 'Habits_Drinking', label: 'Drinking' },
        { field: 'Habits_Tobacco', label: 'Tobacco' }
    ];
    public readonly HabitChoices = [
        { value: 'N', label: 'Never' },
        { value: 'O', label: 'Occasional' },
        { value: 'H', label: 'Habitual' }
    ];
    private readonly fields: { [section: string]: string[] } = {
        illness: ILLNESSES.map(x => x.field).concat('Illness_Other'),
        allergies: ALLERGIES,
        habits: this.Habits.map(x => x.field).concat('Habits_Other')
    };

    Toggle(section: HealthSection): void {
        this.Section = this.Section === section ? '' : section;
    }

    Count(section: HealthSection): number {
        return this.fields[section].filter(f => this.model[f] && this.model[f] !== 'N').length;
    }
}
