import { Component, EventEmitter, Output, TemplateRef, ViewChild } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { DialogBox } from '../../../components/dialog-box';
import { lab_patient_test, lab_result_dt, lab_result_mf } from './CatalogModel';
import { LabService } from './LabService';
import { PriorityTone, SampleTone, StatusTone } from './lab-tests';

const SEARCH_DELAY = 400;
const OPEN_CASES = ',,,Open';
const COMPLETED = 4;

/** "Enter Results" dialog: the choice of an open test, then its findings. */
@Component({
    selector: 'lab-results',
    templateUrl: './lab-results.component.html',
    styleUrls: ['./lab-results.component.scss'],
    providers: [LabService]
})
export class LabResultsComponent extends DialogBox {
    @Output() saved = new EventEmitter<void>();
    @ViewChild('EnterResultModal') EnterResultModal: TemplateRef<any>;
    public Cases: any[] = [];
    public IsLoaded: boolean = false;
    public SearchText: string = '';
    /** The test whose findings are entered; none while it is chosen. */
    public Test: any;
    public Parameters: any[] = [];
    public Comment: string = '';
    public SampleTone = SampleTone;
    public PriorityTone = PriorityTone;
    public StatusTone = StatusTone;
    private searchTimer: any;
    private lastRequest: number = 0;

    constructor(loader: LoaderService, toastr: CommonToastrService, modalService: NgbModal, private _labService: LabService) {
        super(loader, toastr, modalService);
    }

    /** Opens the dialog for a test, or with the list of open tests. */
    Open(testId?: number): void {
        this.Test = null;
        if (testId) {
            this.LoadTest(testId, true);
            return;
        }
        this.SearchText = '';
        this.Cases = [];
        this.IsLoaded = false;
        this.LoadCases();
        this.OpenDialog(this.EnterResultModal, 672);
    }

    get Note(): string {
        return this.Test ? 'Test ' + this.Test.testId + ' · ' + this.Test.catalogName : 'Choose the test you want to update.';
    }

    OnSearch(): void {
        clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => this.LoadCases(), SEARCH_DELAY);
    }

    private LoadCases(): void {
        const request = ++this.lastRequest;
        this._labService.GetListWithParm(1, 20, 'Test#Test,Patient#Patient,Sample#Sample', '', 'Desc', this.SearchText.trim(), OPEN_CASES).then(m => {
            if (request !== this.lastRequest) return; // the search has changed since
            this.Cases = m.DataList || [];
            this.IsLoaded = true;
        });
    }

    LoadTest(id: number, open?: boolean): void {
        this.Wait(this._labService.GetById(id), m => {
            if (!m.IsSuccess || !m.ResultSet.result) {
                this.toastr.Error('Error', m.ErrorMessage || 'The test was not found.');
                return;
            }
            this.Test = m.ResultSet.result;
            this.Comment = this.Test.comment;
            this.Parameters = this.Test.Parameter || [];
            if (open) this.OpenDialog(this.EnterResultModal, 672);
        });
    }

    Count(status: string): number {
        return this.Parameters.filter(x => x.status === status).length;
    }

    FlagTone(status: string): string {
        return ({ Critical: 'danger', Abnormal: 'warning', Normal: 'success' } as any)[status];
    }

    /** Compares a result with the normal and the critical range. */
    SetResult(item: any, value: any): void {
        item.result = value;
        const text = value == null ? '' : String(value).replace(/,/g, '').trim();
        const result = text === '' ? NaN : Number(text);
        if (isNaN(result) || item.normalMin == null || item.normalMax == null) {
            item.status = '';
            return;
        }
        const isCritical = item.criticalLow != null && result <= Number(item.criticalLow) && result < Number(item.normalMin)
            || item.criticalHigh != null && result >= Number(item.criticalHigh) && result > Number(item.normalMax);
        const isNormal = result >= Number(item.normalMin) && result <= Number(item.normalMax);
        item.status = isCritical ? 'Critical' : isNormal ? 'Normal' : 'Abnormal';
    }

    /** Saves the findings and, if asked to, completes the test. */
    SaveResults(complete: boolean): void {
        if (!this.Parameters.length) return;
        if (complete && !confirm("Are you sure you want to mark this test as completed?")) return;
        const test = this.Test;
        const model = new lab_result_mf();
        model.ID = test.ID;
        model.PatientId = test.patientid;
        model.CatalogId = test.catalogId;
        model.PatientTestId = test.testId;
        model.Comment = this.Comment;
        model.lab_result_dt = this.Parameters.map(x => Object.assign(new lab_result_dt(), { ParameterId: x.parmId, Result: x.result, Status: x.status, Comment: x.comment }));
        this.Save(this._labService.SaveOrUpdateResult(model).then(m => {
            if (!complete || !JSON.parse(m._body).IsSuccess) return m;
            return this._labService.UpdateStatus(Object.assign(new lab_patient_test(), { ID: test.testId, StatusId: COMPLETED }));
        }));
    }

    protected Refresh(): void { this.saved.emit(); }
}
