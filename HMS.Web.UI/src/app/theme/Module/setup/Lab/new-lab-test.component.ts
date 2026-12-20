import { Component, EventEmitter, Input, Output, TemplateRef, ViewChild } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { StylePatientResults } from '../../../components/dialog';
import { DialogBox } from '../../../components/dialog-box';
import { lab_patient_test } from './CatalogModel';
import { LabService } from './LabService';
import { SampleSummary } from './lab-tests';
declare var $: any;

/** "New Test" dialog: orders tests for a patient. */
@Component({
    selector: 'new-lab-test',
    templateUrl: './new-lab-test.component.html',
    styleUrls: ['./new-lab-test.component.scss'],
    providers: [LabService]
})
export class NewLabTestComponent extends DialogBox {
    @Input() genders: any[] = [];
    @Output() saved = new EventEmitter<void>();
    @ViewChild('NewTestOrderModal') NewTestOrderModal: TemplateRef<any>;
    public model = new lab_patient_test();
    public Priorities: any[] = [];
    /** Tests of the laboratory; the selected ones are ordered. */
    public Tests: any[] = [];

    constructor(loader: LoaderService, toastr: CommonToastrService, modalService: NgbModal, private _labService: LabService) {
        super(loader, toastr, modalService);
    }

    Open(): void {
        this.Wait(Promise.all([this._labService.FormLoad(), this._labService.GetPriorities()]), ([tests, priorities]) => {
            if (!tests.IsSuccess) return;
            this.Tests = tests.ResultSet.resultObj.map(x => Object.assign({}, x, { selected: false }));
            this.Priorities = priorities.IsSuccess ? priorities.ResultSet.result : [];
            this.model = Object.assign(new lab_patient_test(), { PriorityId: 1, DiscountType: '%' });
            this.OpenDialog(this.NewTestOrderModal, 672);
        });
    }

    get SelectedTests(): any[] { return this.Tests.filter(x => x.selected); }
    get Samples(): string { return SampleSummary(this.SelectedTests); }
    get SubTotal(): number { return this.SelectedTests.reduce((sum, x) => sum + (Number(x.price) || 0), 0); }
    get Discount(): number {
        const discount = Number(this.model.Discount) || 0;
        return this.model.DiscountType === '%' ? this.SubTotal * discount / 100 : discount;
    }

    // Patient

    LoadPatient(): void {
        $('#PatientSearch').autocomplete({
            source: (request, response) => {
                this._labService.SearchPatient(request.term).then(m => response(m.ResultSet.PatientInfo));
            },
            minLength: 3,
            focus: event => event.preventDefault(), // it would show the ID
            select: (event, ui) => {
                event.preventDefault();
                this.SetPatient(ui.item.value, ui.item.PatientName, ui.item.Age, ui.item.Gender);
                this.SelectPrescribed(ui.item.value);
            }
        });
        StylePatientResults('#PatientSearch');
    }

    /** Another name was typed: the patient has to be chosen again. */
    ClearPatient(): void {
        this.SetPatient(null, this.model.PatientName, null, '');
    }

    AddPatient(patient: any): void {
        this.SetPatient(patient.ID, patient.PatientName, patient.Age, patient.Gender == 1 ? 'Male' : patient.Gender == 2 ? 'Female' : 'Other');
    }

    private SetPatient(id: number, name: string, age: number, gender: string): void {
        Object.assign(this.model, { PatientId: id, PatientName: name, Age: age, Gender: gender });
    }

    /** Selects the tests of the prescription the patient got today. */
    private SelectPrescribed(patientId: number): void {
        this.Wait(this._labService.SelectedPatientLoadTest(patientId), m => {
            if (!m.IsSuccess) return;
            const ids = m.ResultSet.result.map(x => x.InvestigationId);
            this.Tests.forEach(x => x.selected = ids.indexOf(x.ID) > -1);
        });
    }

    // Amounts

    /** No more than 100 percent. */
    CheckDiscount(): void {
        if (this.model.DiscountType === '%' && Number(this.model.Discount) > 100) this.model.Discount = 0;
    }

    SaveTest(): void {
        this.submitted = true;
        if (!this.model.PatientId || !this.model.PriorityId || !this.SelectedTests.length) return;
        this.model.CatalogIds = this.SelectedTests.map(x => x.ID).join(',');
        this.model.DiscountAmount = this.Discount;
        this.model.Total = this.SubTotal;
        this.Save(this._labService.SaveOrUpdate(this.model));
    }

    protected Refresh(): void { this.saved.emit(); }
}
