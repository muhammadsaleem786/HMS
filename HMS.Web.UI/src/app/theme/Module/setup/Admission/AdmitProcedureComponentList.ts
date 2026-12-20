import { Component, EventEmitter, Input, OnInit, Output, TemplateRef, ViewChild } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { CommonService } from '../../../../CommonService/CommonService';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { AppointmentService } from './../Appointment/AppointmentService';
import { SaleService } from './../Items/POS/SaleService';
import { Service } from './../Setting/Service/Service';
import { AdmissionTab } from './admission-tab';
import { ipd_procedure_charged, ipd_procedure_expense, ipd_procedure_medication, ipd_procedure_mf } from './AdmitModel';
import { AdmitService } from './AdmitService';
declare var $: any;

const BATCH_ITEM = 3;

/** Procedures of an admission, in the first box of the "Charges" tab. */
@Component({
    selector: 'admit-procedures',
    templateUrl: './AdmitProcedureComponentList.html',
    styleUrls: ['./AdmitProcedureComponentList.scss'],
    moduleId: module.id,
    providers: [AdmitService, AppointmentService, SaleService, Service],
})
export class AdmitProcedureComponentList extends AdmissionTab implements OnInit {
    @Input() currency: string;
    /** Number of procedures. */
    @Output() counted = new EventEmitter<number>();
    @Output() changed = new EventEmitter<void>();
    public ProcedureList: any[] = [];
    public ProeduresRights: any;
    // New Procedure
    public model = new ipd_procedure_mf();
    public CPTCodeList: any[] = [];
    public CategoryList: any[] = [];
    public Charged: any[] = [];
    public Medicines: any[] = [];
    public Expenses: any[] = [];
    @ViewChild('NewProcedure') NewProcedure: TemplateRef<any>;

    constructor(loader: LoaderService, toastr: CommonToastrService, modalService: NgbModal, commonService: CommonService, private _AdmitService: AdmitService
        , private _AppointmentService: AppointmentService, private _SaleService: SaleService, private _Service: Service) {
        super(loader, toastr, modalService, "DateRecorded#DateRecorded,Temperature#Temperature,Weight#Weight,Height#Height,SBP#SBP");
        this.ProeduresRights = commonService.ScreenRights("46");
    }

    ngOnInit(): void {
        this.LoadList();
    }

    LoadList(): void {
        this.ShowList(this._AdmitService.GetProeduresList(this.PModel.CurrentPage, this.PModel.RecordPerPage, this.PModel.VisibleColumnInfo, this.PModel.SortName, this.PModel.SortOrder, this.PModel.SearchText, this.AdmitId, this.PatientId, '0'), rows => {
            this.ProcedureList = rows;
            this.counted.emit(this.PModel.TotalRecord);
        });
    }

    protected Refresh(): void {
        this.LoadList();
        this.changed.emit();
    }

    Delete(id: any): void {
        this.ConfirmDelete(() => this._AdmitService.DeleteProcedure(id));
    }

