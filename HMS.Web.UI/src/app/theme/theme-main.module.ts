//theme-main.module.ts
import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { DashboardForm } from './Module/Dashboard/DashboardForm';
import { SelectMenuComponent } from './Module/Dashboard/components/select-menu.component';
import { IncomeChartComponent } from './Module/Dashboard/components/income-chart.component';
import { PatientChartComponent } from './Module/Dashboard/components/patient-chart.component';

import { ToneBoxComponent } from './components/tone-box.component';
import { FoldBoxComponent } from './components/fold-box.component';
import { DialogHeadComponent } from './components/dialog-head.component';
import { TimeInputComponent } from './components/time-input.component';
import { BedPickerComponent } from './Module/setup/Admission/bed-picker.component';
import { DateInputComponent } from './components/date-input.component';
import { RxWhatsAppComponent } from './components/rx-whatsapp.component';
import { WhatsAppDialogComponent } from './components/whatsapp-dialog.component';
import { AppointmentDialogComponent } from './Module/setup/Appointment/appointment-dialog.component';
import { PatientFieldsComponent } from './Module/setup/Patient/patient-fields.component';
import { PatientPhotoComponent } from './Module/setup/Patient/patient-photo.component';
import { PatientPersonalComponent } from './Module/setup/Patient/patient-personal.component';
import { PatientHealthComponent } from './Module/setup/Patient/patient-health.component';
import { PatientHistoryComponent } from './Module/setup/Patient/patient-history.component';
import { ScheduleBoardComponent } from './Module/setup/Appointment/schedule/schedule-board.component';
import { ScheduleCalendarComponent } from './Module/setup/Appointment/schedule/schedule-calendar.component';
import { LabDashboardComponent } from './Module/setup/Lab/LabDashboardComponent';
import { NewLabTestComponent } from './Module/setup/Lab/new-lab-test.component';
import { LabResultsComponent } from './Module/setup/Lab/lab-results.component';
import { LabPrintsComponent } from './Module/setup/Lab/lab-prints.component';
import { TestPickerComponent } from './Module/setup/Lab/test-picker.component';
import { NewPatientDialogComponent } from './Module/setup/Patient/new-patient-dialog.component';
import { AuthGuard } from '../CommonService/AuthGuard';
import { CommonUtilsModule } from './../common/common-utils.module';
import { ChangepasswordComponent } from './Module/changepassword/changepassword.component';
import { SetupDashboardComponent } from './Module/setup/SetupDashboard/SetupDashboardComponent';
import { PatientComponentForm } from '../theme/Module/setup/Patient/PatientComponentForm';
import { PatientComponentList } from '../theme/Module/setup/Patient/PatientComponentList';
import { PrescriptionComponentForm } from '../theme/Module/setup/Prescription/PrescriptionComponentForm';
import { PrescriptionComponentList } from '../theme/Module/setup/Prescription/PrescriptionComponentList';
import { BillingComponentForm } from '../theme/Module/setup/Billing/BillingComponentForm';
import { BillingComponentList } from '../theme/Module/setup/Billing/BillingComponentList';

