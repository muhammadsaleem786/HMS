import { Component, ElementRef, HostListener } from '@angular/core';
import { Router } from '@angular/router';
import { AsidebarService } from '../../../CommonService/AsidebarService';
import { DashboardMenuService } from '../../../CommonService/DashboardMenuService';
import { User } from '../../../Module/model/User.model';
import { AuthenticationService } from '../../../CommonService/AuthenticationService';
import { CommonService } from '../../../CommonService/CommonService';
import { GlobalVariable } from '../../../AngularConfig/global';
import { EncryptionService } from '../../../CommonService/encryption.service';

interface MenuItem {
    label: string;
    icon: string;
    link: string;
    right?: number;
    module?: number;
    /** Another page that belongs to the item. */
    detail?: string;
    adminOnly?: boolean;
    queryParams?: any;
}

const MENU: MenuItem[] = [
    { label: 'Dashboard', icon: 'layout-dashboard', link: '/home/dashboard', right: 78 },
    { label: 'Schedule', icon: 'calendar-days', link: '/home/Appoint', right: 22 },
    { label: 'Patients', icon: 'users', link: '/home/Patient', right: 11 },
    { label: 'Admit Patients', icon: 'bed-double', link: '/home/Admit', detail: '/home/AdmitSummary', right: 80 },
    { label: 'Prescription', icon: 'file-text', link: '/home/Prescription', right: 21 },
    { label: 'Billing', icon: 'receipt-text', link: '/home/Billing', right: 12 },
    { label: 'Lab', icon: 'flask-conical', link: '/home/lab', right: 113 }
];

const MORE_MENU: MenuItem[] = [
    { label: 'POS', icon: 'shopping-cart', link: '/home/Sale/savesale', right: 63, queryParams: { id: 0 } },
    { label: 'Sales', icon: 'receipt-text', link: '/home/saleinv', right: 123, queryParams: { id: 0 } },
    { label: 'Quotes', icon: 'file-text', link: '/home/quoteinv', right: 126, queryParams: { id: 0 } },
    { label: 'Items', icon: 'package', link: '/home/Item', right: 61 },
    { label: 'Income', icon: 'trending-up', link: '/home/Income', right: 20 },
    { label: 'Expenses', icon: 'trending-down', link: '/home/Expense', right: 14 },
    { label: 'Purchases', icon: 'shopping-bag', link: '/home/Invoice', right: 62 },
    { label: 'Session', icon: 'clock', link: '/home/session', right: 76 },
    { label: 'Reports', icon: 'chart-column', link: '/home/report', module: 5 },
    { label: 'Setting', icon: 'settings', link: '/home/setup', right: 118 },
    { label: 'Payment', icon: 'wallet', link: '/home/Admin', adminOnly: true },
    { label: 'Subscriber', icon: 'users', link: '/home/Admin/Subscriber', adminOnly: true },
    { label: 'View Profile', icon: 'user', link: '/home/Profile/saveuser' },
    { label: 'Change Password', icon: 'lock', link: '/home/changepassword' }
];

const MORE_ITEM_HEIGHT = 36;
const MORE_PADDING = 14;

@Component({
    selector: 'app-asidebar',
    templateUrl: './asidebar.component.html',
    styleUrls: ['./asidebar.component.scss'],
    providers: [AuthenticationService],
})
export class AsidebarComponent {
    public readonly iconUrl = 'assets/app/media/img/icons.svg#';
    public Usermodel = new User();
    public menuItems: MenuItem[] = [];
    public moreItems: MenuItem[] = [];
    public isMoreOpen: boolean = false;
    public moreTop: number = 8;
    public initials: string;
    public roleName: string;

    constructor(public _router: Router, public _authenticationService: AuthenticationService,
        public _AsidebarService: AsidebarService, public DashboardMenu: DashboardMenuService,
        commonService: CommonService, private encrypt: EncryptionService, private host: ElementRef) {
        const modules: number[] = this.read('Modules') || [];
        const rights: number[] = this.read('Rights') || [];
        const company: any = this.read('company') || {};
        const user: any = this.read('currentUser');

        if (company.CompanyID > 0) {
            this.DashboardMenu.ShowMenues();
        } else {
            this.DashboardMenu.HideMenues();
        }
        if (user) {
            this.Usermodel = user;
            if (user.UserImage) {
                this.Usermodel.UserImage = GlobalVariable.BASE_Temp_File_URL + company.CompanyID + '/' + user.UserImage;
            }
        }
        this.initials = commonService.GetInitials(this.Usermodel.Name);
        this.roleName = this.encrypt.decryptionAES(localStorage.getItem('RoleName'));

        const isAllowed = (item: MenuItem) =>
            (!item.right || rights.indexOf(item.right) > -1) &&
            (!item.module || modules.indexOf(item.module) > -1) &&
            (!item.adminOnly || this.Usermodel.Email === 'saleem4292@gmail.com');
        this.menuItems = MENU.filter(isAllowed);
        this.moreItems = MORE_MENU.filter(isAllowed).map(item =>
            item.label === 'View Profile' ? Object.assign({}, item, { queryParams: { id: this.Usermodel.ID } }) : item);
    }

    private read(key: string): any {
        const value = this.encrypt.decryptionAES(localStorage.getItem(key));
        return value ? JSON.parse(value) : null;
    }

    IsActive(item: MenuItem): boolean {
        const url = this._router.url.split('?')[0] + '/';
        return [item.link, item.detail].some(link => !!link && url.indexOf(link + '/') === 0);
    }

    IsMoreActive(): boolean {
        return this.moreItems.some(item => this.IsActive(item));
    }

    ToggleMore(event: MouseEvent): void {
        this.isMoreOpen = !this.isMoreOpen;
        const top = (event.currentTarget as HTMLElement).getBoundingClientRect().top;
        const height = this.moreItems.length * MORE_ITEM_HEIGHT + MORE_PADDING;
        this.moreTop = Math.max(8, Math.min(top, window.innerHeight - height - 8));
    }

    @HostListener('document:click', ['$event'])
    onDocumentClick(event: MouseEvent): void {
        const more = this.host.nativeElement.querySelector('[aria-haspopup]');
        if (this.isMoreOpen && !(more && more.contains(event.target))) {
            this.isMoreOpen = false;
        }
    }

    Logout(): void {
        this._authenticationService.Logout();
        this._router.navigate(['/login']);
    }
}
