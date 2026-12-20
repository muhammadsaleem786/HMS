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

/** DIALOG_OPTIONS for a dialog of one of the widths in _admit.scss; the look "white" is there too. */
export function DialogOptions(width: 512 | 576 | 672 | 896, look: string = ''): any {
    return Object.assign({}, DIALOG_OPTIONS, { windowClass: DIALOG_OPTIONS.windowClass + ' w' + width + ' ' + look });
}

/** The time now as the time fields show it, such as "9:05 AM". */
export function TimeNow(): string {
    const now = new Date(), hours = now.getHours();
    return (hours % 12 || 12) + ':' + ('0' + now.getMinutes()).slice(-2) + (hours < 12 ? ' AM' : ' PM');
}

/** "14:30:00" or "2:30 PM" as "2:30 PM"; anything else is returned as it is. */
export function ToClock(time: string): string {
    const parts = /^(\d+):(\d+)(?::\d+(?:\.\d+)?)?\s*(am|pm)?$/i.exec((time || '').trim());
    if (!parts) return time || '';
    const hours = Number(parts[1]), half = parts[3] ? parts[3].toUpperCase() : hours < 12 ? 'AM' : 'PM';
    return (hours % 12 || 12) + ':' + parts[2] + ' ' + half;
}

/** "2:30 PM" as "14:30:00", the form the API expects. */
export function To24Hours(time: string): string {
    const parts = /^(\d+):(\d+)(?::\d+)?\s*(am|pm)?/i.exec((time || '').trim());
    if (!parts) return time;
    const half = (parts[3] || '').toLowerCase();
    let hours = Number(parts[1]);
    if (half === 'pm' && hours < 12) hours += 12;
    if (half === 'am' && hours === 12) hours = 0;
    return ('0' + hours).slice(-2) + ':' + parts[2] + ':00';
}
