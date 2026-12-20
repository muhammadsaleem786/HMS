import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { CommonToastrService } from '../../CommonService/CommonToastrService';
import { LoaderService } from '../../CommonService/LoaderService';
import { DialogOptions } from './dialog';

/** What the components with dialogs of their own have in common: opening them, saving and deleting. */
export abstract class DialogBox {
    public submitted: boolean = false;
    private dialog: NgbModalRef;

    constructor(protected loader: LoaderService, protected toastr: CommonToastrService, protected modalService: NgbModal) { }

    /** Called after something was saved or deleted. */
    protected abstract Refresh(): void;

    protected OpenDialog(content: any, width: 512 | 576 | 672 | 896, look?: string): void {
        this.submitted = false;
        this.dialog = this.modalService.open(content, DialogOptions(width, look));
        this.dialog.result.catch(() => { }); // dismissed
    }

    /** Waits for a request with the loader on. */
    protected Wait(request: Promise<any>, done: (result: any) => void): void {
        this.loader.ShowLoader();
        request.then(m => {
            this.loader.HideLoader();
            done(m);
        }, () => this.loader.HideLoader());
    }

    /** Saves the open dialog, closes it and shows the new data. */
    protected Save(request: Promise<any>, done?: (result: any) => void): void {
        this.Wait(request, m => {
            const result = JSON.parse(m._body);
            if (!result.IsSuccess) {
                this.toastr.Error('Error', result.ErrorMessage);
                return;
            }
            this.toastr.Success(result.Message);
            if (this.dialog) this.dialog.close();
            if (done) done(result);
            this.Refresh();
        });
    }

    protected ConfirmDelete(remove: () => Promise<any>): void {
        if (!confirm("Are you sure you want to delete selected record.")) return;
        this.Wait(remove(), m => {
            if (m.ErrorMessage) this.toastr.Error('Error', m.ErrorMessage);
            this.Refresh();
        });
    }
}
