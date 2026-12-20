import { Component, TemplateRef, ViewChild } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { GlobalVariable } from '../../../../AngularConfig/global';
import { CommonToastrService } from '../../../../CommonService/CommonToastrService';
import { EncryptionService } from '../../../../CommonService/encryption.service';
import { LoaderService } from '../../../../CommonService/LoaderService';
import { DialogBox } from '../../../components/dialog-box';
import { LabService } from './LabService';

/** What the laboratory prints: the label of a sample, the invoice and the report. */
@Component({
    selector: 'lab-prints',
    templateUrl: './lab-prints.component.html',
    providers: [LabService]
})
export class LabPrintsComponent extends DialogBox {
    @ViewChild('PrintLabelModal') PrintLabelModal: TemplateRef<any>;
    @ViewChild('InvoiceModal') InvoiceModal: TemplateRef<any>;
    @ViewChild('ReportModal') ReportModal: TemplateRef<any>;
    public valueForUser: any;
    // Label
    public selectedSample: any;
    // Invoice
    public InvoiceCompanyInfo: any;
    public InvoiceTestModel: any[] = [];
    public SubTotal: number = 0;
    public TotalDiscount: number = 0;
    public Total: number = 0;
    // Report
    public ReportModel: any;
    private fileUrl: string;

    constructor(loader: LoaderService, toastr: CommonToastrService, modalService: NgbModal, encrypt: EncryptionService, private sanitizer: DomSanitizer, private _labService: LabService) {
        super(loader, toastr, modalService);
        this.valueForUser = JSON.parse(encrypt.decryptionAES(localStorage.getItem('currentUser')));
        this.fileUrl = GlobalVariable.BASE_Temp_File_URL + JSON.parse(encrypt.decryptionAES(localStorage.getItem('company'))).CompanyID + '/';
    }

    OpenLabel(item: any): void {
        this.Wait(this._labService.GetPrintById(item.testId, item.serialNo), m => {
            if (!m.IsSuccess) return;
            this.selectedSample = m.ResultSet.result.Header;
            this.OpenDialog(this.PrintLabelModal, 576);
        });
    }

    OpenInvoice(invoiceNo: string): void {
        if (!invoiceNo) {
            this.toastr.Error('Error', 'Invalid invoice no.');
            return;
        }
        this.Wait(this._labService.GetBillByInvoiceNo(invoiceNo), m => {
            const invoice = m.IsSuccess && m.ResultSet.result && m.ResultSet.result[0];
            if (!invoice) {
                this.toastr.Error('Error', m.ErrorMessage || 'Invalid invoice no.');
                return;
            }
            if (invoice.CompanyLogo) invoice.CompanyLogo = this.fileUrl + invoice.CompanyLogo;
            this.InvoiceCompanyInfo = invoice;
            this.InvoiceTestModel = invoice.InvoiceModel;
            this.SubTotal = invoice.Total;
            this.TotalDiscount = invoice.DiscountAmount;
            this.Total = this.SubTotal - this.TotalDiscount;
            this.OpenDialog(this.InvoiceModal, 896);
        });
    }

    OpenReport(testId: string): void {
        this.Wait(this._labService.GenerateReport(testId), m => {
            if (!m.IsSuccess) return;
            this.ReportModel = m.ResultSet;
            if (this.ReportModel.CollectionCenterImage) this.ReportModel.CompanyLogo = this.fileUrl + this.ReportModel.CollectionCenterImage;
            this.ReportModel.safeHeader = this.sanitizer.bypassSecurityTrustHtml(this.ReportModel.Header);
            this.ReportModel.safeFooter = this.sanitizer.bypassSecurityTrustHtml(this.ReportModel.Footer);
            this.OpenDialog(this.ReportModal, 896);
        });
    }

    protected Refresh(): void { } // nothing is saved here
}
