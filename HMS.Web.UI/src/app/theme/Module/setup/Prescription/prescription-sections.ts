/** Sections of a prescription, in order: the prescription form and the patient details of the schedule. */
export const PRESCRIPTION_SECTIONS = [
    { key: 'vital', title: 'Vital', icon: 'heart-pulse' },
    { key: 'history', title: 'Clinical History', icon: 'clipboard-list' },
    { key: 'note', title: 'Clinical Note', icon: 'stethoscope' },
    { key: 'medicines', title: 'Medicines', icon: 'pill' },
    { key: 'plan', title: 'Plan', icon: 'list-checks' },
    { key: 'notes', title: 'Notes For Patient', icon: 'message-square-text' },
    { key: 'follow', title: 'Follow Up / Surgery', icon: 'calendar-clock' }
];

/** Short line under a section title; empty while the section has nothing in it. */
export function PrescriptionSectionNote(form: any, key: string): string {
    const model = form.PrescriptionModel;
    const count = (n: number, one: string, many: string) => n + ' ' + (n == 1 ? one : many);
    const lines = (text: string) => (text || '').split(/<br\s*\/?>|<\/p>|<\/li>|\n/i)
        .filter(line => line.replace(/<[^>]*>|&nbsp;/g, '').trim() != '').length;
    const chosen = (list: any[]) => list.filter(a => a.IsSelected).length;
    switch (key) {
        case 'vital':
            return form.emr_vital_dynamicArray.slice(0, 3).map(v => v.Name + ' ' + v.Measure).join(' · ');
        case 'history':
            return lines(model.ClinicalNote) ? count(lines(model.ClinicalNote), 'line', 'lines') : '';
        case 'note':
            return [
                [chosen(form.emr_prescription_complaint_dynamicArray), 'complaint', 'complaints'],
                [chosen(form.emr_prescription_observation_dynamicArray), 'examination', 'examinations'],
                [chosen(form.emr_prescription_investigation_dynamicArray), 'investigation', 'investigations'],
                [chosen(form.emr_prescription_diagnos_dynamicArray), 'diagnosis', 'diagnoses']
            ].filter(p => p[0] > 0).map(p => count(<number>p[0], <string>p[1], <string>p[2])).join(' · ');
        case 'medicines':
            const medicines = form.emr_prescription_treatment_dynamicArray.filter(a => a.MedicineName).length;
            return medicines ? count(medicines, 'medicine', 'medicines') : '';
        case 'plan':
            return lines(model.PlanNote) ? count(lines(model.PlanNote), 'line', 'lines') : '';
        case 'notes':
            return lines(model.Notes) ? count(lines(model.Notes), 'line', 'lines') : '';
        case 'follow':
            const parts = [];
            if (model.IsCreateAppointment) parts.push('Appointment');
            if (model.Day) parts.push('in ' + model.Day + (model.Day == '1' ? ' day' : ' days'));
            if (model.FollowUpTime) parts.push(model.FollowUpTime);
            return parts.join(' · ');
    }
    return '';
}


/**
 * Shows the suggestions and stars of another doctor in the clinical note.
 * What is already selected stays selected; the lists come from PrescriptionLoad.
 */
export function ShowDoctorFavorites(form: any, resultSet: any) {
    const lists = [
        ['ComplaintList', 'ComplaintId', 'emr_prescription_complaint_dynamicArray'],
        ['ObservationList', 'ObservationId', 'emr_prescription_observation_dynamicArray'],
        ['InvestigationsList', 'InvestigationId', 'emr_prescription_investigation_dynamicArray'],
        ['DiagnosisList', 'DiagnosId', 'emr_prescription_diagnos_dynamicArray']
    ];
    lists.forEach(([source, id, shown]) => {
        const suggestions = resultSet[source] || [];
        const selected = form[shown].filter(a => a.IsSelected);
        selected.filter(a => a[id] != null).forEach(a => {
            const match = suggestions.filter(b => b.id == a[id])[0];
            a.Isfavorite = match ? match.Isfavorite : 0;
            a.favoriteId = match ? match.favoriteId : null;
        });
        suggestions.forEach(a => {
            a.IsSelected = false;
            a[id] = a.id;
        });
        form[source] = suggestions;
        form[shown] = selected.concat(suggestions.filter(a => !selected.some(b => b[id] == a.id)));
    });
}
