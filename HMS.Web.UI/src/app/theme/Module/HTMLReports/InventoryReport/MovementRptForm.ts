import { Component, Input, ChangeDetectorRef, Output, OnInit, OnChanges, EventEmitter, ViewChild, ElementRef, HostListener } from '@angular/core';
import { FormGroup, FormControl, FormBuilder, Validators } from '@angular/forms';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { ReportService } from '../../../Module/Reports/ReportService';
import { ValidationVariables } from '../../../../AngularConfig/global';
import { CommonService } from '../../../../CommonService/CommonService';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { EncryptionService } from '../../../../CommonService/encryption.service';
import { IMyDateModel } from 'mydatepicker';
import { GlobalVariable } from '../../../../AngularConfig/global';
import { ReportModel } from '../../Reports/ReportModel';
import { Observable } from 'rxjs';
import { ActivatedRoute } from '@angular/router';
import { Router } from '@angular/router';
import { filter } from 'rxjs/operators';
declare var $: any;
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
@Component({
    selector: 'MovementRptForm',
    templateUrl: 'MovementRptForm.html',
    moduleId: module.id,
    providers: [ReportService],
})
export class MovementRptForm implements OnInit {
    @ViewChild('TABLE') TABLE: ElementRef;
    public model = new ReportModel();
    public Rights: any;
    public Keywords: any[] = [];
    public PayrollRegion: string;
    public DataList: any[];
    public CompanyName: string; public CompanyObj: any;
    public Form1: FormGroup; public totalCostValue = 0;
    public totalSaleValue = 0; 
    public totalStockValue = 0; 
    constructor(public _fb: FormBuilder,public _CommonService: CommonService, public loader: LoaderService
        , public _router: Router, private cdr: ChangeDetectorRef, public reportservice: ReportService, private encrypt: EncryptionService) {
        this.loader.ShowLoader();
        this.CompanyObj = JSON.parse(this.encrypt.decryptionAES(localStorage.getItem('company')));
        this.CompanyName = this.CompanyObj.CompanyName;
        //this.Keywords = this._CommonService.GetKeywords("");
        this.PayrollRegion = this._CommonService.getPayrollRegion();
    }
    ngOnInit() {
        var date = new Date();
        var firstDay = new Date(Date.UTC(date.getFullYear(), date.getMonth(), 1));
        var lastDay = new Date(Date.UTC(date.getFullYear(), date.getMonth() + 1, 0));
        this.model.FromDate = firstDay;
        this.model.ToDate = lastDay;
        this.Form1 = this._fb.group({
            ID: [''],
            FromDate: [''],
            ToDate: [''],
            PatientId: [''],
            DoctorId: [''],
            ProcedureId:['']
        });
    }
    LoadSearch() {
        $("#SearchByName").autocomplete({
            source: (request, response) => {
                this.loader.ShowLoader();
                this.reportservice.VendorSearch(request.term).then(m => {
                    response(m.ResultSet.result);
                    this.loader.HideLoader();
                });
            },
            minLength: 2,
            select: (event, ui) => {
                this.model.ProcedureId = ui.item.value;
                this.model.ProcedureName = ui.item.label;
                return ui.item.label;
            }
        });
    }
    RunReport() {
        this.loader.ShowLoader();
        if (this.model.ProcedureName == null || this.model.ProcedureName == "")
            this.model.ProcedureId = null;
        if (this.model.ItemName == null || this.model.ItemName == "")
            this.model.ItemId = null;
        this.reportservice.MovementRpt(this.model).then(m => {
            var result = JSON.parse(m._body);
            if (result.IsSuccess) {
                this.totalCostValue = 0;
                this.totalSaleValue = 0;
                this.totalStockValue = 0;
                const feeList = result.ResultSet.FeeList;
                this.DataList = Array.isArray(feeList)[0] ? feeList : Object.values(feeList)[0];
                this.totalCostValue = this.DataList.reduce((sum, item) => sum + item.CostPrice, 0);
                this.totalSaleValue = this.DataList.reduce((sum, item) => sum + item.Sale, 0);
                this.totalStockValue = this.DataList.reduce((sum, item) => sum + item.CurrentStock, 0);
                this.cdr.detectChanges();
                this.loader.HideLoader();
            } else
                this.loader.HideLoader();
        });
    }
    public DownloadPDF(): void {
        this.loader.ShowLoader();
        var data = document.getElementById('RptPDF');
        html2canvas(data, {
        scale: 3,
        useCORS: true,
        scrollY: -window.scrollY
    }).then(canvas => {
            const pageWidth = 210; // A4 width in mm
        const margin = 10;     // 10mm margin
        const imgWidth = pageWidth - 2 * margin;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        const pageHeight = imgHeight + 2 * margin; // auto page height 
            const contentDataURL = canvas.toDataURL('image/png')
            const pdf = new jsPDF('p', 'mm', [pageHeight, pageWidth]); // tall page
            var position = 0;
             pdf.addImage(contentDataURL, 'PNG', margin, margin, imgWidth, imgHeight);
            pdf.save('MovementRpt.pdf');
            this.loader.HideLoader();
        });
    }
    public DownloadExcel() {
        var data_type = 'data:application/vnd.ms-excel';
        var table_div = document.getElementById('RptPDF');
        var table_html = table_div.outerHTML.replace(/ /g, '%20');

        var a = document.createElement('a');
        a.href = data_type + ', ' + table_html;
        a.download = 'MovementRpt.xls';
        a.click();
    }
}
