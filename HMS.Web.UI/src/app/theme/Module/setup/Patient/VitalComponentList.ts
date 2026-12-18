import { Component, Input, OnInit } from '@angular/core';
import { CommonService } from '../../../../CommonService/CommonService';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { emr_vital } from './../Appointment/AppointmentModel';
import { AppointmentService } from './../Appointment/AppointmentService';

const DEFAULT_VITAL = 67;
const BLOOD_PRESSURE = 68;

/** "Vital" tab of the patient summary. */
@Component({
    selector: 'patient-vitals',
    templateUrl: './VitalComponentList.html',
    styleUrls: ['./summary-tab.scss'],
    moduleId: module.id,
    providers: [AppointmentService],
})
export class VitalComponentList implements OnInit {
    @Input() patientId: any;
    public readonly Tones = ['primary', 'teal', 'success', 'warning', 'info', 'danger'];
    public VitalModel = new emr_vital();
    public VitalList: any[] = [];
    /** Last value of each vital. */
    public Latest: any[] = [];
    /** The vital chosen in the form; the table then shows only its values. */
    public FilterId: number;
    public IsLoaded: boolean = false;
    public ControlRights: any;
    private vitals: any[] = [];

    constructor(private loader: LoaderService, private toastr: CommonToastrService, commonService: CommonService, private _AppointmentService: AppointmentService) {
        this.ControlRights = commonService.ScreenRights("24");
    }

    ngOnInit(): void {
        this.VitalModel.Date = new Date();
        this.VitalModel.VitalId = DEFAULT_VITAL;
        this.VitalModel.PatientId = this.patientId;
        this.LoadVitals();
    }

    get IsBloodPressure(): boolean {
        return this.VitalModel.VitalId == BLOOD_PRESSURE;
    }

    get Shown(): any[] {
        return this.FilterId ? this.vitals.filter(v => v.VitalId == this.FilterId) : this.vitals;
    }

    LoadVitals(): void {
        this.loader.ShowLoader();
        this._AppointmentService.GetAllVital(this.patientId).then(m => {
            const result = m.ResultSet || {};
            this.VitalList = result.VitalList || [];
            this.SetVitals(result.vitalObj);
            this.SetUnit();
            this.IsLoaded = true;
            this.loader.HideLoader();
        });
    }

    VitalChange(id: number): void {
        this.VitalModel.VitalId = id;
        this.VitalModel.Measure2 = null;
        this.FilterId = id;
        this.SetUnit();
    }

    AddVital(): void {
        const model = this.VitalModel;
        if (!model.VitalId) {
            this.toastr.Error("Error", "Please enter vital name.");
            return;
        }
        if (!model.Measure || this.IsBloodPressure && !model.Measure2) {
            this.toastr.Error("Error", "Please enter measure value.");
            return;
        }
        const entity = Object.assign(new emr_vital(), model);
        if (this.IsBloodPressure) entity.Measure = model.Measure + '/' + model.Measure2;
        this.loader.ShowLoader();
        this._AppointmentService.VitalSave(entity).then(m => {
            const result = JSON.parse(m._body);
            if (result.IsSuccess) {
                this.toastr.Success(result.Message);
                this.SetVitals(result.ResultSet.vitalObj);
                this.FilterId = null;
                model.Measure = null;
                model.Measure2 = null;
            }
            else
                this.toastr.Error('Error', result.ErrorMessage);
            this.loader.HideLoader();
        });
    }

    DeleteVital(vital: any): void {
        if (!confirm("Are you sure you want to delete selected record.")) return;
        this.loader.ShowLoader();
        this._AppointmentService.DeleteVital(vital.ID, vital.VitalId).then(m => {
            if (m.ErrorMessage) this.toastr.Error('Error', m.ErrorMessage);
            this.LoadVitals(); // the answer to a delete has one vital only
        });
    }

    private SetVitals(list: any[]): void {
        this.vitals = list || []; // newest first
        this.Latest = this.vitals.filter((v, i) => this.vitals.findIndex(x => x.VitalId === v.VitalId) === i);
    }

    private SetUnit(): void {
        const vital = this.VitalList.filter(a => a.ID == this.VitalModel.VitalId)[0];
        this.VitalModel.Unit = vital ? vital.Unit : null;
        this.VitalModel.Name = vital ? vital.Value : null;
    }
}
