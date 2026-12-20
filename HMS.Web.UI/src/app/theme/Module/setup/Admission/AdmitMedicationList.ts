import { Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { CommonService } from '../../../../CommonService/CommonService';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { AppointmentService } from './../Appointment/AppointmentService';
import { SaleService } from './../Items/POS/SaleService';
import { AdmissionTab } from './admission-tab';
import { ipd_admission_medication } from './AdmitModel';
import { AdmitService } from './AdmitService';
import { GivenItemsComponent } from './given-items.component';
declare var $: any;

/** "Medication" tab of an admission: what the doctor prescribed and what was given. */
@Component({
    templateUrl: './AdmitMedicationList.html',
    moduleId: module.id,
    providers: [AdmitService, AppointmentService, SaleService],
})
export class AdmitMedicationList extends AdmissionTab implements OnInit {
    public View: 'prescribed' | 'given' = 'prescribed';
    public ActiveOnly: boolean = true;
    public MedicationList: any[] = [];
    public MedicationLogList: any[] = [];
    public ControlRights: any;
    // New Prescription
    public model = new ipd_admission_medication();
    @ViewChild('Medication') Medication: TemplateRef<any>;
    @ViewChild(GivenItemsComponent) Given: GivenItemsComponent;

    constructor(loader: LoaderService, toastr: CommonToastrService, modalService: NgbModal, commonService: CommonService, private _AdmitService: AdmitService
        , private _AppointmentService: AppointmentService, private _SaleService: SaleService) {
        super(loader, toastr, modalService, "Date#Date,Name#Name,Prescription#Prescription,Requested#Requested");
        this.ControlRights = commonService.ScreenRights("40");
    }

    ngOnInit(): void {
        this.LoadList();
        this.LoadGiven();
    }

    get Shown(): any[] { return this.ActiveOnly ? this.MedicationList.filter(a => a.IsActive) : this.MedicationList; }

    LoadList(): void {
        this.ShowList(this._AdmitService.GetMedicationList(this.PModel.CurrentPage, this.PModel.RecordPerPage, this.PModel.VisibleColumnInfo, this.PModel.SortName, this.PModel.SortOrder, this.PModel.SearchText, this.AdmitId, this.PatientId),
            rows => this.MedicationList = rows);
    }

    LoadGiven(): void {
        this._AppointmentService.AdmitPatientLoadById(this.PatientId, this.AdmitId).then(m => this.MedicationLogList = m.ResultSet.MedicationLogList);
    }

    /** Records a dose of a prescribed medicine. */
    GiveDose(id: any): void {
        this.Wait(this._AdmitService.MedicationGetById(id, this.PatientId), m => this.Given.Add(m.ResultSet.Result.adm_item));
    }

    Stop(id: any): void {
        if (!confirm("Are you sure you want to stop this medicine?")) return;
        this.Wait(this._AdmitService.MedicationGetById(id, this.PatientId), m =>
            this.Save(this._AdmitService.MedicationSaveOrUpdate(Object.assign(m.ResultSet.Result, { IsActive: false }))));
    }

    Delete(id: any): void {
        this.ConfirmDelete(() => this._AdmitService.DeleteMedication(id));
    }

    OpenMedication(): void {
        this.model = new ipd_admission_medication();
        this.model.PrescriptionDate = new Date();
        this.OpenDialog(this.Medication, 672);
    }

    Edit(id: any): void {
        this.Wait(this._AdmitService.MedicationGetById(id, this.PatientId), m => {
            this.model = m.ResultSet.Result;
            this.model.MedicineName = m.ResultSet.Result.adm_item.Name;
            this.model.ItemId = m.ResultSet.Result.adm_item.ID;
            this.OpenDialog(this.Medication, 672);
        });
    }

    SaveMedication(): void {
        this.submitted = true;
        if (!this.model.MedicineName || !this.model.Prescription) return;
        this.model.AdmissionId = this.AdmitId;
        this.model.PatientId = this.PatientId;
        this.Save(this._AdmitService.MedicationSaveOrUpdate(this.model));
    }

    LoadMedicine(): void {
        $('#txtMedicine').autocomplete({
            source: (request, response) => {
                this.loader.ShowLoader();
                this._SaleService.searchByName(request.term).then(m => {
                    response(m.ResultSet.ItemInfo.map(item => Object.assign({}, item, { label: item.label + ' (qty:' + item.stock + ')' })));
                    this.loader.HideLoader();
                });
            },
            minLength: 3,
            focus: (event, ui) => {
                event.preventDefault();
                $('#txtMedicine').val(ui.item.label);
            },
            select: (event, ui) => {
                event.preventDefault(); // it would show the ID
                if (ui.item.stock < 0 && ui.item.IsAllowNegativeStock == false) {
                    this.toastr.Error("Error", "The item is out of stock.");
                    return;
                }
                this.model.MedicineName = ui.item.label;
                this.model.ItemId = ui.item.value;
                this.model.QuantityRequested = 1;
            }
        });
    }
}
