import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const PAGE = { width: 210, height: 297 }; // A4 in mm
const SCALE = 2; // sharpness of the picture

/** Makes an A4 PDF of a printed paper on the page, such as a prescription. */
export function ElementToPdf(element: HTMLElement, fileName: string): Promise<File> {
    // A copy outside the window, without the colours of rx-paper: they are for the screen only, the print has none either
    const paper = element.cloneNode(true) as HTMLElement;
    paper.removeAttribute('id');
    paper.classList.remove('rx-paper');
    const holder = document.createElement('div');
    holder.style.cssText = 'position:absolute; top:0; left:-10000px; width:210mm;';
    holder.appendChild(paper);
    document.body.appendChild(holder);
    // The footer lies over the bottom of the paper: keep that much free, else it hides the last lines of a long prescription
    const footer = (Array.from(paper.children) as HTMLElement[]).filter(x => x.style.position === 'absolute')[0];
    if (footer) {
        const tops = [footer].concat(Array.from(footer.querySelectorAll('*')) as HTMLElement[]).map(x => x.getBoundingClientRect().top);
        paper.style.paddingBottom = Math.ceil(paper.getBoundingClientRect().bottom - Math.min(...tops)) + 'px';
    }
    const remove = () => document.body.removeChild(holder);
    let medicines: { top: number, bottom: number }[] = [];
    const options: any = {
        scale: SCALE, useCORS: true, backgroundColor: '#ffffff', logging: false,
        windowWidth: 1280, // so that a phone gets the same paper as a computer
        onclone: (page: Document, copy: HTMLElement) => {
            const start = copy.getBoundingClientRect().top;
            medicines = Array.from(copy.querySelectorAll('tbody')).map(x => x.getBoundingClientRect())
                .map(x => ({ top: Math.floor((x.top - start) * SCALE), bottom: Math.floor((x.bottom - start) * SCALE) }));
        }
    };
    return html2canvas(paper, options).then(canvas => {
        remove();
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pageHeight = Math.floor(canvas.width * PAGE.height / PAGE.width);
        for (let top = 0; top < canvas.height;) {
            const left = canvas.height - top;
            // A few pixels more than a page is rounding, not a second page
            const height = left <= pageHeight * 1.01 ? left : PageEnd(canvas, top, pageHeight, medicines);
            const page = document.createElement('canvas');
            page.width = canvas.width;
            page.height = height;
            page.getContext('2d').drawImage(canvas, 0, top, canvas.width, height, 0, 0, canvas.width, height);
            if (top > 0) pdf.addPage();
            pdf.addImage(page.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, PAGE.width, Math.min(PAGE.height, height * PAGE.width / canvas.width));
            top += height;
        }
        return new File([pdf.output('blob')], fileName, { type: 'application/pdf' });
    }, error => {
        remove();
        throw error;
    });
}

/** Height of a page that doesn't cut a medicine (a tbody of the table) in two. */
function PageEnd(canvas: HTMLCanvasElement, top: number, pageHeight: number, medicines: { top: number, bottom: number }[]): number {
    const height = BlankRow(canvas, top, pageHeight);
    const cut = medicines.filter(x => x.top < top + height && x.bottom > top + height && x.top > top + pageHeight / 2)
        .reduce((first, x) => Math.min(first, x.top), top + height);
    return cut - top;
}

/** Height of a page that ends between two lines of text; the full page when there is no white row near its end. */
function BlankRow(canvas: HTMLCanvasElement, top: number, pageHeight: number): number {
    const range = Math.floor(pageHeight * 0.12), start = top + pageHeight - range;
    const pixels = canvas.getContext('2d').getImageData(0, start, canvas.width, range).data;
    const rowLength = canvas.width * 4;
    const line = 6; // the line between the two columns goes through every row
    for (let row = range - 1; row > 0; row--) {
        let dark = 0;
        for (let i = row * rowLength; dark <= line && i < (row + 1) * rowLength; i += 4)
            if (pixels[i] < 245 || pixels[i + 1] < 245 || pixels[i + 2] < 245) dark++;
        if (dark <= line) return pageHeight - range + row;
    }
    return pageHeight;
}

export function DownloadFile(file: File): void {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
