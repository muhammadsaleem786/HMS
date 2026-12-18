import { Component, OnInit } from '@angular/core';
import { FormGroup, FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthenticationService } from '../../../CommonService/AuthenticationService';
import { AccountService } from '../account.service';
import { ValidationVariables } from '../../../AngularConfig/global';
import { User } from '../../model/User.model';
import { LoaderService } from '../../../CommonService/LoaderService';
import { CommonService } from '../../../CommonService/CommonService';
import { CommonToastrService } from '../../../CommonService/CommonToastrService';
import { EncryptionService } from '../../../CommonService/encryption.service';
@Component({
    selector: 'app-login',
    templateUrl: './login.component.html',
    styleUrls: ['./login.component.scss'],
    providers: [AuthenticationService]
})

export class LoginComponent implements OnInit {
    public model = new User();
    public Form1: FormGroup;
    public submitted: boolean = false;
    public IsLoading: boolean = false;
    public IsPasswordVisible: boolean = false;
    public RememberMe: boolean = false;
    public Rights: number[] = [];
    public readonly contacts = [
        { icon: 'phone', label: 'Call us', value: '+92 313 7575009', href: 'tel:+923137575009' },
        { icon: 'message-circle', label: 'WhatsApp', value: '+92 313 7575009', href: 'https://wa.me/923137575009' },
        { icon: 'mail', label: 'Email', value: 'info@easyhms.com', href: 'mailto:info@easyhms.com' }
    ];
    constructor(public _fb: FormBuilder, public _router: Router,
        public _authService: AuthenticationService, public accountService: AccountService,
        public loader: LoaderService, private encrypt: EncryptionService
        , public _commonService: CommonService,
        public toastr: CommonToastrService) {
        this.accountService.IsPayrollRegion();
    }
    ngOnInit() {
        this.Form1 = this._fb.group({
            Pwd: ['', [Validators.required, <any>Validators.minLength(6),]],
            Email: ['', [<any>Validators.required, Validators.pattern(ValidationVariables.EmailPattern)]],
        });
        this.model.Email = localStorage.getItem('email');
        this.RememberMe = !!this.model.Email;
    }
    async login(isValid: boolean): Promise<void> {
        this.submitted = true;
        if (!isValid || this.IsLoading) return;

        this.submitted = false;
        this.IsLoading = true;
        this.loader.ShowLoader();

        try {
            const response = await this.accountService.Login(this.model);
            const result = JSON.parse(response._body);

            if (!result.IsSuccess) {
                this.toastr.Error('Error', result.ErrorMessage);
                this.loader.HideLoader();
                return;
            }

            if (this.RememberMe) {
                localStorage.setItem('email', this.model.Email);
            } else {
                localStorage.removeItem('email');
            }

            const user = result.ResultSet.User;
            const expiryDate = user.ExpiryDate;
            const today = this._commonService.GetFormatDate(new Date());

            this.Rights = JSON.parse(
                this.encrypt.decryptionAES(localStorage.getItem('Rights'))
            );

            // Admin / Special user
            if (user.Email === "saleem4292@gmail.com") {
                this._router.navigate(['/home/dashboard']);
                return;
            }

            // Account Expiry Check
            if (expiryDate && today > this._commonService.GetFormatDate(expiryDate)) {
                this.handleExpiry();
                this.loader.HideLoader();
                return;
            }

            // Rights-based navigation
            this.navigateByRights();
        } catch (error) {
            console.error(error);
            this.toastr.Error('Error', 'Something went wrong');
            this.loader.HideLoader();
        } finally {
            this.IsLoading = false;
        }
    }
    private navigateByRights(): void {
        const routes: { right: number, path: string }[] = [
            { right: 78, path: '/home/dashboard' },
            { right: 22, path: '/home/Appoint' },
            { right: 11, path: '/home/Patient' },
            { right: 12, path: '/home/Billing' },
            { right: 21, path: '/home/Prescription' },
            { right: 63, path: '/home/Sale' },
            { right: 61, path: '/home/Item' },
            { right: 20, path: '/home/Income' },
            { right: 14, path: '/home/Expense' },
            { right: 62, path: '/home/Invoice' },
            { right: 76, path: '/home/session' }
        ];

        const firstAllowedRoute = routes.find(r => this.Rights.includes(r.right));

        if (firstAllowedRoute) {
            this._router.navigate([firstAllowedRoute.path]);
        } else {
            this._router.navigate(['/home/dashboard']);
        }
   
    }
    private handleExpiry(): void {
        this.toastr.Error("Expire", "Your account is expired. Please contact administrator.");

        const keysToRemove = [
            'IsLogin', 'currentUser', 'UserID', 'Token',
            'PayrollRegion', 'Currency', 'ValidTo',
            'Modules', 'Rights', 'ControlLevelRights'
        ];

        keysToRemove.forEach(k => localStorage.removeItem(k));
    }
}
