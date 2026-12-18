import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { CommonService } from '../../../../../CommonService/CommonService';

/** Where an appointment is booked or moved to. */
export interface ScheduleSlot {
    /** HH:mm:ss */
    time: string;
    doctorId: number;
}

const SLOT_HEIGHT = 48; // 30 minutes
const EVENT_HEIGHT = 47;
const EVENT_OFFSET = 2;
const EVENT_MARGIN = 8;
const SNAP_MINUTES = 15;
const FIRST_VISIBLE_HOUR = 8;

const toPixels = (minutes: number) => minutes / 30 * SLOT_HEIGHT;
const pad = (value: number) => (value < 10 ? '0' : '') + value;
const toTime = (minutes: number) => pad(Math.floor(minutes / 60)) + ':' + pad(minutes % 60) + ':00';

/** One day, with a column for every doctor. */
@Component({
    selector: 'schedule-calendar',
    templateUrl: './schedule-calendar.component.html',
    styleUrls: ['./schedule-calendar.component.scss']
})
export class ScheduleCalendarComponent implements OnChanges, OnInit, AfterViewInit, OnDestroy {
    @Input() date: Date;
    @Input() doctors: any[] = [];
    @Input() appointments: any[] = [];
    @Output() appointmentClick = new EventEmitter<any>();
    @Output() slotClick = new EventEmitter<ScheduleSlot>();
    @Output() appointmentMove = new EventEmitter<{ appointment: any, slot: ScheduleSlot }>();
    @ViewChild('scroller') scroller: ElementRef;

    public slots: { label: string, time: string, minutes: number }[] = [];
    public columns: any[] = [];
    public gridColumns: string;
    public minWidth: number;
    public nowTop: number = null;
    private dragged: any;
    private dragOffset: number = 0;
    private clock: any;

    constructor(private commonService: CommonService) {
        for (let minutes = 0; minutes < 24 * 60; minutes += 30) {
            const time = toTime(minutes);
            this.slots.push({ minutes: minutes, time: time.slice(0, 5), label: commonService.GetTimeLabel(time) });
        }
    }

    ngOnInit(): void {
        this.clock = setInterval(() => this.setNow(), 60000);
    }

    ngAfterViewInit(): void {
        this.scroller.nativeElement.scrollTop = toPixels(FIRST_VISIBLE_HOUR * 60);
    }

    ngOnDestroy(): void {
        clearInterval(this.clock);
    }

    ngOnChanges(): void {
        const doctors = this.doctors || [];
        // written out: Angular's style sanitizer refuses repeat() and minmax()
        this.gridColumns = '70px' + ' 1fr'.repeat(Math.max(doctors.length, 1));
        this.minWidth = Math.max(560, 70 + doctors.length * 190);
        this.columns = doctors.map((doctor, index) => ({
            doctor: doctor,
            tone: index % 2 ? 'teal' : 'primary',
            initials: this.commonService.GetInitials(doctor.Name),
            events: this.layOut((this.appointments || []).filter(a => a.DoctorId == doctor.ID))
        }));
        this.setNow();
    }

    OnSlotClick(event: MouseEvent, minutes: number, doctor: any): void {
        // The lower half of a slot books the second quarter of an hour. Keyboard clicks have no position.
        const top = (event.currentTarget as HTMLElement).getBoundingClientRect().top;
        const isLowerHalf = event.detail > 0 && event.clientY - top >= SLOT_HEIGHT / 2;
        this.slotClick.emit({ time: toTime(minutes + (isLowerHalf ? SNAP_MINUTES : 0)), doctorId: doctor.ID });
    }

    OnDragStart(event: DragEvent, appointment: any): void {
        this.dragged = appointment;
        this.dragOffset = event.clientY - (event.currentTarget as HTMLElement).getBoundingClientRect().top;
        event.dataTransfer.setData('text', String(appointment.ID)); // Firefox needs data to start a drag
        event.dataTransfer.effectAllowed = 'move';
    }

    OnDragOver(event: DragEvent): void {
        if (this.dragged) event.preventDefault();
    }

    OnDrop(event: DragEvent, doctor: any): void {
        if (!this.dragged) return;
        event.preventDefault();
        const top = event.clientY - (event.currentTarget as HTMLElement).getBoundingClientRect().top - this.dragOffset - EVENT_OFFSET;
        const snapped = Math.round(top / SLOT_HEIGHT * 30 / SNAP_MINUTES) * SNAP_MINUTES;
        const time = toTime(Math.max(0, Math.min(snapped, 24 * 60 - SNAP_MINUTES)));
        const appointment = this.dragged;
        this.dragged = null;
        if (time !== appointment.AppointmentTime || doctor.ID != appointment.DoctorId) {
            this.appointmentMove.emit({ appointment: appointment, slot: { time: time, doctorId: doctor.ID } });
        }
    }

    TrackById(index: number, item: any): any {
        return item.appointment ? item.appointment.ID : item.doctor.ID;
    }

    private setNow(): void {
        const now = new Date();
        const isToday = this.date && new Date(this.date).toDateString() === now.toDateString();
        this.nowTop = isToday ? toPixels(now.getHours() * 60 + now.getMinutes()) : null;
    }

    /** Appointments that would cover each other are placed side by side. */
    private layOut(appointments: any[]): any[] {
        const events = appointments.map(a => {
            const parts = a.AppointmentTime.split(':');
            return {
                appointment: a,
                top: toPixels(Number(parts[0]) * 60 + Number(parts[1])) + EVENT_OFFSET,
                lane: 0, left: 0, width: ''
            };
        }).sort((a, b) => a.top - b.top);

        let group: any[] = [];
        let laneEnds: number[] = [];
        const closeGroup = () => {
            const share = 100 / laneEnds.length;
            group.forEach(e => {
                e.left = e.lane * share;
                e.width = 'calc(' + share + '% - ' + EVENT_MARGIN * 2 + 'px)';
            });
            group = [];
            laneEnds = [];
        };
        events.forEach(e => {
            if (group.length && laneEnds.every(end => end <= e.top)) closeGroup();
            const free = laneEnds.findIndex(end => end <= e.top);
            e.lane = free === -1 ? laneEnds.length : free;
            laneEnds[e.lane] = e.top + EVENT_HEIGHT;
            group.push(e);
        });
        if (group.length) closeGroup();
        return events;
    }
}
