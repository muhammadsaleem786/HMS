import { Injectable } from '@angular/core';
import { Http, Headers } from '@angular/http';
//  import { HttpClient, HttpHeaders } from '@angular/common/http'
import { Router } from '@angular/router';
import { EncryptionService } from './encryption.service';
import { CommonToastrService } from '../CommonService/CommonToastrService';

@Injectable()
export class HttpService {
    constructor(private http: Http, private router: Router, public toastr: CommonToastrService, private encrypt: EncryptionService) {
    }
    public Get(url: string, data: any): Promise<any> {
        let headers = this.CreateAuthorizationHeader();
        return this.http.get(url, { headers: headers, search: data, withCredentials: true })
            .toPromise()
            .then(response => response.json())
            .catch(error => this.handleError(error));
    }
   
    public Post(url: string, data: any): Promise<any> {
        let headers = this.CreateAuthorizationHeader();
        return this.http
            .post(url, data, { headers: headers })
            .toPromise()
            .then(e => e)
            .catch(error => this.handleError(error));
    }
    public Put(url: string, data: any): Promise<any> {
        let headers = this.CreateAuthorizationHeader();
        return this.http
            .put(url, JSON.stringify(data), { headers: headers })
            .toPromise()
            .then(e => e)
            .catch(error => this.handleError(error));
    }
    public Delete(url: string, data: any): Promise<any> {
        let headers = this.CreateAuthorizationHeader();
        return this.http.get(url, { headers: headers, search: data, withCredentials: true })
            .toPromise()
            .then(response => response.json())
            .catch(error => this.handleError(error));
    }
    public ExportDataDownload(ApiUrl: string, FilePath: string): void {
        var url = ApiUrl + '/api/Download/DownloadFile?FilePath=' + FilePath;
        //window.open(url);
        window.location.href = url;
    }
    // Decrypting three AES blobs and parsing the whole user object on every
    // request is wasted work: cache the header values, keyed on the raw stored
    // strings, so login, logout or a company switch still take effect at once.
    private headerCacheKey: string = null;
    private headerCache: { userId: string, companyId: string, token: string } = null;

    public CreateAuthorizationHeader(): Headers {
        const headers = new Headers({
            'Content-Type': 'application/json;charset=utf-8'
        });
        try {
            const values = this.GetHeaderValues();
            if (values.userId) {
                headers.append("UserID", values.userId);
            }
            if (values.companyId) {
                headers.append("CompanyID", values.companyId);
            }
            if (values.token) {
                headers.append("Authorization", `Bearer ${values.token}`);
            }
        } catch (err) {
            console.error("Header creation failed:", err);
        }
        return headers;
    }

    private GetHeaderValues(): { userId: string, companyId: string, token: string } {
        const encUser = localStorage.getItem("currentUser");
        const encCompany = localStorage.getItem("company");
        const encToken = localStorage.getItem("Token");
        const key = encUser + '|' + encCompany + '|' + encToken;
        if (this.headerCache && this.headerCacheKey === key) {
            return this.headerCache;
        }

        const values = { userId: null, companyId: null, token: null };
        if (encUser) {
            const userStr = this.encrypt.decryptionAES(encUser);
            if (userStr) {
                const user = JSON.parse(userStr);
                if (user.ID) {
                    values.userId = user.ID.toString();
                }
            }
        }
        if (encCompany) {
            const compStr = this.encrypt.decryptionAES(encCompany);
            if (compStr) {
                const company = JSON.parse(compStr);
                if (company.CompanyID) {
                    values.companyId = company.CompanyID.toString();
                }
            }
        }
        const token = this.encrypt.decryptionAES(encToken);
        if (token) {
            values.token = token;
        }

        this.headerCache = values;
        this.headerCacheKey = key;
        return values;
    }
    private handleError(error: any): Promise<any> {
        if (error.status === 401) {
            this.toastr.ShowFullWidthError('Session Expired', 'Your session has expired. Redirecting to login');
            this.redirectToLogin();
        } else if (error.status === 403) {
            this.toastr.ShowFullWidthError('Access Denied', 'You do not have permission to perform this action.');
        } else {
            // Any other failure (server error, API unreachable) ends the session and
            // returns to the login page, as the application did originally.
            const errorMessage = ('The system has encountered an error, please try again. If the issue persists, please contact us for assistance.');
            this.toastr.ShowFullWidthError('An error occurred', errorMessage + ' Returning to login.');
            this.redirectToLogin();
        }
        return Promise.reject(error.message || error);
    }

    // Several requests often fail together (e.g. the dashboard loads many at
    // once): only the first schedules the redirect.
    private static redirecting = false;

    private redirectToLogin(): void {
        if (HttpService.redirecting) {
            return;
        }
        HttpService.redirecting = true;
        setTimeout(() => {
            this.ClearSession();
            // full reload onto the login route so no stale screen state survives
            window.location.replace(window.location.pathname + '#/login');
            window.location.reload();
        }, 3000);
    }

    // Same keys as AuthenticationService.Logout() (that service depends on this
    // one, so it cannot be injected here).
    private ClearSession(): void {
        ['IsLogin', 'currentUser', 'Token', 'PayrollRegion', 'Currency', 'ValidTo', 'Modules',
            'Rights', 'ControlLevelRights', 'company', 'DateFormat'].forEach(k => localStorage.removeItem(k));
        this.headerCache = null;
        this.headerCacheKey = null;
    }
}

