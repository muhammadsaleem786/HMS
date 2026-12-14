import { Component, OnInit, ViewEncapsulation, HostListener, OnDestroy } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CompanyService } from './Module/setup/Setting/Company/company.service';
import { themeService } from './themeService';
import { LoaderService } from '../CommonService/LoaderService';
import { AsidebarService } from '../CommonService/AsidebarService';
import { CommonToastrService } from '../CommonService/CommonToastrService';
import { Company } from './Module/models/company.model';
import { NotificationAlertModel } from './themeModel';
import { ValidationVariables } from '../AngularConfig/global';
import { CommonService } from '../CommonService/CommonService';
import { EncryptionService } from '../CommonService/encryption.service';
@Component({
    selector: "",
    templateUrl: "./theme.component.html",
    encapsulation: ViewEncapsulation.None,
    providers: [CompanyService, themeService]
})
export class ThemeComponent implements OnInit, OnDestroy {
    Form1: FormGroup;
    public submitted: boolean;
    public SettingToggle: boolean = false;
    public slideToggle: boolean = false;
    public slideToggleClass: boolean = false;
    public isCompanyExist: boolean;
    public UnreadNotificationCount: number = 0;
    public NotificationList = new Array<NotificationAlertModel>();
    public NotifAlertModel = new NotificationAlertModel();
    public Keywords: any[] = [];
    public Languageid: number;
    public IsPortalLogin: any;
    public Rights: number[] = [];
    public Modules: number[] = [];
    public CompanyObj: any;
    public model = new Company();

