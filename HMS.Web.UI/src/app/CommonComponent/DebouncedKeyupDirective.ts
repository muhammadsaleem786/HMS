import { Directive, EventEmitter, HostListener, Input, OnDestroy, Output } from '@angular/core';

/**
 * Drop-in replacement for (keyup) on search boxes that call the API.
 *
 *   <input [(ngModel)]="PModel.SearchText" (hmsDebouncedKeyup)="Refresh()" />
 *
 * Emits once the user stops typing for `hmsDebounceTime` ms (default 300),
 * or immediately on Enter, and only when the text actually changed. Typing
 * "ahmed" now sends one list request instead of five, and a slow early
 * response can no longer overwrite the results for the full search term.
 */
@Directive({
    selector: '[hmsDebouncedKeyup]'
})
export class DebouncedKeyupDirective implements OnDestroy {
    @Input() hmsDebounceTime: number = 300;
    @Output() hmsDebouncedKeyup = new EventEmitter<KeyboardEvent>();

    private timer: any = null;
    private lastValue: string = null;

    // Re-read on every focus: a screen may have reset the search in code
    // (e.g. a Clear button) since our last emit.
    @HostListener('focus', ['$event'])
    onFocus(event: Event): void {
        this.lastValue = this.valueOf(event);
    }

    @HostListener('keyup', ['$event'])
    onKeyup(event: KeyboardEvent): void {
        this.cancel();
        if (event.key === 'Enter') {
            this.emit(event);
            return;
        }
        this.timer = setTimeout(() => this.emit(event), this.hmsDebounceTime);
    }

    ngOnDestroy(): void {
        this.cancel();
    }

    private emit(event: KeyboardEvent): void {
        this.timer = null;
        const value = this.valueOf(event);
        // Arrow keys, Shift, Tab etc. do not change the text: no request.
        if (value === this.lastValue) {
            return;
        }
        this.lastValue = value;
        this.hmsDebouncedKeyup.emit(event);
    }

    private cancel(): void {
        if (this.timer !== null) {
            clearTimeout(this.timer);
            this.timer = null;
        }
    }

    private valueOf(event: Event): string {
        const target = event && event.target as HTMLInputElement;
        return target && target.value != null ? String(target.value) : '';
    }
}
