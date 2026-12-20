import { Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { CommonService } from '../../../../CommonService/CommonService';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { LabService } from '../Lab/LabService';
import { SampleSummary } from '../Lab/lab-tests';
import { AdmissionTab } from './admission-tab';
import { ipd_admission_lab } from './AdmitModel';
import { AdmitService } from './AdmitService';
import { AdmitSummeryComponentList } from './AdmitSummeryComponentList';

/** "Labs" tab of an admission. */
@Component({
    templateUrl: './AdmitLabsComponentList.html',
    styleUrls: ['./AdmitLabsComponentList.scss'],
    moduleId: module.id,
    providers: [AdmitService, LabService],
})
export class AdmitLabsComponentList extends AdmissionTab implements OnInit {
    public LabList: any[] = [];
    public ControlRights: any;
    // Labs Detail
    public model = new ipd_admission_lab();
    /** Tests of the laboratory; the selected ones are requested. */
    public Tests: any[] = [];
    public Priorities: any[] = [];
    @ViewChild('OpenLabsModal') OpenLabsModal: TemplateRef<any>;

    constructor(loader: LoaderService, toastr: CommonToastrService, modalService: NgbModal, commonService: CommonService, public admission: AdmitSummeryComponentList
        , private _AdmitService: AdmitService, private _labService: LabService) {
        super(loader, toastr, modalService, "ReferringPhysician#ReferringPhysician,ClinicalNotes#ClinicalNotes,Type#Type");
        this.ControlRights = commonService.ScreenRights("42");
    }

    ngOnInit(): void {
        this.LoadList();
    }

    LoadList(): void {
        this.ShowList(this._AdmitService.GetLabList(this.PModel.CurrentPage, this.PModel.RecordPerPage, this.PModel.VisibleColumnInfo, this.PModel.SortName, this.PModel.SortOrder, this.PModel.SearchText, this.AdmitId, this.PatientId),
            rows => this.LabList = rows);
    }

    Delete(id: any): void {
        this.ConfirmDelete(() => this._AdmitService.DeleteLab(id));
    }

    get SelectedTests(): any[] { return this.Tests.filter(x => x.selected); }
    get Samples(): string { return SampleSummary(this.SelectedTests); }

    OpenLabs(): void {
        this.Wait(Promise.all([this._AdmitService.GetLabDropDown(this.PatientId), this._labService.GetPriorities()]), ([m, priorities]) => {
            if (!m.IsSuccess) return;
            const patient = m.ResultSet.patientInfo;
            this.Tests = m.ResultSet.resultObj.map(t => Object.assign({}, t, { selected: false }));
            this.Priorities = priorities.IsSuccess ? priorities.ResultSet.result : [];
            this.model = Object.assign(new ipd_admission_lab(), { PriorityId: 1, PatientName: patient.PatientName, PatientId: patient.ID, Age: patient.Age, Gender: patient.Gender });
            this.OpenDialog(this.OpenLabsModal, 672);
        });
    }

    SaveLab(): void {
        this.submitted = true;
        if (!this.model.PriorityId || !this.SelectedTests.length) return;
        this.model.CatalogIds = this.SelectedTests.map(x => x.ID).join(',');
        this.model.AdmissionId = this.AdmitId;
        this.model.PatientId = this.PatientId;
        this.Save(this._AdmitService.LabSaveOrUpdate(this.model));
    }
}
