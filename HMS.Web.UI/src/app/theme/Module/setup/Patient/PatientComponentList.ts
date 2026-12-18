import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { PatientService } from './PatientService';
import { PaginationModel } from '../../../../CommonComponent/PaginationComponentConfig';
import { CommonService } from '../../../../CommonService/CommonService';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { EncryptionService } from '../../../../CommonService/encryption.service';
import { GlobalVariable } from '../../../../AngularConfig/global';
import { SummaryCard } from '../../../components/summary-cards.component';

const SEARCH_DELAY = 300;

@Component({
    moduleId: module.id,
    templateUrl: 'PatientComponentList.html',
    styleUrls: ['PatientComponentList.scss'],
    providers: [PatientService],
})
export class PatientComponentList implements OnInit, OnDestroy {
    public PModel = new PaginationModel();
    public PatientList: any[] = [];
    public Cards: SummaryCard[] = [];
    public IsLoaded: boolean = false;
    public ControlRights: any;
    public CompanyObj: any;
    /** Patient whose summary is open over the list; from the address, so a reload keeps it open. */
    public SummaryId: string;
    private querySubscription: Subscription;
    private searchTimer: any;
    private lastRequest: number = 0;

    constructor(public _CommonService: CommonService, public loader: LoaderService, public _PatientService: PatientService
        , public _router: Router, private route: ActivatedRoute, private encrypt: EncryptionService) {
        this.ControlRights = this._CommonService.ScreenRights("11");
        this.CompanyObj = JSON.parse(this.encrypt.decryptionAES(localStorage.getItem('company')));
        this.PModel.TotalRecord = 0;
        this.PModel.SortName = "";
        this.PModel.VisibleColumnInfo = "PatientName#PatientName,DOB#DOB,Email#Email,Mobile#Mobile,MRNO#MRNO,CNIC#CNIC";
        this.SetCards({});
    }

    ngOnInit(): void {
        this.querySubscription = this.route.queryParams.subscribe(params => this.SummaryId = params.summary);
        this.Refresh();
    }

    ngOnDestroy(): void {
        this.querySubscription.unsubscribe();
        clearTimeout(this.searchTimer);
    }

    Search(): void {
        clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => {
            this.PModel.CurrentPage = 1;
            this.Refresh();
        }, SEARCH_DELAY);
    }

    GoToPage(page: number): void {
        this.PModel.CurrentPage = page;
        this.Refresh();
    }

    Refresh(): void {
        const request = ++this.lastRequest;
        this.loader.ShowLoader();
        this._PatientService
            .GetList(this.PModel.CurrentPage, this.PModel.RecordPerPage, this.PModel.VisibleColumnInfo, this.PModel.SortName, this.PModel.SortOrder, this.PModel.SearchText).then(m => {
                if (request !== this.lastRequest) return; // a newer search is on its way
                this.PModel.TotalRecord = m.TotalRecord || 0;
                this.PatientList = m.DataList || [];
                this.PatientList.forEach(x => {
                    x.Image = x.Image ? GlobalVariable.BASE_Temp_File_URL + this.CompanyObj.CompanyID + '/' + x.Image : null;
                    x.Initials = this._CommonService.GetInitials(x.PatientName);
                });
                if (m.OtherDataModel) this.SetCards(m.OtherDataModel); // only with the first page of the whole list
                this.IsLoaded = true;
                this.loader.HideLoader();
            });
    }

    /** "29 Years, 3 Months, 2 Days" is shown as "29 Years"; a baby's age as "3 Months". */
    AgeLabel(age: string): string {
        const parts = (age || '').split(',').map(p => p.trim());
        return parts.filter(p => p && parseFloat(p) > 0)[0] || parts[parts.length - 1];
    }

    ViewSummery(id: any): void {
        this._router.navigate(['home/Patient'], { queryParams: { summary: id } });
    }

    CloseSummary(): void {
        this._router.navigate(['home/Patient']);
    }

    AddRecord(id: string): void {
        this.loader.ShowLoader();
        this._router.navigate(['home/Patient/savePatient'], { queryParams: { id: id } });
    }

    private SetCards(summary: any): void {
        const show = (value: any) => value === undefined || value === null ? '—' : Number(value).toLocaleString('en-US');
        this.Cards = [
            { label: 'Total patients', value: show(summary.TotalPatients), icon: 'users', tone: 'primary' },
            { label: 'New this month', value: show(summary.NewThisMonth), icon: 'user-round-plus', tone: 'teal' },
            { label: 'With outstanding balance', value: show(summary.WithOutstandingBalance), icon: 'wallet', tone: 'warning' }
        ];
    }
}
