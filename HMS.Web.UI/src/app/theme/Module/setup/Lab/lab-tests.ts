/** Tone of the label of a sample, such as "Blood". */
export function SampleTone(sample: string): string {
    return ({ Urine: 'warning', Swab: 'teal' } as any)[sample] || 'danger';
}

/** Tone of the label of a priority, such as "Routine". */
export function PriorityTone(priority: string): string {
    return ({ Routine: 'muted', Urgent: 'warning' } as any)[priority] || 'danger';
}

/** Tone of the label of a status: pending, sample collected, in progress or completed. */
export function StatusTone(statusId: number): string {
    return ['warning', 'primary', 'info', 'success'][statusId - 1] || 'muted';
}

/** The samples that tests need, such as "Blood (2 tests), Urine (1 test)". */
export function SampleSummary(tests: any[]): string {
    const names = tests.map(x => x.sample || 'Sample');
    return names.filter((x, i) => names.indexOf(x) === i).map(name => {
        const count = names.filter(x => x === name).length;
        return name + ' (' + count + (count === 1 ? ' test)' : ' tests)');
    }).join(', ');
}
