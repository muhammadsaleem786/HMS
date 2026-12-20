import { NgModule } from '@angular/core';
import { FooterComponent } from './footer/footer.component';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AsidebarComponent } from './asidebar/asidebar.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { DashboardMenuService } from '../../CommonService/DashboardMenuService';
@NgModule({
    declarations: [
        FooterComponent,
        AsidebarComponent,
    ],
    exports: [
        FooterComponent,
        AsidebarComponent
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