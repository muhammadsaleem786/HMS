import { Component, AfterViewInit, Input, Output, OnInit, OnChanges, EventEmitter, ViewChild, ElementRef, HostListener, Renderer2 } from '@angular/core';
import { FormGroup, FormControl, FormBuilder, Validators, AbstractControl } from '@angular/forms';
import { ApplicationUserModel, AssignDoctor } from './ApplicationUserModel';
import { LoaderService } from '../../../../../CommonService/LoaderService';
import { ApplicationUserService } from './ApplicationUserService';
import { ValidationVariables } from '../../../../../AngularConfig/global';
import { CommonService } from '../../../../../CommonService/CommonService';
import { CommonToastrService } from '../../../../../CommonService/CommonToastrService';
import { IMyDpOptions, IMyDateModel, MyDatePicker } from 'mydatepicker';
import { ActivatedRoute, Router } from '@angular/router';
import { AttendanceService } from '../../Employee/Attendance/AttendanceService';
import { debounce, filter } from 'rxjs/operators';
import { GlobalVariable } from '../../../../../AngularConfig/global';
import { EncryptionService } from '../../../../../CommonService/encryption.service';
import { IMultiSelectOption, IMultiSelectSettings, IMultiSelectTexts } from 'angular-2-dropdown-multiselect';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

