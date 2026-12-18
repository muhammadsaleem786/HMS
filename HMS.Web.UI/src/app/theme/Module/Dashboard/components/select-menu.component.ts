import { Component, ElementRef, EventEmitter, HostListener, Input, Output } from '@angular/core';

export interface SelectMenuOption {
    value: string;
    label: string;
}

@Component({
    selector: 'select-menu',
    templateUrl: './select-menu.component.html',
    styleUrls: ['./select-menu.component.scss']
})
export class SelectMenuComponent {
    @Input() options: SelectMenuOption[] = [];
    @Input() value: string;
    @Input() label: string;
    @Output() valueChange = new EventEmitter<string>();
    public isOpen: boolean = false;
    public activeIndex: number = 0;

    constructor(private host: ElementRef) { }

    get selectedLabel(): string {
        const selected = this.options.find(o => o.value === this.value);
        return selected ? selected.label : '';
    }

    toggle(): void {
        this.isOpen = !this.isOpen;
        this.activeIndex = Math.max(0, this.options.findIndex(o => o.value === this.value));
    }

    select(option: SelectMenuOption): void {
        this.isOpen = false;
        if (option.value !== this.value) {
            this.value = option.value;
            this.valueChange.emit(option.value);
        }
    }

    onKeydown(event: KeyboardEvent): void {
        const isArrow = event.key === 'ArrowDown' || event.key === 'ArrowUp';
        if (!this.isOpen) {
            if (isArrow) {
                event.preventDefault();
                this.toggle();
            }
            return;
        }
        if (isArrow) {
            event.preventDefault();
            const next = this.activeIndex + (event.key === 'ArrowDown' ? 1 : -1);
            this.activeIndex = Math.min(this.options.length - 1, Math.max(0, next));
        } else if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            this.select(this.options[this.activeIndex]);
        } else if (event.key === 'Escape' || event.key === 'Tab') {
            this.isOpen = false;
        }
    }

    @HostListener('document:click', ['$event'])
    onDocumentClick(event: MouseEvent): void {
        if (this.isOpen && !this.host.nativeElement.contains(event.target)) {
            this.isOpen = false;
        }
    }
}
