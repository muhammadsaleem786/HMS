/** A message that is ready to send, as the API returns it. */
export interface WhatsAppMessage {
    PhoneNumber: string;
    Text: string;
    PatientName: string;
}

/** 0300 1234567, +92 300 1234567 and 00923001234567 all become 923001234567; '' for anything that is no number. */
export function InternationalNumber(mobile: string): string {
    let digits = (mobile || '').replace(/[^0-9]/g, '');
    if (digits.indexOf('00') === 0) digits = digits.slice(2);
    else if (digits.charAt(0) === '0') digits = '92' + digits.slice(1);
    else if (digits.length === 10 && digits.charAt(0) === '3') digits = '92' + digits;
    return digits.length >= 10 && digits.length <= 15 ? digits : '';
}

const APP_CHOICE = 'whatsapp-app';

export function OnComputer(): boolean {
    return !window.matchMedia('(pointer: coarse)').matches;
}

/**
 * On a computer the user picks the WhatsApp app (the default: it can take the PDF) or WhatsApp Web, and the choice is kept.
 * WhatsApp Web always opens in a new tab: it cuts itself off from the page that opened it, so no page can use its tab again.
 */
export function UsesApp(): boolean {
    return OnComputer() && localStorage.getItem(APP_CHOICE) !== '0'; // the app unless the user picked WhatsApp Web
}

export function SetUsesApp(app: boolean): void {
    localStorage.setItem(APP_CHOICE, app ? '1' : '0');
}

/** Opens the chat with the text filled in: in the WhatsApp app of the computer, or else wa.me (the app on a phone, WhatsApp Web on a computer). */
export function OpenChat(mobile: string, text: string): void {
    const number = InternationalNumber(mobile);
    if (!number) return;
    if (UsesApp()) window.location.href = 'whatsapp://send?phone=' + number + '&text=' + encodeURIComponent(text || '');
    else window.open('https://wa.me/' + number + '?text=' + encodeURIComponent(text || ''), '_blank', 'noopener');
}