declare var $: any;
@Component({
    selector: 'setup-ApplicationUserComponentForm',
    templateUrl: './ApplicationUserComponentForm.html',
    moduleId: module.id,
    providers: [ApplicationUserService, FormBuilder, AttendanceService],
})
export class ApplicationUserComponentForm implements OnInit {
    public RoleList = [];
    public WorkingdayList = [];
    public GenderList = [];
    public EmpfilteredList = [];
    public SpecialtyList = []; public DisplayMember: string; public IsEmpFound: boolean = false;
    public keyword: string;
    public Form1: FormGroup; // our model driven form
    public Form2: FormGroup; // our model driven form
    public submitted: boolean; // keep track on whether form is submitted
    @Output() pageClose: EventEmitter<number> = new EventEmitter<number>();
    @Input() ScreenName: string;
    @Input() id: number;
    public IsReadOnly = false;
    public IsDoctor = false;
    public IsAdmin: boolean = false;
    public hide = true;
    public sub: any;
    public IsEdit: boolean = false;
    htmlContent = '';
    public model = new ApplicationUserModel();
    public DocModel = new AssignDoctor();
    @ViewChild('closeModal') closeModal: ElementRef;
    public WasInside: boolean = false;
    public Keywords: any[] = []; public ControlRights: any;
    public TemplateList: any[] = [];
    public DrugModeList: any[] = [];
    public UserList: any[] = [];
    public UserProfileImage: string = '';
    public BrandImage: string = ''; public CompanyObj: any;
    public IsNewImage: boolean = true;
    public IsNewBrandImage: boolean = true;
    public DoctordynamicArray = [];
    @HostListener('click', ['$event'],)
    Clickoutdocument(event) {
        if (!this.WasInside)
            this.Close();
        this.WasInside = false;
    }
    IsModalClick() {
        this.WasInside = true;
    }
    public ColumnSettings: IMultiSelectSettings = {
        pullRight: false,
        enableSearch: true,
        checkedStyle: 'checkboxes',
        buttonClasses: 'btn btn-default',
        selectionLimit: 0,
        closeOnSelect: false,
        showCheckAll: true,
        showUncheckAll: true,
        dynamicTitleMaxItems: 1,
        maxHeight: '1000px',
    };
    public ColumnTexts: IMultiSelectTexts = {
        checkAll: 'Select all',
        uncheckAll: 'UnSelect all',
        checked: 'checked',
        checkedPlural: 'checked',
        searchPlaceholder: 'Search...',
        defaultTitle: 'All',
    };
    @ViewChild('editorHeaderDescription') editorHeaderDescription!: ElementRef;
    @ViewChild('editorHeaderDescriptionUrdu') editorHeaderDescriptionUrdu!: ElementRef;
    constructor(public _CommonService: CommonService, public _fb: FormBuilder, public route: ActivatedRoute, public _router: Router
        , public loader: LoaderService, public _ApplicationUserService: ApplicationUserService
        , public _AttendanceService: AttendanceService, public toastr: CommonToastrService, public commonservice: CommonService, private encrypt: EncryptionService, private renderer: Renderer2, private sanitizer: DomSanitizer) {
        this.CompanyObj = JSON.parse(this.encrypt.decryptionAES(localStorage.getItem('company')));
        this.ControlRights = this._CommonService.ScreenRights("3");
    }
    ngOnInit() {
        this.TemplateList = [
            { "ID": 1, "Name": "Standard" },
            { "ID": 2, "Name": "Urdu" }
        ];
        this.DrugModeList = [
            { "ID": 'B', "Name": " Brand Mode" },
            { "ID": 'G', "Name": "Generic Mode" }
        ];

        this.loadRole();
        this.Form1 = this._fb.group({
            Name: [''],
            UserID: [''],
            CompanyID: [''],
            RoleID: ['', [Validators.required]],
            Email: ['', [<any>Validators.required, Validators.pattern(ValidationVariables.EmailPattern)]],
            PhoneNo: ['', [Validators.required]],
            AdminID: [''],
            IsDefault: [''],
            SlotTime: [''],
            AppStartTime: [''],
            IsOverLap: [''],
            AppEndTime: [''],
            DocWorkingDay: [''],
            EmployeeID: ['', [Validators.required]],
            Designation: [''],
            Qualification: [''],
            DesignationUrdu: [''],
            QualificationUrdu: [''],
            HeaderDescription: [''],
            HeaderDescriptionUrdu: [''],
            NameUrdu: [''],
            TemplateId: [''],
            Type: [''],
            SpecialtyId: [''],
            searchText: [''],
            SpecialtyDropdownId: [''],
            GenderDropdown: [''],
            IsActivated: [''],
            UserImage: [''],
            RepotFooter: [''],
            Instruction: [''],
            BrandImage: [''],
            BrandDescription: [''],
            DrugMode: [''],
            ShowOnCalendar: [''],
            IsShowHeader:[''],
            Pwd: ['', [Validators.required, <any>Validators.minLength(6)]],
        });
        this.Form2 = this._fb.group({
            UserId: [''],
            DoctorId: [''],          
        });
        $(".toggle-password").click(function () {
            $(this).toggleClass("fa-eye fa-eye-slash");
            var input = $($(this).attr("toggle"));
            if (input.attr("type") == "password") {
                input.attr("type", "text");
            } else {
                input.attr("type", "password");
            }
        });
        this.sub = this.route.queryParams
            .pipe(filter(params => params.id))
            .subscribe(params => {
                this.id = params.id;
                if (this.id > 0) {
                    this.loader.ShowLoader();
                    this.IsEdit = true;
                    this.loader.ShowLoader();
                    // The API never sends the password: an empty box keeps the saved one
                    this.Form1.controls.Pwd.setValidators(Validators.minLength(6));
                    this.Form1.controls.Pwd.updateValueAndValidity();
                    this._ApplicationUserService.GetById(this.id).then(m => {
                        this.model = m.ResultSet.UserObj;
                        this.DisplayMember = "";
                        this.IsEmpFound = true;
                        
                        this.model.safeHeaderDescription = this.sanitizer.bypassSecurityTrustHtml(this.model.HeaderDescription);
                        this.model.safeHeaderDescriptionUrdu = this.sanitizer.bypassSecurityTrustHtml(this.model.HeaderDescriptionUrdu);
                        this.UserList = m.ResultSet.userData;
                        this.DoctordynamicArray = m.ResultSet.doctorList;
                        if (m.ResultSet.UserObj.BrandImage != null && m.ResultSet.UserObj.BrandImage != undefined && m.ResultSet.UserObj.BrandImage != "") {
                            this.getImageUrlNameBrand(m.ResultSet.UserObj.BrandImage);
                            this.IsNewBrandImage = false;
                        } else {
                            this.IsNewBrandImage = true;
                        }
                        if (m.ResultSet.employeeObj) {
                            this.DisplayMember = `${m.ResultSet.employeeObj.FirstName} ${m.ResultSet.employeeObj.LastName}`;
                            if (m.ResultSet.employeeObj.EmployeePic != null && m.ResultSet.employeeObj.EmployeePic != undefined && m.ResultSet.employeeObj.EmployeePic != "") {
                                this.getImageUrlName(m.ResultSet.employeeObj.EmployeePic);
                                this.IsNewImage = false;
                            } else if (this.model.UserImage != null && this.model.UserImage != undefined && this.model.UserImage != "") {
                                this.getImageUrlName(this.model.UserImage);
                                this.IsNewImage = false;
                            } else {
                                this.IsNewImage = true;
                            }
                        } else {
                            this.DisplayMember = 'No Employee Data';
                            this.IsNewImage = true;
                        }
                        var GenderList = m.ResultSet.UserObj.IsGenderDropdown;
                        if (GenderList != null && GenderList != "") {
                            const numArray = GenderList.split(',').map(Number);
                            this.model.GenderDropdown = numArray;
                        }
                        if (this.model.SlotTime != null) {
                            this.model.SlotTime = parseInt(this.model.SlotTime.split(':')[1]);
                        }
                        this.RoleList = m.ResultSet.role;
                        var findrole = this.RoleList.filter(a => a.ID == this.model.adm_user_company[0].RoleID && a.RoleName == "Doctor");
                        if (findrole.length > 0) {
                            this.IsDoctor = true;
                            this.LoadEditor();
                            this.LoadEditorUrdu();
                        }
                        else
                            this.IsDoctor = false;

                        var result = m.ResultSet.UserObj.adm_user_company[0];
                        this.IsAdmin = result.UserID == result.AdminID ? true : false;


                        this.loader.HideLoader();
                    });

                } else {

                    this.IsEmpFound = true;
                    this.loader.HideLoader();
                }
            });
        //this.phoneValidate();
    }
    onUserChange(userId: any) {
        if (!userId) {
            return;
        }
        this.loader.ShowLoader();
        this._ApplicationUserService.GetDoctorAganistDoctor(userId).then(res => {
            if (res.ResultSet != null) {
                this.DoctordynamicArray = res.ResultSet.doctorList;
            }
            this.loader.HideLoader();

        }).catch(() => {
            this.loader.HideLoader();
        });

    }
    onRoleChange(event) {
        var findrole = this.RoleList.filter(a => a.ID == parseInt(event) && a.RoleName == "Doctor");
        if (findrole.length > 0) {
            this.IsDoctor = true;
            this.LoadEditor();
            this.LoadEditorUrdu();
        }
        else
            this.IsDoctor = false;
    }
    LoadEditor() {
        setTimeout(() => {
            const CKEDITOR = (window as any).CKEDITOR;
            if (this.editorHeaderDescription && this.editorHeaderDescription.nativeElement) {
                if (CKEDITOR.instances['editorHeaderDescription']) {
                    CKEDITOR.instances['editorHeaderDescription'].destroy(true);
                }
                const editor = CKEDITOR.replace('editorHeaderDescription', {
                    enterMode: (window as any).CKEDITOR.ENTER_BR,
                    shiftEnterMode: (window as any).CKEDITOR.ENTER_P,
                });
                editor.on('change', () => {
                    const html = editor.getData();
                    this.model.HeaderDescription = html;
                    this.model.safeHeaderDescription = this.sanitizer.bypassSecurityTrustHtml(html);
                });
            }
        }, 10);
    }
    LoadEditorUrdu() {
        setTimeout(() => {
            const CKEDITOR = (window as any).CKEDITOR;
            if (this.editorHeaderDescriptionUrdu && this.editorHeaderDescriptionUrdu.nativeElement) {
                if (CKEDITOR.instances['editorHeaderDescriptionUrdu']) {
                    CKEDITOR.instances['editorHeaderDescriptionUrdu'].destroy(true);
                }
                const editor = CKEDITOR.replace('editorHeaderDescriptionUrdu', {
                    enterMode: (window as any).CKEDITOR.ENTER_BR,
                    shiftEnterMode: (window as any).CKEDITOR.ENTER_P,
                });
                editor.on('change', () => {
                    const html = editor.getData();
                    this.model.HeaderDescriptionUrdu = html;
                    this.model.safeHeaderDescriptionUrdu = this.sanitizer.bypassSecurityTrustHtml(html);
                });
            }
        }, 10);
    }
    TemplateChange(id: any) {
        if (id == 1) {
            this.model.DesignationUrdu = "";
            this.model.QualificationUrdu = "";
            this.model.HeaderDescription = "";
            this.model.NameUrdu = "";
        } else
            this.LoadEditorUrdu();
    }
    loadRole() {
        this._ApplicationUserService.GetRoles().then(m => {
            if (m.IsSuccess) {
                this.RoleList = m.ResultSet.role;
                this.WorkingdayList = m.ResultSet.WorkingdayList;
                this.GenderList = m.ResultSet.GenderList;
                this.Form1.patchValue({
                    GenderDropdown: this.GenderList.map(x => x.id)
                });
                this.SpecialtyList = m.ResultSet.dropdown.filter(a => a.DropDownID == 24);
            }
        });
    }
    SelectItem(item: any) {
        if (item) {
            this.model.EmployeeID = item.ID;
            this.DisplayMember = item.FirstName + ' ' + item.LastName;
            this.model.Name = item.FirstName + ' ' + item.LastName;
            if (item.EmployeePic != null && item.EmployeePic != undefined && item.EmployeePic != "") {
                this.getImageUrlName(item.EmployeePic);
                this.IsNewImage = false;
            } else this.IsNewImage = true;
            this.EmpfilteredList = [];
            this.IsEmpFound = true;
        }
    }
    MatchesFound() {
        if (this.model.EmployeeID == undefined) {
            this.DisplayMember = ''; this.model.EmployeeID = undefined;
        }
    }
    FilterEmployees() {
        var self = this;
        this.model.EmployeeID = undefined;
        this.keyword = self.DisplayMember.toString();
        if (this.keyword.length >= 2) {
            self._AttendanceService.GetFilterEmployees(this.keyword).then((matches: any) => {
                self.EmpfilteredList = [];
                matches = matches.ResultSet;
                if (typeof matches !== 'undefined' && matches.length > 0) {
                    for (let i = 0; i < matches.length; i++) {
                        self.EmpfilteredList.push(matches[i]);
                        this.IsEmpFound = true;
                        if (self.EmpfilteredList.length > 20 - 1) {
                            break;
                        }
                    }
                } else { this.IsEmpFound = false; }
            });
        } else {
            self.EmpfilteredList = [];
        }
    }
    SaveOrUpdate(isValid: boolean): void {
        let roleid = this.model.adm_user_company[0].RoleID;
        var findrole = this.RoleList.filter(a => a.ID == roleid && a.RoleName == "Doctor");
        if (findrole.length > 0) {
            if (this.model.SlotTime == null || this.model.SlotTime == undefined)
                return this.toastr.Error('Error', 'please select slot time.')

        }
        this.submitted = true; // set form submit to true
        if (isValid) {
            var multiid = parseInt(localStorage.getItem('lingualId'));
            this.submitted = false;
            this.loader.ShowLoader();
            this.model.MultilingualId = multiid;
            if (this.model.SlotTime != null) {
                var time = '0' + ':' + this.model.SlotTime + ':0';
                this.model.SlotTime = time;
            }
            this._ApplicationUserService.SaveOrUpdate(this.model).then(m => {
                var result = JSON.parse(m._body);
                if (result.IsSuccess) {
                    var RoleName = this.encrypt.decryptionAES(localStorage.getItem('RoleName'));
                    if (RoleName != "Administrator") {
                        localStorage.removeItem('currentUser');
                        var user = JSON.stringify(result.ResultSet.Model);
                        localStorage.setItem('currentUser', this.encrypt.encryptionAES(user));
                    }
                    this.toastr.Success('Success', result.Message);
                    this._router.navigate(['home/aplicationUser']);
                }
                else
                    this.toastr.Error('Error', result.ErrorMessage);

                this.loader.HideLoader();
            });
        }
    }
    Delete() {
        var result = confirm("Are you sure you want to delete selected record.");
        if (result == true) {
            this.loader.ShowLoader();
            this._ApplicationUserService.Delete(this.model.ID.toString()).then(m => {

                if (m.ErrorMessage != null) {
                    this.toastr.Error('Error', m.ErrorMessage);
                } else {
                    this._router.navigate(['home/aplicationUser']);
                }
                this.loader.HideLoader();
            });
        }
    }
    Close() {
        if (!this.WasInside)
            this.pageClose.emit(0);
        else
            this.pageClose.emit(1);
    }
    phoneValidate() {
        const phoneControl: AbstractControl = this.Form1.controls['PhoneNo'];
        phoneControl.valueChanges.subscribe(data => {

            let preInputValue: string = this.Form1.value.phone;
            let lastChar = preInputValue.length - 1;
            var newVal = data.replace(/\D/g, '');

            let start = this.renderer.selectRootElement('#tel').selectionStart;
            let end = this.renderer.selectRootElement('#tel').selectionEnd;
            if (data.length < preInputValue.length) {
                //if (preInputValue.length < start) {
                //    if (lastChar == '') {
                //        newVal = newVal.substr(0, newVal.length - 1);
                //    }
                //}
                if (newVal.length == 0) {
                    newVal = '';
                }
                else if (newVal.length <= 3) {
                    newVal = newVal.replace(/^(\d{0,3})/, '($1');
                } else if (newVal.length <= 6) {
                    newVal = newVal.replace(/^(\d{0,3})(\d{0,3})/, '($1) $2');
                } else {
                    newVal = newVal.replace(/^(\d{0,3})(\d{0,3})(.*)/, '($1) $2-$3');
                }

                this.Form1['PhoneNo'].setValue(newVal, { emitEvent: false });
                this.renderer.selectRootElement('#tel').setSelectionRange(start, end);
            } else {
                var removedD = data.charAt(start);
                if (newVal.length == 0) {
                    newVal = '';
                }
                else if (newVal.length <= 3) {
                    newVal = newVal.replace(/^(\d{0,3})/, '($1)');
                } else if (newVal.length <= 6) {
                    newVal = newVal.replace(/^(\d{0,3})(\d{0,3})/, '($1) $2');
                } else {
                    newVal = newVal.replace(/^(\d{0,3})(\d{0,3})(.*)/, '($1) $2-$3');
                }
                if (preInputValue.length >= start) {
                    console.log(start + removedD);
                    if (removedD == '(') {
                        start = start + 1;
                        end = end + 1;
                    }
                    if (removedD == ')') {
                        start = start + 2;
                        end = end + 2;
                    }
                    if (removedD == '-') {
                        start = start + 1;
                        end = end + 1;
                    }
                    if (removedD == " ") {
                        start = start + 1;
                        end = end + 1;
                    }
                    this.Form1['PhoneNo'].setValue(newVal, { emitEvent: false });
                    this.renderer.selectRootElement('#tel').setSelectionRange(start, end);
                } else {
                    this.Form1['PhoneNo'].setValue(newVal, { emitEvent: false });
                    this.renderer.selectRootElement('#tel').setSelectionRange(start + 2, end + 2);
                }
            }
        });
    }
    IsNewImageEvent(FName) {

        this.IsNewImage = true;
    }
    getFileName(FName) {


        this.model.UserImage = FName;
    }
    ClearImageUrl() {
        this.IsNewImage = true;
        this.model.UserImage = '';
        this.UserProfileImage = '';
    }
    getImageUrlName(FName) {
        this.model.UserImage = FName;
        if (this.IsEdit && !this.IsNewImage) {
            this.UserProfileImage = GlobalVariable.BASE_Temp_File_URL + this.CompanyObj.CompanyID + '/' + FName;
        } else {
            this.UserProfileImage = GlobalVariable.BASE_Temp_File_URL + this.CompanyObj.CompanyID + '/' + FName;
        }
    }
    //for BrandImage
    IsNewImageEventBrand(FName) {

        this.IsNewBrandImage = true;
    }
    getFileNameBrand(FName) {


        this.model.BrandImage = FName;
    }
    ClearImageUrlBrand() {
        this.IsNewBrandImage = true;
        this.model.BrandImage = '';
        this.BrandImage = '';
    }
    getImageUrlNameBrand(FName) {
        this.model.BrandImage = FName;
        if (this.IsEdit && !this.IsNewImage) {
            this.BrandImage = GlobalVariable.BASE_Temp_File_URL + this.CompanyObj.CompanyID + '/' + FName;
        } else {
            this.BrandImage = GlobalVariable.BASE_Temp_File_URL + this.CompanyObj.CompanyID + '/' + FName;
        }
    }
}
