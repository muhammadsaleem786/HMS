import { Component, Input, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { CommonService } from '../../../../CommonService/CommonService';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { TimeNow, ToClock } from '../../../components/dialog';
import { AdmissionBox } from './admission-tab';
import { ipd_admission_vital } from './AdmitModel';
import { AdmitService } from './AdmitService';
import { Line, Trend, VITALS, Vital } from './vital-trend';

/** "Vitals" box of the overview: the last readings with their trends, the list of all and the form to add one. */
@Component({
    selector: 'admission-vitals',
    templateUrl: './admission-vitals.component.html',
    styleUrls: ['./admission-vitals.component.scss'],
    providers: [AdmitService]
})
export class AdmissionVitalsComponent extends AdmissionBox implements OnInit {
    @Input() discharged: boolean = false;
    @ViewChild('VitalList') VitalList: TemplateRef<any>;
    @ViewChild('VitalModal') VitalModal: TemplateRef<any>;
    @ViewChild('TrendModal') TrendModal: TemplateRef<any>;
    public readonly Ranges = [{ days: 1, label: 'Last 24 hours' }, { days: 3, label: '3 days' }, { days: 0, label: 'Whole stay' }];
    public Range: number = 1;
    public CanDelete: boolean;
    /** Newest first. */
    public Readings: any[] = [];
    public Tiles: Trend[] = [];
    public Selected: Vital;
    public VitalModel = new ipd_admission_vital();
    public readonly Fields = [
        { name: 'Temperature', label: 'Temperature (°F)' }, { name: 'SPO2', label: 'SPO2 (%)' },
        { name: 'Weight', label: 'Weight (KG)' }, { name: 'Height', label: 'Height (Feet)' },
        { name: 'Measure', label: 'BP Systolic' }, { name: 'Measure2', label: 'BP Diastolic' },
        { name: 'HeartRate', label: 'Heart Rate' }, { name: 'RespiratoryRate', label: 'Respiratory Rate' }
    ];

    constructor(loader: LoaderService, toastr: CommonToastrService, modalService: NgbModal, commonService: CommonService, private _AdmitService: AdmitService) {
        super(loader, toastr, modalService);
        this.CanDelete = commonService.ScreenRights("43").DeleteRights;
    }

    ngOnInit(): void {
        this.Refresh();
    }

    get LastRecorded(): any { return this.Readings[0]; }
    get Trend(): Trend { return this.Tiles.find(x => x.vital === this.Selected); }

    protected Refresh(): void {
        this._AdmitService.GetVilitListByAdmitId(this.AdmitId, this.PatientId).then(m => {
            this.Readings = (m.ResultSet ? m.ResultSet.result : []).map(x => {
                const time = ToClock(x.TimeRecorded);
                return Object.assign({}, x, { Time: time, When: new Date(String(x.DateRecorded).slice(0, 10).replace(/-/g, '/') + ' ' + time).getTime() || new Date(x.DateRecorded).getTime() });
            }).sort((a, b) => b.When - a.When);
            this.ShowRange(this.Range);
        });
    }

    /** Days back from the last reading; 0 shows the whole stay. */
    ShowRange(days: number): void {
        this.Range = days;
        const from = days && this.LastRecorded ? this.LastRecorded.When - days * 24 * 60 * 60 * 1000 : 0;
        this.Tiles = VITALS.map(vital => new Trend(vital, this.Readings, from));
    }

    IsAbnormal(name: string, reading: any): boolean {
        const vital = VITALS.find(x => x.field === name);
        return vital.lines.some(line => Line.Tag(line, vital.Values(reading)) !== 'Normal');
    }

    OpenTrend(vital: Vital): void {
        this.Selected = vital;
        this.OpenDialog(this.TrendModal, 672);
    }

    OpenVitalList(): void {
        this.OpenDialog(this.VitalList, 896);
    }

    DeleteVital(id: any): void {
        this.ConfirmDelete(() => this._AdmitService.DeleteVital(id));
    }

    AddVital(): void {
        this.VitalModel = new ipd_admission_vital();
        this.VitalModel.DateRecorded = new Date();
        this.VitalModel.TimeRecorded = TimeNow();
        this.OpenDialog(this.VitalModal, 672);
    }

    SaveVital(): void {
        this.submitted = true;
        const entity = this.VitalModel;
        if (!entity.DateRecorded) return;
        entity.AdmissionId = this.AdmitId;
        entity.PatientId = this.PatientId;
        entity.BP = [entity.Measure, entity.Measure2].filter(x => !!x).join('/');
        this.Save(this._AdmitService.VitalSaveOrUpdate(entity));
    }
}
