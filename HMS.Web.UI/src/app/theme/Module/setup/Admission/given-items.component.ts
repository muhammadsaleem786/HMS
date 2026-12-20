import { Component, EventEmitter, Input, OnChanges, Output, TemplateRef, ViewChild } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { TimeNow, ToClock } from '../../../components/dialog';
import { SaleService } from './../Items/POS/SaleService';
import { AdmissionBox } from './admission-tab';
import { ipd_medication_log } from './AdmitModel';
import { AdmitService } from './AdmitService';
declare var $: any;

const DAY = 24 * 60 * 60 * 1000;

/** "Medicines & Supplies Given": what was given on a day, by time. */
@Component({
    selector: 'given-items',
    templateUrl: './given-items.component.html',
    providers: [AdmitService, SaleService]
})
export class GivenItemsComponent extends AdmissionBox implements OnChanges {
    /** MedicationLogList of the admission. */
    @Input() log: any[] = [];
    @Input() discharged: boolean = false;
    /** The tab has a day to choose and deletes items; the overview shows the last day. */
    @Input() full: boolean = false;
    @Input() canDelete: boolean = false;
    @Output() changed = new EventEmitter<void>();
    @Output() viewAll = new EventEmitter<void>();
    @ViewChild('GivenModal') GivenModal: TemplateRef<any>;
    public Day: string;
    public Times: string[] = [];
    public Groups: { name: string, rows: any[] }[] = [];
    // Add Given Item
    public Model = new ipd_medication_log();
    public RouteList: any[] = [];
    private items: any[] = [];

    constructor(loader: LoaderService, toastr: CommonToastrService, modalService: NgbModal, private _AdmitService: AdmitService, private _SaleService: SaleService) {
        super(loader, toastr, modalService);
    }

    ngOnChanges(): void {
        if (!this.full || !this.Day) {
            const days = this.log.map(x => DayOf(x.Date)).sort();
            this.Day = days.length ? days[days.length - 1] : LocalDay(new Date());
        }
        this.ShowDay();
    }

    /** "Today, ", "Yesterday, " or nothing. */
    get DayName(): string {
        const days = [0, 1].map(ago => LocalDay(new Date(Date.now() - ago * DAY)));
        return ['Today, ', 'Yesterday, '][days.indexOf(this.Day)] || '';
    }

    ShowDay(): void {
        const given = this.log.filter(x => DayOf(x.Date) === this.Day);
        this.Times = given.map(x => ToClock(x.Time)).filter((x, i, all) => all.indexOf(x) === i).sort((a, b) => Minutes(a) - Minutes(b));
        const groups: any = {};
        given.forEach(x => {
            const group = groups[x.Category || ''] = groups[x.Category || ''] || {};
            const key = x.Medicine + '|' + (x.RouteVal || '');
            const row = group[key] = group[key] || { Medicine: x.Medicine, Route: x.RouteVal, Total: 0, Doses: {}, Ids: [] };
            const dose = Number(x.Value) || 0, time = ToClock(x.Time);
            row.Doses[time] = (row.Doses[time] || 0) + dose;
            row.Total += dose;
            row.Ids.push(x.ID);
        });
        this.Groups = Object.keys(groups).sort().map(name => ({ name: name || 'Other items', rows: Object.keys(groups[name]).map(key => groups[name][key]) }));
    }

    /** Deletes what was given of an item on this day. */
    DeleteRow(row: any): void {
        this.ConfirmDelete(() => Promise.all(row.Ids.map(id => this._AdmitService.DeleteMedicatioLog(id))).then(results => results.find((m: any) => m.ErrorMessage) || {}));
    }

    /** Opens "Add Given Item", for a prescribed medicine or an empty one. */
    Add(item?: { ID: number, Name: string }): void {
        this.Wait(this._AdmitService.GetMedicationDropDown(), m => {
            if (!m.IsSuccess) return;
            this.RouteList = m.ResultSet.DropdownList.filter(a => a.DropDownID == 63);
            this.Model = new ipd_medication_log();
            this.Model.Date = new Date();
            this.Model.Time = TimeNow();
            this.Model.Dose = '1';
            this.items = [];
            if (item) {
                this.Model.DrugId = item.ID;
                this.Model.MedicineName = item.Name;
                this._SaleService.searchByName(item.Name).then(found => this.items = found.ResultSet.ItemInfo); // for the stock
            }
            this.OpenDialog(this.GivenModal, 576);
        });
    }

    LoadItem(): void {
        $('#txtDrug').autocomplete({
            source: (request, response) => {
                this.loader.ShowLoader();
                this._SaleService.searchByName(request.term).then(m => {
                    this.items = m.ResultSet.ItemInfo;
                    response(this.items.map(item => Object.assign({}, item, { label: item.label + ' (qty:' + item.stock + ')' })));
                    this.loader.HideLoader();
                });
            },
            minLength: 3,
            focus: (event, ui) => {
                event.preventDefault();
                $('#txtDrug').val(ui.item.label);
            },
            select: (event, ui) => {
                event.preventDefault(); // it would show the ID
                if (ui.item.stock < 0 && ui.item.IsAllowNegativeStock == false) {
                    this.toastr.Error("Error", "The item is out of stock.");
                    return;
                }
                this.Model.MedicineName = ui.item.label;
                this.Model.DrugId = ui.item.value;
            }
        });
    }

    SaveGiven(): void {
        this.submitted = true;
        if (!this.Model.DrugId || !this.Model.Dose) return;
        const item = this.items.find(a => a.value == this.Model.DrugId);
        if (!item || Number(this.Model.Dose) <= item.stock) {
            this.SaveModel();
            return;
        }
        swal({
            title: "Are you sure?",
            text: "The entered quantity exceeds the available stock.",
            icon: "warning",
            buttons: ['Cancel', 'Yes'],
            dangerMode: true,
        }).then(isSure => {
            if (isSure) this.SaveModel();
        });
    }

    private SaveModel(): void {
        this.Model.AdmissionId = this.AdmitId;
        this.Model.PatientId = this.PatientId;
        this.Save(this._AdmitService.MedicatioLogSaveOrUpdate(this.Model));
    }

    protected Refresh(): void { this.changed.emit(); }
}

function DayOf(date: any): string { return String(date || '').slice(0, 10); }

function LocalDay(date: Date): string {
    return date.getFullYear() + '-' + ('0' + (date.getMonth() + 1)).slice(-2) + '-' + ('0' + date.getDate()).slice(-2);
}

function Minutes(clock: string): number {
    const parts = /^(\d+):(\d+) (AM|PM)$/.exec(clock);
    return parts ? (Number(parts[1]) % 12 + (parts[3] === 'PM' ? 12 : 0)) * 60 + Number(parts[2]) : 0;
}