    AddProcedure(): void {
        this.Wait(this._AdmitService.GetProeduresDropDown(this.PatientId), m => {
            if (!m.IsSuccess) return;
            const now = new Date();
            const procedure = new ipd_procedure_mf();
            procedure.Date = now;
            procedure.Time = ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2);
            this.ShowProcedure(procedure, m.ResultSet.DropdownList, [], [], []);
        });
    }

    Edit(id: any): void {
        this.Wait(this._AdmitService.ProcedureGetById(id), m => {
            const procedure = m.ResultSet.result;
            procedure.ipd_procedure_medication.forEach(x => x.MedicineName = x.emr_medicine.Medicine);
            this.ShowProcedure(procedure, m.ResultSet.DropdownList, procedure.ipd_procedure_charged, procedure.ipd_procedure_medication, procedure.ipd_procedure_expense);
        });
    }

    private ShowProcedure(procedure: ipd_procedure_mf, lists: any[], charged: any[], medicines: any[], expenses: any[]): void {
        this.model = procedure;
        this.CategoryList = lists.filter(a => a.DropDownID == 18);
        this.CPTCodeList = lists.filter(a => a.DropDownID == 29);
        this.Charged = charged.slice();
        this.Medicines = medicines.slice();
        this.Expenses = expenses.slice();
        this.OpenDialog(this.NewProcedure, 672);
    }

    CalAmount(): void {
        this.model.PaidAmount = (Number(this.model.Price) || 0) - (Number(this.model.Discount) || 0);
    }

    AddCharged(): void {
        const item = new ipd_procedure_charged();
        item.Date = new Date();
        this.Charged.push(item);
    }

    AddMedicine(): void { this.Medicines.push(new ipd_procedure_medication()); }
    AddExpense(): void { this.Expenses.push(new ipd_procedure_expense()); }

    SaveProcedure(): void {
        this.submitted = true;
        if (!this.model.PatientProcedure || !this.model.Physician) return;
        const missing = this.Charged.findIndex(x => x.IsBatch && !x.BatchId);
        if (missing > -1) {
            this.toastr.Error('Error', 'Batch# is required at the row no. ' + (missing + 1));
            return;
        }
        this.model.AdmissionId = this.AdmitId;
        this.model.PatientId = this.PatientId;
        this.model.ipd_procedure_charged = this.Charged;
        this.model.ipd_procedure_medication = this.Medicines;
        this.model.ipd_procedure_expense = this.Expenses;
        this.Save(this._AdmitService.ProcedureSaveOrUpdate(this.model));
    }

    // Searches

    private Search(id: string, find: (term: string) => Promise<any[]>, choose: (item: any) => void): void {
        $(id).autocomplete({
            source: (request, response) => {
                this.loader.ShowLoader();
                find(request.term).then(items => {
                    response(items);
                    this.loader.HideLoader();
                });
            },
            minLength: 3,
            focus: (event, ui) => {
                event.preventDefault();
                $(id).val(ui.item.label);
            },
            select: (event, ui) => {
                event.preventDefault(); // it would show the ID
                choose(ui.item);
            }
        });
    }

    LoadService(): void {
        this.Search('#txtService', term => this._Service.searchService(term).then(m => m.ResultSet.serviceInfo), item => {
            this.model.PatientProcedure = item.label;
            this.model.ServiceId = item.value;
            this.Wait(this._Service.GetById(item.value), m => {
                if (!m.IsSuccess) return;
                this.model.Price = m.ResultSet.Result.Price;
                this.model.Discount = 0;
                this.CalAmount();
                this.Charged = m.ResultSet.Result.emr_service_item.map(x => {
                    const found = m.ResultSet.itemList.find(y => y.ID == x.ItemId);
                    return Object.assign(x, { Item: found.Name, Date: x.CreatedDate, IsBatch: found.ItemTypeId == BATCH_ITEM });
                });
            });
        });
    }

    LoadItem(row: any, index: number): void {
        this.Search('#txtItem_' + index, term => this._SaleService.searchByName(term).then(m => m.ResultSet.ItemInfo), item => {
            if (item.stock < 0 && item.IsAllowNegativeStock == false) {
                this.toastr.Error("Error", "The item is out of stock.");
                return;
            }
            Object.assign(row, { ItemId: item.value, Item: item.label, Quantity: 1, IsBatch: item.Type == BATCH_ITEM });
        });
    }

    LoadBatch(row: any, index: number): void {
        this.Search('#txtBatch_' + index, term => this._SaleService.searchBatchNo(row.ItemId, term).then(m => m.ResultSet.BatchInfo),
            item => Object.assign(row, { Batch: item.label, BatchId: item.value }));
    }

    LoadMedicine(row: any, index: number): void {
        this.Search('#txtMedicine_' + index, term => this._AppointmentService.searchMedicine(term).then(m => m.ResultSet.medicineInfo),
            item => Object.assign(row, { MedicineId: item.value, MedicineName: item.label, Quantity: 1 }));
    }
}