import { SummeryComponentList } from '../theme/Module/setup/Patient/SummeryComponentList';
import { VitalComponentList } from '../theme/Module/setup/Patient/VitalComponentList';
import { BillSummeryComponentForm } from '../theme/Module/setup/Patient/BillSummeryComponentForm';
import { AppointSummeryComponentList } from '../theme/Module/setup/Patient/AppointSummeryComponentList';
import { DocumentSummeryComponentList } from '../theme/Module/setup/Patient/DocumentSummeryComponentList';
//appointment module
import { AppointmentComponentList } from '../theme/Module/setup/Appointment/AppointmentComponentList';
//end
//admission module
import { AdmitComponentList } from '../theme/Module/setup/Admission/AdmitComponentList';
import { AdmitComponentForm } from '../theme/Module/setup/Admission/AdmitComponentForm';
import { AdmitSummeryComponentList } from '../theme/Module/setup/Admission/AdmitSummeryComponentList';
import { AdmissionVitalsComponent } from '../theme/Module/setup/Admission/admission-vitals.component';
import { AllotDialogComponent } from '../theme/Module/setup/Admission/allot-dialog.component';
import { GivenItemsComponent } from '../theme/Module/setup/Admission/given-items.component';
import { IntakeOutputComponent } from '../theme/Module/setup/Admission/intake-output.component';
import { NurseNoteDialogComponent } from '../theme/Module/setup/Admission/nurse-note-dialog.component';
import { UploadBoxComponent } from '../theme/Module/setup/Admission/upload-box.component';
import { AdmitDocumentSummeryComponentList } from '../theme/Module/setup/Admission/AdmitDocumentSummeryComponentList';
import { AdmitVitalComponentList } from '../theme/Module/setup/Admission/AdmitVitalComponentList';
import { AdmitLabsComponentList } from '../theme/Module/setup/Admission/AdmitLabsComponentList';
import { AdmitMedicationList } from '../theme/Module/setup/Admission/AdmitMedicationList';
import { AdmitImagingList } from '../theme/Module/setup/Admission/AdmitImagingList';
import { AdmitNoteComponentList } from '../theme/Module/setup/Admission/AdmitNoteComponentList';
import { AdmitProcedureComponentList } from '../theme/Module/setup/Admission/AdmitProcedureComponentList';
import { AdmitChargeComponentList } from '../theme/Module/setup/Admission/AdmitChargeComponentList';
import { AdmitDetailComponentList } from '../theme/Module/setup/Admission/AdmitDetailComponentList';
import { DischargeReportComponent } from '../theme/Module/setup/Admission/DischargeReportComponent';
import { AdmitPatientComponentList } from '../theme/Module/setup/Admission/AdmitPatientComponentList'
//end
import { SaleComponentList } from '../theme/Module/setup/Items/POS/SaleComponentList';
import { SaleHoldComponentList } from '../theme/Module/setup/Items/POS/SaleHoldComponentList';
import { SaleComponentForm } from '../theme/Module/setup/Items/POS/SaleComponentForm';

