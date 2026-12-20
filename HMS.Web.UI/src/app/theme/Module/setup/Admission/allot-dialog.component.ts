import { Component, EventEmitter, Output, TemplateRef, ViewChild } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { AdmissionBox } from './admission-tab';
import { AdmitService } from './AdmitService';

/** "Allot No" dialog: the ward, room and bed of an admission. */
@Component({
    selector: 'allot-dialog',
    templateUrl: './allot-dialog.component.html',
    providers: [AdmitService]
})
export class AllotDialogComponent extends AdmissionBox {
    @Output() saved = new EventEmitter<void>();
    @ViewChild('AllotNo') AllotNo: TemplateRef<any>;
    public model: any;
    public WardList: any[] = [];
    public RoomList: any[] = [];
    public BedList: any[] = [];
    public OccupiedBedIds: number[] = [];

    constructor(loader: LoaderService, toastr: CommonToastrService, modalService: NgbModal, private _AdmitService: AdmitService) {
        super(loader, toastr, modalService);
    }

    Open(admissionId: any): void {
        this.Wait(this._AdmitService.WardDropDown(admissionId), m => {
            if (!m.IsSuccess) return;
            this.WardList = m.ResultSet.WardList;
            this.RoomList = m.ResultSet.RoomList;
            this.BedList = m.ResultSet.BedList;
            this.OccupiedBedIds = m.ResultSet.OccupiedBedIds || [];
            this.model = m.ResultSet.obj;
            this.OpenDialog(this.AllotNo, 672);
        });
    }

    SaveAllotment(): void {
        this.Save(this._AdmitService.SaveOrUpdate(this.model));
    }

    protected Refresh(): void { this.saved.emit(); }
}
