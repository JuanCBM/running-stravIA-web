import {readFile} from 'node:fs/promises';
import {join,basename} from 'node:path';
import {gzipSync} from 'node:zlib';
const root=process.argv[2]??'dist/running-strav-ia-web/browser';
const html=await readFile(join(root,'index.html'),'utf8');
const pending=[...html.matchAll(/(?:src|href)="([^"]+\.js)"/g)].map(m=>basename(m[1]));
if(!pending.length)throw Error('No initial JavaScript entry points');
const seen=new Set();let gzip=0,raw=0;
while(pending.length){
  const name=pending.pop();if(seen.has(name))continue;seen.add(name);
  if(!/^[a-zA-Z0-9._-]+\.js$/.test(name))throw Error('Unexpected bundle name');
  const buf=await readFile(join(root,name));raw+=buf.length;gzip+=gzipSync(buf).length;
  for(const m of buf.toString('utf8').matchAll(/(?:from\s*|import\s*)["']\.\/([a-zA-Z0-9._-]+\.js)["']/g))pending.push(m[1]);
}
const report={files:seen.size,rawBytes:raw,gzipBytes:gzip,budgetBytes:150000};
console.log('Initial JS (sum of independently gzipped static imports and entrypoints):',JSON.stringify(report));
if(gzip>=150000)throw Error('Initial JavaScript exceeds 150 kB gzip');
