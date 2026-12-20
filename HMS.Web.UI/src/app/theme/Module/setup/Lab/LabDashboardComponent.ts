import { Component, OnDestroy, OnInit } from '@angular/core';
import { PaginationModel } from '../../../../CommonComponent/PaginationComponentConfig';
import { CommonService } from '../../../../CommonService/CommonService';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { lab_patient_test } from './CatalogModel';
import { LabService } from './LabService';
import { PriorityTone, SampleTone, StatusTone } from './lab-tests';

const SEARCH_DELAY = 400;
const COMPLETED = 4;

/** A figure above the list; choosing it shows only its tests. */
interface LabCard {
    key: string;
    label: string;
    tag: string;
    tone: string;
    value: number;
}

/** Laboratory page: the ordered tests with their status, results and prints. */
@Component({
    selector: 'app-LabDashboard',
    templateUrl: './LabDashboardComponent.html',
    styleUrls: ['./LabDashboardComponent.scss'],
    providers: [LabService],
})
export class LabDashboardComponent implements OnInit, OnDestroy {
    public PModel = new PaginationModel();
    public TestControlRights: any;
    public EnterResultControlRights: any;
    public Cards: LabCard[] = [];
    public Cases: any[] = [];
    public IsLoaded: boolean = false;
    // Filters
    public Departments: any[] = [];
    public Statuses: any[] = [];
    public Samples: any[] = [];
    public GenderList: any[] = [];
    public Department: string = '';
    public Status: string = '';
    public Sample: string = '';
    public Card: string = '';
    public SampleTone = SampleTone;
    public PriorityTone = PriorityTone;
    public StatusTone = StatusTone;
    private searchTimer: any;
    private lastRequest: number = 0;

    constructor(public _CommonService: CommonService, private loader: LoaderService, private toastr: CommonToastrService, private _labService: LabService) {
        this.TestControlRights = this._CommonService.ScreenRights("115");
        this.EnterResultControlRights = this._CommonService.ScreenRights("116");
        this.PModel.SortName = "";
        this.PModel.VisibleColumnInfo = "Test#Test,Patient#Patient,Sample#Sample";
        this.SetCards({});
    }

    ngOnInit(): void {
        this.Refresh();
    }

    ngOnDestroy(): void {
        clearTimeout(this.searchTimer);
    }

    Refresh(): void {
        const request = ++this.lastRequest;
        this.PModel.FilterID = [this.Department, this.Status, this.Sample, this.Card].join(',');
        this.loader.ShowLoader();
        this._labService.GetListWithParm(this.PModel.CurrentPage, this.PModel.RecordPerPage, this.PModel.VisibleColumnInfo, this.PModel.SortName, this.PModel.SortOrder, this.PModel.SearchText.trim(), this.PModel.FilterID).then(m => {
            this.loader.HideLoader();
            if (request !== this.lastRequest) return; // the filter has changed since
            this.PModel.TotalRecord = m.TotalRecord || 0;
            this.Cases = m.DataList || [];
            this.IsLoaded = true;
            const values = id => (m.OtherData3Model || []).filter(x => x.DropDownID === id);
            this.Departments = values(68);
            this.Statuses = values(72);
            this.Samples = values(71);
            this.GenderList = values(2);
            this.SetCards(m.OtherDataModel || {});
            if (!this.Cases.length && this.PModel.CurrentPage > 1) this.GoToPage(1); // the last test of the page is gone
        }, () => this.loader.HideLoader());
    }

    private SetCards(counts: any): void {
        this.Cards = [
            { key: 'Pending', label: 'Pending Tests', tag: 'Today', tone: 'primary', value: counts.PendingTests || 0 },
            { key: 'InProgress', label: 'In Progress', tag: 'Live', tone: 'info', value: counts.InProgressTests || 0 },
            { key: 'CompletedToday', label: 'Completed Today', tag: 'Today', tone: 'success', value: counts.CompletedToday || 0 },
            { key: 'Urgent', label: 'Urgent Tests', tag: 'High', tone: 'danger', value: counts.UrgentTests || 0 }
        ];
    }

    GoToPage(page: number): void {
        this.PModel.CurrentPage = page;
        this.Refresh();
    }

    OnSearch(): void {
        clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => this.GoToPage(1), SEARCH_DELAY);
    }

    /** Shows the tests of a card, or all again. */
    ChooseCard(card: LabCard): void {
        this.Card = this.Card === card.key ? '' : card.key;
        this.GoToPage(1);
    }

    ByKey(index: number, card: LabCard): string { return card.key; }

    OnStatusChange(item: any): void {
        if (item.statusId === COMPLETED && !confirm("Are you sure you want to mark this test as completed?")) {
            this.Refresh();
            return;
        }
        this.loader.ShowLoader();
        this._labService.UpdateStatus(Object.assign(new lab_patient_test(), { ID: item.testId, StatusId: item.statusId })).then(m => {
            this.loader.HideLoader();
            const result = JSON.parse(m._body);
            if (!result.IsSuccess) this.toastr.Error('Error', result.ErrorMessage);
            this.Refresh();
        }, () => this.loader.HideLoader());
    }

    Delete(id: string): void {
        if (!confirm("Are you sure you want to delete selected record.")) return;
        this.loader.ShowLoader();
        this._labService.Delete(id).then(m => {
            this.loader.HideLoader();
            if (m.ErrorMessage) this.toastr.Error('Error', m.ErrorMessage);
            this.Refresh();
        }, () => this.loader.HideLoader());
    }
}