    // ---- Top bar -------------------------------------------------------
    public PageTitle: string = '';
    public PageSection: string = '';
    public TodayLabel: string = new Date().toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    private static readonly PageTitles: { [segment: string]: [string, string] } = {
        dashboard: ['Overview', 'Dashboard'],
        Appoint: ['Clinical', 'Appointments'],
        Patient: ['Clinical', 'Patients'],
        Summary: ['Patients', 'Patient summary'],
        Prescription: ['Clinical', 'Prescriptions'],
        lab: ['Clinical', 'Laboratory'],
        Admit: ['Inpatient', 'Admissions'],
        AdmitSummary: ['Inpatient', 'Admission details'],
        Billing: ['Finance', 'Billing'],
        Income: ['Finance', 'Income'],
        Expense: ['Finance', 'Expenses'],
        salepayment: ['Finance', 'Sale payments'],
        Payment: ['Finance', 'Payments'],
        Sale: ['Pharmacy', 'Point of sale'],
        Salehold: ['Pharmacy', 'Held sales'],
        saleinv: ['Pharmacy', 'Sales'],
        quoteinv: ['Pharmacy', 'Quotes'],
        Item: ['Inventory', 'Items'],
        Restock: ['Inventory', 'Restock'],
        Expire: ['Inventory', 'Expiring items'],
        ImportItem: ['Inventory', 'Import items'],
        Invoice: ['Inventory', 'Purchases'],
        Vendor: ['Inventory', 'Vendors'],
        Employee: ['HR & Payroll', 'Employees'],
        Payroll: ['HR & Payroll', 'Payroll'],
        Attendance: ['HR & Payroll', 'Attendance'],
        Timeattendance: ['HR & Payroll', 'Time attendance'],
        Timelist: ['HR & Payroll', 'Time entries'],
        Leaveentry: ['HR & Payroll', 'Leave'],
        vacationsickleave: ['HR & Payroll', 'Vacation & sick leave'],
        Loan: ['HR & Payroll', 'Loans'],
        Allowance: ['HR & Payroll', 'Allowances'],
        Deduction: ['HR & Payroll', 'Deductions'],
        Department: ['HR & Payroll', 'Departments'],
        Designation: ['HR & Payroll', 'Designations'],
        Schedule: ['HR & Payroll', 'Pay schedules'],
        holiday: ['HR & Payroll', 'Holidays'],
        locations: ['HR & Payroll', 'Locations'],
        zktlist: ['HR & Payroll', 'Attendance devices'],
        report: ['Reports', 'Reports'],
        session: ['Settings', 'Sessions'],
        setup: ['Settings', 'Setup'],
        aplicationUser: ['Settings', 'Users'],
        userrole: ['Settings', 'Roles'],
        Profile: ['Account', 'Profile'],
        changepassword: ['Account', 'Change password'],
        Admin: ['Platform', 'Subscriptions'],
    };
    constructor(public _fb: FormBuilder, private encrypt: EncryptionService, public _router: Router, public companyService: CompanyService
        , public loader: LoaderService, public _AsidebarService: AsidebarService, public _themeService: themeService
        , public toastr: CommonToastrService, public commonservice: CommonService, ) {
        this.Rights = JSON.parse(this.encrypt.decryptionAES(localStorage.getItem('Rights')));
        this.IsPortalLogin = localStorage.getItem("PortalLogin");
        this.CompanyObj = JSON.parse(this.encrypt.decryptionAES(localStorage.getItem('company')));
        if (this.IsPortalLogin == 'false') {
            //this.Keywords = this.commonservice.GetKeywords("AsideNav");
            this.Languageid = JSON.parse(localStorage.getItem('lingualId'));
            if (this.Languageid == 2)
                this.slideToggleClass = true;
            else
                this.slideToggleClass = false;
        }
    }
    ngOnInit() {
        this.Form1 = this._fb.group({
            ContactPersonFirstName: ['', [Validators.required, Validators.pattern(ValidationVariables.AlphabetPattern)]],
            ContactPersonLastName: ['', [Validators.required, Validators.pattern(ValidationVariables.AlphabetPattern)]],
            GenderID: [''],
            Phone: [''],
            Fax: [''],
            Email: [''],
        });
        this.UpdatePageTitle(this._router.url);
        this.routerSubscription = this._router.events.subscribe(event => {
            if (event instanceof NavigationEnd) {
                this.UpdatePageTitle(event.urlAfterRedirects || event.url);
                if (window.innerWidth < 768 && this.id === 1) {
                    this.id = 0;
                }
            }
        });
    }
    UpdatePageTitle(url: string) {
        // url looks like /home/<segment>[/...][?query]
        const path = (url || '').split('?')[0].split('#')[0];
        const parts = path.split('/').filter(p => p && p !== 'home');
        const segment = parts.length ? parts[0].replace(/:.*$/, '') : 'dashboard';
        const known = ThemeComponent.PageTitles[segment];
        if (known) {
            this.PageSection = known[0];
            this.PageTitle = known[1];
        } else {
            this.PageSection = 'Settings';
            this.PageTitle = segment.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase());
        }
        if (parts.length > 1 && /^save/i.test(parts[1])) {
            this.PageSection = this.PageTitle;
            this.PageTitle = 'Details';
        }
    }
    SaveEditContactInfo(isValid: boolean): void {
        this.submitted = true; // set form submit to true
        if (isValid) {
            this.loader.ShowLoader();
            this.submitted = false;
            this.companyService.EditContact(this.model).then(m => {
                var result = JSON.parse(m._body);
                if (result.IsSuccess) {
                    this.loader.HideLoader();
                    this.toastr.Success(result.Message);
                    localStorage.setItem('Company', JSON.stringify(result.ResultSet.Company));
                }
                else
                    this.toastr.Error('Error', result.ErrorMessage);

                this.loader.HideLoader();
            });
        }
    }
    IsvalidPhone(txtbxName: string) {
        var re = new RegExp('^[+]*[(]{0,1}[0-9]{1,4}[)]{0,1}[-\s\./0-9]*$');
        if (txtbxName == 'CPM' && !re.test(this.model.Phone))
            this.model.Phone = '';
        if (txtbxName == 'WP' && !re.test(this.model.Fax))
            this.model.Fax = '';
    }
    GetProfile() {
        this.loader.ShowLoader();
        var companyID = this.CompanyObj.CompanyID;
        if (companyID) {
            this.companyService.GetById(parseInt(companyID)).then(m => {
                if (m.IsSuccess)
                    this.model = m.ResultSet;
                else {
                    this.toastr.Error('Error', 'Company not found!');
                    this._router.navigate(['/login']);
                }
                this.loader.HideLoader();
            });
        }
    }
    id = 0;
    private routerSubscription: any;

    @HostListener('window:resize')
    onWindowResize() {
        if (window.innerWidth >= 768 && this.id === 1) {
            this.id = 0;
        }
    }

    ngOnDestroy() {
        if (this.routerSubscription) {
            this.routerSubscription.unsubscribe();
        }
    }

    AssignParentClass() {
        if (this.id == 1) {
            this.id = 0;
        }
        else {
            this.id = 1;
        }
    }
    HitslideToggle() {
        this.slideToggle = !this.slideToggle;
        if (!this.slideToggle) {
            let Ids: number[] = [];
            var model = this.NotificationList.forEach(x => {
                Ids.push(x.ID);
            });
            var NotifiIds = Ids.join('#');
            this._themeService.UpdateNotificationViewedStatus(NotifiIds).then(m => {
                if (m.IsSuccess) {
                    this.NotificationList = m.ResultSet;
                    this.UnreadNotificationCount = this.NotificationList.filter(x => x.IsRead == false).length;
                }
            });
        }
    }
    SettingSection() {
        this.SettingToggle = !this.SettingToggle;
    }
    SeetingMenuValSet() {
        //this.IsSetting = true;
        this.SettingToggle = !this.SettingToggle;
        this._AsidebarService.SetMenuId(2);
    }
    AddUser(id: string) {
        if (id != "0")
            this.loader.ShowLoader();
        //this.Id = id;
        //this.IsList = false;
    }    
    OnKeyPress(event): boolean {
        var inputValue = event.which;
        //allow letters and whitespaces only.
        if (!(inputValue >= 65 && inputValue <= 120) && (inputValue != 32 && inputValue != 0 && inputValue != 122 && inputValue != 121)) {
            event.preventDefault();
            return false;
        }
        return true;
    }
    GetNotifications() {
        this.loader.ShowLoader();
        this._themeService.FormLoad().then(m => {
            if (m.IsSuccess) {
                this.NotificationList = m.ResultSet;
                this.UnreadNotificationCount = this.NotificationList.filter(x => x.IsRead == false).length;
            }
            this.loader.HideLoader();
        });
    }
}