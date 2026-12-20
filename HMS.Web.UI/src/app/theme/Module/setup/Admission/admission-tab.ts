import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { PaginationModel } from '../../../../CommonComponent/PaginationComponentConfig';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { DialogBox } from '../../../components/dialog-box';

/** A part of the page of an admission, with its dialogs. */
export abstract class AdmissionBox extends DialogBox {
    public AdmitId: any = localStorage.getItem('AdmitId');
    public PatientId: any = localStorage.getItem('PatientId');
}

/** A tab of an admission with a list in pages. */
export abstract class AdmissionTab extends AdmissionBox {
    public PModel = new PaginationModel();
    public DischargeDate: any;
    public IsLoaded: boolean = false;

    constructor(loader: LoaderService, toastr: CommonToastrService, modalService: NgbModal, columns: string) {
        super(loader, toastr, modalService);
        this.PModel.SortName = "";
        this.PModel.TotalRecord = 0;
        this.PModel.VisibleColumnInfo = columns;
    }

    /** Nothing is added or deleted after the discharge. */
    get IsDischarged(): boolean { return this.DischargeDate != null; }

    protected abstract LoadList(): void;

    protected Refresh(): void { this.LoadList(); }

    GoToPage(page: number): void {
        this.PModel.CurrentPage = page;
        this.LoadList();
    }

    /** Shows a page of the list. */
    protected ShowList(request: Promise<any>, show: (rows: any[]) => void): void {
        this.Wait(request, m => {
            this.PModel.TotalRecord = m.TotalRecord || 0;
            this.DischargeDate = m.OtherDataModel ? m.OtherDataModel.DischargeDate : null;
            show(m.DataList || m.PatientList || []);
            this.IsLoaded = true;
        });
    }
}
