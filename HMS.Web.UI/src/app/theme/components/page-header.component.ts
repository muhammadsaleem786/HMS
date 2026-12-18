import { Component, Input } from '@angular/core';
import { AsidebarService } from '../../CommonService/AsidebarService';
import { CommonService } from '../../CommonService/CommonService';
import { CommonToastrService } from '../../CommonService/CommonToastrService';
import { EncryptionService } from '../../CommonService/encryption.service';
import { DashboardService } from '../Module/Dashboard/DashboardService';

/** Sticky page header: menu button, title, the page's own buttons, notifications and the user. */
@Component({
    selector: 'page-header',
    templateUrl: './page-header.component.html',
    styleUrls: ['./page-header.component.scss'],
    providers: [DashboardService]
})
export class PageHeaderComponent {
    @Input() heading: string;
    @Input() subtitle: string;
    public user: any;
    public initials: string;

    constructor(public _AsidebarService: AsidebarService, private dashboardService: DashboardService,
        private toastr: CommonToastrService, commonService: CommonService, encrypt: EncryptionService) {
        this.user = JSON.parse(encrypt.decryptionAES(localStorage.getItem('currentUser')));
        this.initials = commonService.GetInitials(this.user.Name);
    }

    ShowNotifications(): void {
        this.dashboardService.GetNotifications().then(m => {
            const unread = (m.ResultSet || []).filter(n => !n.IsRead);
            this.toastr.Info('Notifications', unread.length ? unread.map(n => n.Subject).join(', ') : 'You have no new notifications.');
        });
    }
}
