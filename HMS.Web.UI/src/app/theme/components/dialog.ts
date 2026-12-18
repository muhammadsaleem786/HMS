declare var $: any;

/** Options for NgbModal.open() that give a dialog the new look; see _forms.scss. */
export const DIALOG_OPTIONS = { windowClass: 'hms-dialog', backdropClass: 'hms-backdrop', centered: true };

/** Shows the patients found by a jQuery UI autocomplete with their MR number and mobile. */
export function StylePatientResults(selector: string): void {
    const input = $(selector);
    if (!input.length) return;
    input.autocomplete('option', 'classes', { 'ui-autocomplete': 'hms-results' });
    input.autocomplete('instance')._renderItem = (list: any, item: any) => {
        const details = [item.MRNO && 'MR ' + item.MRNO, item.Phone].filter(x => x).join(' · ');
        const text = $('<span>').text(item.PatientName || item.label).append($('<small>').text(details));
        return $('<li>').append($('<div>').append(text, $('<b>').text('Select'))).appendTo(list);
    };
}

/** Prints the coupon of the open appointment dialog in a window of its own. */
export function PrintCoupon(): void {
    const coupon = document.getElementById('print-section');
    const popup = coupon && window.open('', '_blank', 'width=800,height=600');
    if (!popup) return;
    popup.document.open();
    popup.document.write('<html><head><title>Print</title></head><body onload="window.print();window.close()">' + coupon.innerHTML + '</body></html>');
    popup.document.close();
}
