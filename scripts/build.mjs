import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';

const root = new URL('../', import.meta.url);
const manifest = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));
const imports = {};
for (const [name, path] of Object.entries({...manifest.imports, '#demo':'./demo/main.ts'})) {
  const ts = await readFile(new URL(path,root),'utf8');
  const js = stripTypeScriptTypes(ts);
  imports[name] = 'data:text/javascript;base64,' + Buffer.from(js).toString('base64');
}
const template = await readFile(new URL('demo/index.html',root),'utf8');
const scripts = '<script type="importmap">' + JSON.stringify({imports}) + '</script>\n' +
  '<script type="module">import "#demo";</script>';
await mkdir(new URL('dist/',root),{recursive:true});
await writeFile(new URL('dist/index.html',root),template.replace('<!-- MODULES -->',scripts));
console.log('Built dist/index.html');
