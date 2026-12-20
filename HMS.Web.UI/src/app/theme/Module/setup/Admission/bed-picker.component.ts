import { Component, Input, OnChanges } from '@angular/core';
import { ControlContainer, NgForm } from '@angular/forms';

const WARD = 1, ROOM = 2;

/** Ward or room of an admission and, for a ward, its beds. Changes the admission it is given. */
@Component({
    selector: 'bed-picker',
    templateUrl: './bed-picker.component.html',
    styleUrls: ['./bed-picker.component.scss'],
    moduleId: module.id,
    viewProviders: [{ provide: ControlContainer, useExisting: NgForm }]
})
export class BedPickerComponent implements OnChanges {
    /** The ipd_admission, or a copy of it: TypeId, WardTypeId, BedId and RoomId are changed. */
    @Input() model: any;
    @Input() wards: any[] = [];
    @Input() rooms: any[] = [];
    @Input() beds: any[] = [];
    /** Beds of other patients. */
    @Input() occupied: number[] = [];
    public Types = [{ ID: WARD, Name: 'Ward' }, { ID: ROOM, Name: 'Room' }];
    public BedList: any[] = [];

    ngOnChanges(): void { this.ShowBeds(); }

    get IsWard(): boolean { return this.model.TypeId == WARD; }
    get IsRoom(): boolean { return this.model.TypeId == ROOM; }

    ChangeType(): void {
        if (this.IsWard) this.model.RoomId = null;
        if (this.IsRoom) this.model.WardTypeId = this.model.BedId = null;
        this.ShowBeds();
    }

    ChangeWard(): void {
        this.model.BedId = null; // a bed of the other ward
        this.ShowBeds();
    }

    IsOccupied(bed: any): boolean { return (this.occupied || []).indexOf(bed.ID) > -1; }

    private ShowBeds(): void {
        this.BedList = this.IsWard && this.model.WardTypeId ? (this.beds || []).filter(x => x.DependedDropDownValueID == this.model.WardTypeId) : [];
    }
}
