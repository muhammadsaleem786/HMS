import { CommonToastrService } from './CommonToastrService';
import { FileService } from './FileService';
import { LoaderService } from './LoaderService';

const MAX_SIZE_MB = 10;

/** Uploads the file picked in a file input (or a dropped file) and returns its names; null when it is refused or fails, after telling the user. */
export function UploadFile(source: HTMLInputElement | File, types: string[], files: FileService, toastr: CommonToastrService, loader: LoaderService): Promise<{ original: string, stored: string }> {
    const input = source instanceof File ? null : source;
    const file = input ? input.files[0] : source as File;
    const fail = (message: string) => {
        toastr.Error('Error', message);
        return null;
    };
    if (!file) return Promise.resolve(null);
    const done = (result: any) => {
        if (input) input.value = ''; // the same file can be picked again
        return result;
    };
    if (types.indexOf(file.name.split('.').pop().toLowerCase()) === -1)
        return Promise.resolve(done(fail('Please choose a ' + types.map(t => t.toUpperCase()).join(', ').replace(/, (\w+)$/, ' or $1') + ' file.')));
    if (file.size > MAX_SIZE_MB * 1024 * 1024)
        return Promise.resolve(done(fail('File size must be less than ' + MAX_SIZE_MB + 'MB.')));
    loader.ShowLoader();
    return files.Upload(null, [file], () => { }).then((result: any) => {
        if (!result.IsSuccess || !result.ResultSet || !result.ResultSet.length) throw result;
        return { original: file.name, stored: result.ResultSet[0] };
    }).catch(() => fail('The file could not be uploaded.')).then((result: any) => {
        loader.HideLoader();
        return done(result);
    });
}
