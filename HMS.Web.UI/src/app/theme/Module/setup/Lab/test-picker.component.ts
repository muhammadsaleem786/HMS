import { Component, Input } from '@angular/core';
import { SampleTone } from './lab-tests';

/** Tests of the laboratory with a search; the chosen ones get "selected". */
@Component({
    selector: 'test-picker',
    templateUrl: './test-picker.component.html',
    styleUrls: ['./test-picker.component.scss']
})
export class TestPickerComponent {
    @Input() tests: any[] = [];
    /** Shows the price and the time a test takes. */
    @Input() priced: boolean = false;
    public Search: string = '';
    public SampleTone = SampleTone;

    get Found(): any[] {
        const search = this.Search.trim().toLowerCase();
        return this.tests.filter(x => x.name.toLowerCase().indexOf(search) > -1 || String(x.ID).indexOf(search) > -1);
    }

    ById(index: number, test: any): any {
        return test.ID;
    }
}
