const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const filesys = read('filesys.js');
const compute = read('compute.js');
const extract = (source, start, end) => {
  const a = source.indexOf(start), b = source.indexOf(end, a);
  assert.ok(a >= 0 && b > a, `Missing code: ${start}`);
  return source.slice(a, b);
};
const foil = [{ x: 0, y: 0 }, { x: 1, y: 0 }];
foil.name = 'Profil';
const segment = values => Object.assign({
  profile: foil, chord: 150, bLE: 15, bLETip: 15, bLEProp: false,
  bTE: 25, bTETip: 25, bTEProp: false,
  leExt: 8, leExtTip: 8, leExtProp: false,
  leExt2: 12, leExt2Tip: 12, leExt2Prop: false,
  teExt: 20, teExtTip: 20, teExtProp: false, teExtRoot: null
}, values);
const state = {
  root: { chord: 200, profile: foil },
  segments: [segment({ bLE: 43, bLETip: 31, teExtTip: 33 }),
    segment({ bLE: 31, teExt: 71, teExtRoot: 71 })],
  spars: [], cfg: {}, dxf: {}, material: { id: '', mats: [] },
  wings: [], activeWing: 0
};
const App = {
  state, T: s => s, mkSeg: segment, PROJECT_DEFAULTS: { cfg: {} },
  noteBuckets: () => ({}), migrateExtOverBlock: () => {},
  buildSidebar: () => {}, refreshNoteMarks: () => {}
};
const context = vm.createContext({
  App, state, T: App.T, mkSeg: segment, PROJECT_DEFAULTS: App.PROJECT_DEFAULTS,
  MACHINE_KEYS: [], document: { getElementById: () => null },
  setProjFileHandle: () => {}, console
});
context.window = context;
vm.runInContext(read('wings.js'), context);
vm.runInContext(
  extract(filesys, '  const SEGKEYS =', '  // Projektnamen')
  + extract(filesys, '  function setProjectName(', '  // Aus dem Projektnamen')
  + extract(filesys, '  function projectData()', '  async function saveProject(')
  + extract(filesys, '  function decProf(', '  // ---------- Zuletzt geladene')
  + extract(compute, '  const EXT_FIELDS =', '  // Rippenkontur der Schnittrippen')
  + '\nthis.projectData = projectData; this.loadProject = loadProject;'
  + '\nthis.inheritRootExtensions = inheritRootExtensions;',
  context);
App.render = context.inheritRootExtensions;

const saved = JSON.stringify(context.projectData());
const data = JSON.parse(saved);
assert.equal(data.segments[0].bLE, 43);
assert.equal(data.segments[1].teExtRoot, 71);
assert.equal(data.wings[0].segments[1].teExtRoot, 71);

state.segments[0].bLE = 0;
state.segments[1].teExtRoot = null;
context.loadProject(saved);
assert.equal(state.segments[0].bLE, 43);
assert.equal(state.segments[1].bLE, 31);
assert.equal(state.segments[1].teExtRoot, 71);
assert.equal(state.segments[1].teExt, 71);

state.segments[0].bLE = -12;
state.segments[1].teExtRoot = 0;
const zeroSaved = JSON.stringify(context.projectData());
context.loadProject(zeroSaved);
assert.equal(state.segments[0].bLE, -12);
assert.equal(state.segments[1].teExtRoot, 0);
assert.equal(state.segments[1].teExt, 0);

const old = JSON.parse(saved);
delete old.wings[0].segments[1].teExtRoot;
context.loadProject(JSON.stringify(old));
assert.equal(state.segments[1].teExtRoot, null);
assert.equal(state.segments[1].teExt, 33);
console.log('Blockgeometrie Projekt-Speichern/Laden: OK');
