// Builds the website for the phone and copies it into the Android project.
//   npm run sync        build the website, then copy it
//   npm run sync:quick  only copy again (after a change in this folder)
// The website needs Node 8 and Capacitor needs Node 24: both are looked up here, whichever one runs this script.
const cp = require('child_process'), fs = require('fs'), path = require('path');
const here = __dirname, web = path.join(here, '..', 'HMS.Web.UI'), www = path.join(here, 'www');
const major = version => parseInt(version.replace('v', ''), 10);

function findNode(fits, wanted) {
    if (fits(major(process.version))) return process.execPath;
    const nvm = process.env.NVM_HOME || path.join(process.env.APPDATA || '', 'nvm');
    const found = (fs.existsSync(nvm) ? fs.readdirSync(nvm) : []).filter(v => /^v\d/.test(v) && fits(major(v)));
    if (!found.length) throw new Error('Node ' + wanted + ' is missing. Install it with: nvm install ' + wanted);
    return path.join(nvm, found.sort((a, b) => major(a) - major(b)).pop(), process.platform === 'win32' ? 'node.exe' : 'bin/node');
}
function run(node, args, cwd) {
    const env = Object.assign({}, process.env);
    const key = Object.keys(env).find(k => k.toUpperCase() === 'PATH');
    env[key] = path.dirname(node) + path.delimiter + env[key];
    const result = cp.spawnSync(node, args, { cwd: cwd, env: env, stdio: 'inherit' });
    if (result.status !== 0) throw new Error('This step failed: ' + args.join(' '));
}

// The website's global.ts with the addresses of server.json, for this build only
function writeAddresses() {
    const folder = path.join(web, 'src', 'app', 'AngularConfig');
    const server = JSON.parse(fs.readFileSync(path.join(here, 'server.json'), 'utf8'));
    let text = fs.readFileSync(path.join(folder, 'global.ts'), 'utf8');
    Object.keys(server).forEach(name => {
        if (!/^https:\/\//.test(server[name])) throw new Error(name + ' in server.json must start with https://');
        const line = new RegExp('^([ \\t]*' + name + ':[ \\t]*)"[^"]*"', 'm');
        if (!line.test(text)) throw new Error(name + ' was not found in global.ts');
        text = text.replace(line, (all, start) => start + JSON.stringify(server[name]));
    });
    fs.writeFileSync(path.join(folder, 'global.mobile.ts'), text);
}

// Fonts and Bootstrap come from the app itself, not from other websites
function useLocalFiles() {
    const vendor = path.join(www, 'vendor'), modules = path.join(here, 'node_modules');
    if (!fs.existsSync(vendor)) fs.mkdirSync(vendor);
    fs.copyFileSync(path.join(modules, 'bootstrap', 'dist', 'css', 'bootstrap.min.css'), path.join(vendor, 'bootstrap.min.css'));
    const fonts = { poppins: [100, 200, 300, 400, 500, 600, 700, 800, 900], figtree: [400, 500, 600, 700], outfit: [500, 600, 700] };
    if (!fs.existsSync(path.join(vendor, 'files'))) fs.mkdirSync(path.join(vendor, 'files'));
    let css = '';
    Object.keys(fonts).forEach(font => fonts[font].forEach(weight => {
        const file = font + '-latin-' + weight + '-normal.woff2';
        fs.copyFileSync(path.join(modules, '@fontsource', font, 'files', file), path.join(vendor, 'files', file));
        css += "@font-face{font-family:'" + font[0].toUpperCase() + font.slice(1) + "';font-weight:" + weight + ";font-display:swap;src:url(files/" + file + ") format('woff2')}\n";
    }));
    fs.writeFileSync(path.join(vendor, 'fonts.css'), css);

    const file = path.join(www, 'index.html');
    let html = fs.readFileSync(file, 'utf8');
    const change = (what, from, to) => {
        if (!from.test(html)) throw new Error('index.html has changed, please look at: ' + what);
        html = html.replace(from, to);
    };
    if (html.indexOf('./vendor/fonts.css') < 0) {
        change('font hints', /\s*<link rel="preconnect"[^>]*>/g, '');
        change('fonts', /<link href="https:\/\/fonts\.googleapis\.com[^>]*>/, '<link href="./vendor/fonts.css" rel="stylesheet">');
        html = html.replace(/\s*<link href="https:\/\/fonts\.googleapis\.com[^>]*>/g, '');
        change('Bootstrap', /https:\/\/maxcdn\.bootstrapcdn\.com[^"]*/, './vendor/bootstrap.min.css');
        change('table2excel (not used)', /\s*<script src="[^"]*table2excel[^>]*><\/script>/, '');
        // The editor stays online, but the app does not wait for it
        change('CKEditor', /<script src="(https:\/\/cdn\.ckeditor\.com[^"]*)">/, '<script async src="$1">');
        fs.writeFileSync(file, html);
    }
}

try {
    if (process.argv.indexOf('--keep-web') < 0) {
        writeAddresses();
        run(findNode(v => v >= 8 && v <= 12, '8.9.4'), ['--max_old_space_size=8192', 'node_modules/@angular/cli/bin/ng', 'build', '--configuration=mobile'], web);
    }
    useLocalFiles();
    run(findNode(v => v >= 24, '24'), ['node_modules/@capacitor/cli/bin/capacitor', 'sync', 'android'], here);
} catch (e) {
    console.error('\n' + e.message);
    process.exit(1);
}
