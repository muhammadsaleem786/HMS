import { Component, EventEmitter, Input, OnChanges, Output, TemplateRef, ViewChild } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { TimeNow, ToClock } from '../../../components/dialog';
import { AdmissionBox } from './admission-tab';
import { ipd_input_output } from './AdmitModel';
import { AdmitService } from './AdmitService';

/** "Intake / Output" box of the overview. */
@Component({
    selector: 'intake-output',
    templateUrl: './intake-output.component.html',
    styleUrls: ['./intake-output.component.scss'],
    providers: [AdmitService]
})
export class IntakeOutputComponent extends AdmissionBox implements OnChanges {
    /** InputOutputList of the admission. */
    @Input() entries: any[] = [];
    @Input() discharged: boolean = false;
    @Output() changed = new EventEmitter<void>();
    @ViewChild('InputModal') InputModal: TemplateRef<any>;
    public Rows: any[] = [];
    public Intake: string;
    public Output: string;
    // Add Input Output
    public Model = new ipd_input_output();
    public IntakeList: any[] = [];
    public OutputList: any[] = [];

    constructor(loader: LoaderService, toastr: CommonToastrService, modalService: NgbModal, private _AdmitService: AdmitService) {
        super(loader, toastr, modalService);
    }

    ngOnChanges(): void {
        this.Rows = this.entries.map(x => {
            const time = ToClock(x.Time);
            return {
                // the type and what was typed next to it
                Name: [x.TypeName, x.Medicine].filter((name, i, all) => name && all.indexOf(name) === i).join(' · ') || '—',
                IsOutput: (x.Type || '').trim() === 'O', Value: x.Value, Date: x.Date, Time: time,
                When: new Date(String(x.Date).slice(0, 10).replace(/-/g, '/') + ' ' + time).getTime() || 0
            };
        }).sort((a, b) => b.When - a.When);
        this.Intake = this.Total(false);
        this.Output = this.Total(true);
    }

    /** Sum of the amounts; values are text such as "250" or "250 ml". */
    private Total(isOutput: boolean): string {
        const total = this.Rows.filter(x => x.IsOutput === isOutput).reduce((sum, x) => sum + (parseFloat(x.Value) || 0), 0);
        return String(Math.round(total * 100) / 100);
    }

    Add(): void {
        this.Wait(this._AdmitService.GetIntakeDropDown(), m => {
            if (!m.IsSuccess) return;
            this.IntakeList = m.ResultSet.DropdownList.filter(a => a.DropDownID == 61);
            this.OutputList = m.ResultSet.DropdownList.filter(a => a.DropDownID == 62);
            this.Model = new ipd_input_output();
            this.Model.Date = new Date();
            this.Model.Time = TimeNow();
            this.OpenDialog(this.InputModal, 576);
        });
    }

    SaveEntry(): void {
        this.Model.AdmissionId = this.AdmitId;
        this.Model.PatientId = this.PatientId;
        this.Save(this._AdmitService.InputSaveOrUpdate(this.Model));
    }

    protected Refresh(): void { this.changed.emit(); }
}