const routes: Routes = [
    { path: 'changepassword', component: ChangepasswordComponent, canActivate: [AuthGuard] },
    { path: 'setup', component: SetupDashboardComponent, canActivate: [AuthGuard] },
    { path: 'dashboard', component: DashboardForm, canActivate: [AuthGuard] },
    { path: 'dashboard', component: DashboardForm, canActivate: [AuthGuard] },
    { path: 'Patient', component: PatientComponentList, canActivate: [AuthGuard] },
    { path: 'Patient/savePatient:id', component: PatientComponentForm, canActivate: [AuthGuard] },
    { path: 'Patient/savePatient', component: PatientComponentForm, canActivate: [AuthGuard] },
    { path: 'Summary', redirectTo: 'Patient' },
     { path: 'Prescription', component: PrescriptionComponentList, canActivate: [AuthGuard] },
    { path: 'Prescription/savePrescription:id', component: PrescriptionComponentForm, canActivate: [AuthGuard] },
    { path: 'Prescription/savePrescription', component: PrescriptionComponentForm, canActivate: [AuthGuard] },
    { path: 'Billing', component: BillingComponentList, canActivate: [AuthGuard] },
    { path: 'Billing/savebill:id', component: BillingComponentForm, canActivate: [AuthGuard] },
    { path: 'Billing/savebill', component: BillingComponentForm, canActivate: [AuthGuard] },
    
    { path: 'Appoint', component: AppointmentComponentList, canActivate: [AuthGuard] },
    // addresses of the former tab pages
    { path: 'Appoint/VitalPres', redirectTo: 'Appoint' },
    { path: 'Appoint/BillPres', redirectTo: 'Appoint' },
    { path: 'Appoint/AppointPres', redirectTo: 'Appoint' },
    { path: 'Appoint/DocPres', redirectTo: 'Appoint' },
    //admission module
    { path: 'Admit', component: AdmitComponentList, canActivate: [AuthGuard] },
    { path: 'Admit/saveAdmit:id', component: AdmitComponentForm, canActivate: [AuthGuard] },
    { path: 'Admit/saveAdmit', component: AdmitComponentForm, canActivate: [AuthGuard] },

    {
        path: 'AdmitSummary', component: AdmitSummeryComponentList, canActivate: [AuthGuard],
        children: [
            { path: 'AdmitDocSummery', component: AdmitDocumentSummeryComponentList, canActivate: [AuthGuard] },
            { path: 'DischargeReport', component: DischargeReportComponent, canActivate: [AuthGuard] },
            { path: 'AdmitNote', component: AdmitNoteComponentList, canActivate: [AuthGuard] },
            { path: 'AdmitLabs', component: AdmitLabsComponentList, canActivate: [AuthGuard] },
            { path: 'AdmitMedication', component: AdmitMedicationList, canActivate: [AuthGuard] },
            { path: 'AdmitImaging', component: AdmitImagingList, canActivate: [AuthGuard] },
            { path: 'AdmitCharge', component: AdmitChargeComponentList, canActivate: [AuthGuard] },
            { path: 'AdmitDetail', component: AdmitDetailComponentList, canActivate: [AuthGuard] },
            { path: 'PatientInfo', component: AdmitPatientComponentList, canActivate: [AuthGuard] },
        ]
    },
    ///end
    //lab module
    { path: 'lab', component: LabDashboardComponent, canActivate: [AuthGuard] },
    { path: 'Sale/savesale:id', component: SaleComponentForm },
    { path: 'Sale/savesale', component: SaleComponentForm },
    { path: 'Sale', component: SaleComponentList },
    { path: 'Salehold', component: SaleHoldComponentList },
];
@NgModule({
    declarations: [
        SummeryComponentList, AppointSummeryComponentList,
        BillSummeryComponentForm,
        VitalComponentList,
        DocumentSummeryComponentList,
        ChangepasswordComponent,
        SetupDashboardComponent,       
        DateInputComponent, TimeInputComponent, ToneBoxComponent, FoldBoxComponent, DialogHeadComponent, AppointmentDialogComponent, WhatsAppDialogComponent, RxWhatsAppComponent, PatientFieldsComponent, PatientPhotoComponent, PatientPersonalComponent, PatientHealthComponent, PatientHistoryComponent,
        DashboardForm, SelectMenuComponent, IncomeChartComponent, PatientChartComponent,
        PatientComponentList, PatientComponentForm, 
        PrescriptionComponentList, PrescriptionComponentForm, BillingComponentForm, BillingComponentList,
        //appointment module
        AppointmentComponentList, ScheduleBoardComponent, ScheduleCalendarComponent,
        //end
        LabDashboardComponent, NewLabTestComponent, LabResultsComponent, LabPrintsComponent, TestPickerComponent, NewPatientDialogComponent,
        //admission module
        AdmitSummeryComponentList, AdmitDetailComponentList, DischargeReportComponent, AdmitPatientComponentList,
        AdmitComponentList, AdmitComponentForm, BedPickerComponent, AllotDialogComponent, AdmissionVitalsComponent, GivenItemsComponent,
        IntakeOutputComponent, NurseNoteDialogComponent, UploadBoxComponent,
        AdmitDocumentSummeryComponentList, AdmitVitalComponentList, AdmitLabsComponentList, AdmitMedicationList,
        AdmitImagingList, AdmitNoteComponentList, AdmitProcedureComponentList, AdmitChargeComponentList,
        //end
         SaleHoldComponentList, SaleComponentList, SaleComponentForm
    ],
    imports: [
        CommonUtilsModule,
        RouterModule.forChild(routes)
    ],
    entryComponents: [WhatsAppDialogComponent],
    providers: [AuthGuard]
})
export class ThemeMainModule { }
