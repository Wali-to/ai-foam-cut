const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(require('node:path').join(__dirname, '..', 'sidebar.js'), 'utf8');
const extract = (start, end) => source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start)));
const code = extract('  function extTriple(', '  // Plausibilitätsprüfung')
  + extract('  function segmentCutCard(', '  function mkMini(')
  + '\nthis.segmentCutCard = segmentCutCard;';
const state = {
  root: { chord: 250 },
  segments: [{ chord: 215 }, { chord: 151, teExt: 120, teExtRoot: 120, teExtTip: 85 }],
  cfg: { leStyle: 'none' }
};
const rows = {};
const rowOrder = [];
const ctx = {
  state, T: s => s, App: {},
  segCard: () => ({ box: {}, body: {} }),
  subhead: () => {}, hint: () => {}, chainRow: () => {},
  leArtRows: () => {}, teArtRows: () => {}, boolRow: () => {},
  numRow: (body, label, get, set) => {
    rowOrder.push(label);
    return (rows[label] = { value: get(), set });
  }
};
vm.runInNewContext(code, ctx);
const seg = state.segments[1];
const before = JSON.stringify(state);
ctx.segmentCutCard(seg, 1);
const result = rows['EL Wurzel proportional zu außen (mm)'];
assert.equal(result.value, '121.0');
assert.equal(JSON.stringify(state), before);
assert.ok(rowOrder.indexOf('Schnittverl. EL außen (mm)') < rowOrder.indexOf('EL Wurzel proportional zu außen (mm)'));
assert.ok(rowOrder.indexOf('EL Wurzel proportional zu außen (mm)') < rowOrder.indexOf('Schnittverl. EL Wurzel (mm)'));

rows['Schnittverl. EL außen (mm)'].set(100);
assert.equal(result.value, '142.4');
assert.equal(seg.teExtRoot, 120);

seg.chord = 0;
rows['Schnittverl. EL außen (mm)'].set(85);
assert.equal(result.value, '–');

seg.chord = 151;
seg.teExtProp = true;
ctx.segmentCutCard(seg, 1);
rows['Schnittverl. EL Wurzel (mm)'].set(123);
assert.equal(rows['EL Wurzel proportional zu außen (mm)'].value, '123.0');
assert.equal(seg.teExtRoot, 123);
assert.equal(rows['Schnittverl. EL außen (mm)'].value, (123 * 151 / 215).toFixed(1));

console.log('Proportionale EL-Wurzelanzeige: OK');
