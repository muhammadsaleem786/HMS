import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { CommonService } from '../../../../../CommonService/CommonService';
import { SummaryCard } from '../../../../components/summary-cards.component';
import { ScheduleSlot } from './schedule-calendar.component';

/** IDs of the appointment statuses (sys_drop_down_value, drop-down 1). */
const STATUS = { All: 1, Missed: 2, Arrival: 5, Scheduled: 25 };

/**
 * The day's appointments: figures, date bar, patient list, filters and calendar.
 * While a patient is open, the projected content takes the calendar's place.
 */
@Component({
    selector: 'schedule-board',
    templateUrl: './schedule-board.component.html',
    styleUrls: ['./schedule-board.component.scss']
})
export class ScheduleBoardComponent implements OnChanges {
    @Input() date: Date;
    @Input() appointments: any[] = [];
    /** All statuses with their count for the day; the active one has IsActive. */
    @Input() statuses: any[] = [];
    /** Doctors in the doctor list; the ones in the calendar have IsDoctor. */
    @Input() doctors: any[] = [];
    /** Doctors in the calendar. */
    @Input() calendarDoctors: any[] = [];
    @Input() selectedId: number;
    @Input() isPast: boolean = false;
    @Input() showDoctors: boolean = false;
    @Input() detailOpen: boolean = false;
    @Input() page: number = 1;
    @Input() totalPages: number = 1;

    /** Asked for the calendar or the list on a phone while a patient is open. */
    @Output() detailClose = new EventEmitter<void>();
    @Output() dateChange = new EventEmitter<Date>();
    @Output() refresh = new EventEmitter<void>();
    @Output() pageChange = new EventEmitter<number>();
    @Output() patientOpen = new EventEmitter<any>();
    @Output() whatsApp = new EventEmitter<any>();
    @Output() statusChange = new EventEmitter<{ appointment: any, statusId: number }>();
    @Output() statusFilter = new EventEmitter<number>();
    @Output() doctorToggle = new EventEmitter<{ doctor: any, checked: boolean }>();
    /** The search box was left with a text that matches nobody in the list. */
    @Output() searchMiss = new EventEmitter<string>();
    @Output() appointmentClick = new EventEmitter<any>();
    @Output() slotClick = new EventEmitter<ScheduleSlot>();
    @Output() appointmentMove = new EventEmitter<{ appointment: any, slot: ScheduleSlot }>();

    public cards: SummaryCard[] = [];
    public visible: any[] = [];
    public statusOptions: any[] = [];
    public searchText: string = '';
    public dateValue: string = '';
    /** Phones and tablets show the calendar or the list, not both. */
    public mobileView: 'calendar' | 'list' = 'calendar';
    public filtersOpen: boolean = false;

    constructor(private commonService: CommonService) { }

    ngOnChanges(): void {
        const statuses = this.statuses || [];
        const count = (id: number) => {
            const value = this.CountOf(statuses.filter(s => s.ID == id)[0]);
            return (value < 10 ? '0' : '') + value;
        };
        this.cards = [
            { label: 'Total appointments', value: count(STATUS.All), icon: 'calendar-days', tone: 'primary' },
            { label: 'Scheduled', value: count(STATUS.Scheduled), icon: 'clock', tone: 'teal' },
            { label: 'Arrived', value: count(STATUS.Arrival), icon: 'calendar-check', tone: 'success' },
            { label: 'Missed', value: count(STATUS.Missed), icon: 'users', tone: 'warning' }
        ];
        this.statusOptions = statuses.filter(s => s.ID != STATUS.All);
        this.dateValue = this.date ? this.commonService.GetFormatDate(this.date) : '';

        const doctorIds = (this.calendarDoctors || []).map(d => Number(d.ID));
        (this.appointments || []).forEach(a => {
            const status = statuses.filter(s => s.ID == a.StatusId)[0];
            a.StatusName = status ? status.Value : '';
            a.Tone = this.commonService.StatusTone(a.StatusName);
            a.TimeLabel = this.commonService.GetTimeLabel(a.AppointmentTime);
            a.Initials = this.commonService.GetInitials(a.PatientName);
            a.AvatarTone = doctorIds.indexOf(Number(a.DoctorId)) % 2 === 1 ? 'teal' : 'primary';
            a.Summary = [a.PatientName, a.DoctorName, a.TimeLabel, a.PatientProblem, a.Notes, a.CreatedBy && 'Created by ' + a.CreatedBy]
                .filter(x => x).join('\n');
        });
        this.Filter();
    }

    /** The API uses both spellings. */
    CountOf(status: any): number {
        return status ? status.Count || status.count || 0 : 0;
    }

    Filter(): void {
        const text = this.searchText.trim().toLowerCase();
        const contains = (value: any) => String(value || '').toLowerCase().indexOf(text) > -1;
        this.visible = (this.appointments || []).filter(a => contains(a.PatientName) || contains(a.MRNO) || contains(a.Mobile));
    }

    OnSearchLeft(): void {
        if (this.searchText.trim() && !this.visible.length) this.searchMiss.emit(this.searchText);
    }

    ClearFilters(): void {
        this.searchText = '';
        this.Filter();
        this.statusFilter.emit(STATUS.All);
    }

    MoveDay(days: number): void {
        const date = new Date(this.date);
        date.setDate(date.getDate() + days);
        this.dateChange.emit(date);
    }

    Today(): void {
        this.dateChange.emit(new Date());
    }

    OnDatePicked(value: string): void {
        if (!value) return;
        const parts = value.split('-').map(Number);
        if (parts[0] < 1900) return; // the year is still being typed
        this.dateChange.emit(new Date(parts[0], parts[1] - 1, parts[2]));
    }

    ShowMobile(view: 'calendar' | 'list'): void {
        this.mobileView = view;
        this.filtersOpen = false;
        if (this.detailOpen) this.detailClose.emit();
    }
}
