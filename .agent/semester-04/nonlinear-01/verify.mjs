// Run from repository root with the isolated gateway port as argument.
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import ts from 'typescript';
import { extractNotebooks } from '../../../scripts/lib-mdx.mjs';
import { renderedHeadings } from '../../../scripts/rendered-headings.mjs';
import { directHttp, requireSuccess } from '../../../scripts/verify-reproducibility.mjs';

const port = Number(process.argv[2]);
assert(Number.isInteger(port) && port > 0);
const read = file => readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const key = 'nonlinear/nonlinear-characteristics';
const source = read('content/' + key + '.mdx');
const dir = '.agent/semester-04/nonlinear-01/';
const old = '.agent/semester-03/nonlinear-01/';
const report = { sourceHash: createHash('sha256').update(source).digest('hex'), notebooks: [] };
const browser = JSON.parse(read(dir + 'pyodide.json')).lessons[0];
assert.equal(report.sourceHash, browser.sourceHash);
assert.equal(browser.notebooks.length, 5);
assert(browser.notebooks.every(n => n.status === 'passed'));
const headings = await renderedHeadings(source, key);
const previous = JSON.parse(read(old + 'headings.json'));
assert.equal(headings.h2.length, 11);
assert.equal(headings.ids.length, new Set(headings.ids).size);
previous.ids.forEach(id => assert(headings.ids.includes(id), id));
report.headings = { old: previous.ids.length, current: headings.ids.length, h2: headings.h2 };
assert(!source.split('\n').some(l => l.includes('$$') && l.trim() !== '$$'));
report.displayFences = source.split('\n').filter(l => l === '$$').length;

// Extract the same functions the React components call, without mounting React.
function compile(code) {
  const module = {};
  const options = {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020};
  new Function('exports', ts.transpileModule(code, {compilerOptions: options}).outputText)(module);
  return module;
}
const model = compile(read('lib/nonlinearity-model.ts'));
const ui = read('components/wiki/nonlinearity-explorer.tsx');
const {SPEC, movePin, returnToLine} = compile(ui.slice(ui.indexOf('const SPEC:'), ui.indexOf('function DrawerDemo')) +
  '\nexport {SPEC, movePin, returnToLine};');
const cases = [];
for (const [kind,s] of Object.entries(SPEC)) {
  for (const [A,p] of [[s.aDef,s.pDef],[s.aMin,s.pMin],[s.aMax,s.pMax],[s.aMin,s.pMax],[s.aMax,s.pMin]]) {
    const r = model.analyse(kind,A,p);
    for (const v of r.uGrid) assert(v >= s.uWin[0] && v <= s.uWin[1]);
    for (const v of [...r.yRise,...r.yFall]) assert(v >= s.yWin[0] && v <= s.yWin[1]);
    for (const v of [...r.uu,...r.yy]) assert(v >= Math.min(s.uWin[0],s.yWin[0]) && v <= Math.max(s.uWin[1],s.yWin[1]));
    if (kind === "backlash") assert(r.maxDev <= p + 1e-12);
    cases.push({kind,A,p,r});
    if (A === s.aDef && p === s.pDef) {
      const {area,b1,b3,thd,maxDev} = r;
      (report.defaults ??= {})[kind] = {A,p,area,b1,b3,thd,maxDev};
    }
  }
}
const tmp = dir + randomUUID() + '.json';
try {
  writeFileSync(tmp, JSON.stringify(cases));
  report.component = JSON.parse(execFileSync('python',[old + 'reference.py',tmp],{encoding:'utf8'}));
} finally { unlinkSync(tmp); }
const left = returnToLine(-1), right = returnToLine(1);
assert.deepEqual([left.drawer,right.drawer],[-3,3]);
let transitions = 0;
for(let y=-7; y<=7; y++) for(let u=-10; u<=10; u++) {
  const next = movePin(y,u);
  const expected = Math.abs(y-u)<=3 ? y : u+Math.sign(y-u)*3;
  assert.equal(next.drawer,expected);
  transitions++;
}
report.drawer = {left,right,transitions,unit:'0.1 mm'};
assert.equal(model.analyse('deadzone',0.2,1.5).b1,0);
for (const nb of extractNotebooks(source)) {
  const id = 's4-r5-' + randomUUID();
  const url = '/api/notebook/' + id;
  try {
    assert.equal((await directHttp(port,'/api/notebook','POST',{notebook_id:id,setup_code:''})).status,200);
    const run = async code => requireSuccess(await directHttp(port,url + '/execute','POST',{code}),'S4 original');
    await run(nb.setup.value);
    const outputs = [];
    for (const cell of nb.cells) outputs.push(...await run(cell.value));
    report.notebooks.push({title:nb.title,outputs:outputs.map(o=>o.type==='image'?{type:'image',bytes:o.data.length}:o)});
  } finally { await directHttp(port,url,'DELETE'); }
}
assert.equal(report.notebooks.length,5);
writeFileSync(dir + 'results.json', JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({component:report.component, drawer:report.drawer, old:report.headings.old, current:headings.ids.length, displayFences:report.displayFences, notebooks:report.notebooks.length}));
