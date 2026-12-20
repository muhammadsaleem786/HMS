import { Component, ViewEncapsulation } from '@angular/core';

/** Frame of the pages to get a new password. Its styles also cover the pages inside it. */
@Component({
    selector: 'app-account',
    templateUrl: './account.component.html',
    styleUrls: ['./account.component.scss'],
    encapsulation: ViewEncapsulation.None
})
export class AccountComponent {
    public readonly Year = new Date().getFullYear();
}
