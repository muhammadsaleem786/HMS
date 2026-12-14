import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { HeaderUserComponent } from './header-user/header-user.component';
import { AsidebarComponent } from './asidebar/asidebar.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { DashboardMenuService } from '../../CommonService/DashboardMenuService';
@NgModule({
    declarations: [
        HeaderUserComponent,
        AsidebarComponent,
    ],
    exports: [
        HeaderUserComponent, AsidebarComponent
    ],
    imports: [
        CommonModule,
        RouterModule, FormsModule, ReactiveFormsModule
    ],
     providers: [
        DashboardMenuService
    ]
})
export class LayoutModule {}