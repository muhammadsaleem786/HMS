import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AccountService } from '../account.service';
import { ValidationVariables } from '../../../AngularConfig/global';
import { LoaderService } from '../../../CommonService/LoaderService';
import { CommonToastrService } from '../../../CommonService/CommonToastrService';

/** Asks for the email address of the user and sends the link to choose a new password. */
@Component({
    selector: 'app-forgotpassword',
    templateUrl: './forgotpassword.component.html',
    providers: [AccountService]
})
export class ForgotpasswordComponent implements OnInit {
    model: any = {};
    public Form: FormGroup;
    public submitted: boolean;
    /** The address the link was sent to; empty while it is asked for. */
    public SentTo: string = '';
    constructor(private _fb: FormBuilder, private accountService: AccountService
        , public loader: LoaderService, private toastr: CommonToastrService
    ) { }

    ngOnInit() {
        this.Form = this._fb.group({
            Email: ['', [<any>Validators.required, Validators.pattern(ValidationVariables.EmailPattern)]],
        });
    }

    forgotpass(isValid: boolean): void {
        this.submitted = true;
        if (isValid) {
            this.submitted = false;
            this.loader.ShowLoader();

            this.accountService.forgotpasswd(this.model.Email).then(
                data => {
                    if (data.IsSuccess) {
                        this.SentTo = this.model.Email;
                    } else {
                        this.toastr.Error('Error', data.ErrorMessage);
                    }
                    this.loader.HideLoader();
                },
                error => {
                    this.loader.HideLoader();
                    this.toastr.Error('Error', error);
                });
        }
    }

    TryAnother(): void {
        this.SentTo = '';
        this.model.Email = '';
        this.Form.reset();
    }
}
