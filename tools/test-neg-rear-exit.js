const assert = require('node:assert/strict');

global.window = global;
global.App = { state: { cfg: { negLatte: { equalRear: true } } } };
global.HotWire = { skelTeSlope: pts => pts.slope };
require('../render.js');
require('../stege.js');

function profile(slope) {
  const pts = [{ x: 100, y: 0 }, { x: 50, y: 5 }, { x: 0, y: 0 },
    { x: 50, y: -5 }, { x: 100, y: 0 }];
  pts.slope = slope;
  return pts;
}

const geom = (ovR, teStyle = 'horizontal') => ({
  H: 50, split: 8, ovF: 10, ovR, latte: true, teStyle
});
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`);
const upper = sh => sh.path[6];
const lower = sh => sh.path[7];
const length = sh => Math.hypot(upper(sh).x - sh.xTE, upper(sh).y - (sh.yTE + sh.s2));

for (const style of ['horizontal', 'skeleton']) {
  for (const [rOver, tOver] of [[45, 88], [88, 45], [50, 50]]) {
    const r = profile(0.08), t = profile(-0.04);
    const rg = geom(rOver, style), tg = geom(tOver, style);
    const originalR = App.negShell(r, rg), originalT = App.negShell(t, tg);
    const { root, tip } = App.negShellPair(r, rg, t, tg);
    near(length(root), length(tip));
    for (const [sh, original] of [[root, originalR], [tip, originalT]]) {
      assert.deepEqual(sh.block, original.block);
      assert.deepEqual(sh.path[0], original.path[0]);
      assert.deepEqual(sh.path.at(-1), original.path.at(-1));
      assert.ok(upper(sh).x >= sh.xBR - 1e-8);
      near(upper(sh).x, lower(sh).x);
      near(upper(sh).y - lower(sh).y, 8);
      near(upper(sh).y - (sh.yTE + sh.s2), sh.teSlope * (upper(sh).x - sh.xTE));
    }
  }
}

const r = profile(0.08), t = profile(-0.04);
const rg = geom(45, 'skeleton'), tg = geom(88, 'skeleton');
App.state.cfg.negLatte.equalRear = false;
assert.deepEqual(App.negShellPair(r, rg, t, tg).root, App.negShell(r, rg));
App.state.cfg.negLatte.equalRear = true;
assert.deepEqual(App.negShellPair(r, { ...rg, latte: false }, t, tg).tip, App.negShell(t, tg));

const piece = { top: [{ x: 0, y: 1 }, { x: 100, y: 1 }],
  bot: [{ x: 0, y: -1 }, { x: 100, y: -1 }] };
const pair = App.negShellPair(r, { ...rg, stege: [piece], stegeOnly: true },
  t, { ...tg, stege: [piece], stegeOnly: true });
assert.ok(pair.root.path[0].x > pair.root.xBR);
near(pair.root.path[0].x, pair.root.path.at(-1).x);
near(pair.tip.path[0].x, pair.tip.xBR);

console.log('Negativschalen-Auslauf: OK');
