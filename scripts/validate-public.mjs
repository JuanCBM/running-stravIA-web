import {readFileSync} from 'node:fs';
import {assertPublic} from './build-data.mjs';
try {
  const snapshot = readFileSync('public/data/athlete.json','utf8');
  const data = JSON.parse(snapshot);
  assertPublic(data);
  if (!data.activities.length || snapshot !== JSON.stringify(data)+'\n') throw Error();
  if (process.argv[2] && readFileSync(process.argv[2],'utf8') !== snapshot) throw Error();
} catch {
  console.error('Exportación pública ausente, inválida o distinta del build.');
  process.exitCode = 1;
}
