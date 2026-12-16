const assert = require('node:assert/strict');

global.window = global;
require('../hotwire.js');
require('../hotwire_gcode.js');

const proj = {
  left: [{ x: 100, y: 25 }, { x: 0, y: 30 }, { x: 100, y: 20 }],
  right: [{ x: 70, y: 20 }, { x: 10, y: 30 }, { x: 70, y: 15 }]
};
const block = { front: { l: -10, r: 0 }, rear: { l: 105, r: 55 } };
const shell = {
  top: { l: 55, r: 50 }, bottom: { l: 5, r: 10 },
  front: block.front, rear: block.rear, preF: 5, preR: 7
};
const options = {
  ax: { x: 'X', y: 'Y', u: 'Z', v: 'A' },
  feed: 200, safeY: 70, origin: { x: 105, y: 0, sx: -1 },
  blockCut: block, blockBox: block,
  leadFace: { l: 105, r: 55, free: true }
};
const generate = extra => HotWire.gcode(proj, { ...options, ...extra }).text
  .split('\n').filter(line => !line.startsWith('; erzeugt:'));

for (const shellCut of [null, shell]) {
  for (const offset of [0, 2.5, 5, 12]) {
    const normal = generate({ cutMode: 'before', shellCut });
    const special = generate({ cutMode: 'rearSpecial', rearSpecialOffset: offset, shellCut });
    const rear = normal.findIndex(line => line.includes(shellCut
      ? 'vertikal runter, hinteres Blockende' : 'vertikal auf Null (hinteres Blockende)'));
    assert.ok(rear > 0);
    for (const i of [rear - 1, rear, rear + 1]) {
      normal[i] = normal[i].replace('X0.000 ', `X${offset.toFixed(3)} `)
        .replace(' Z50.000 ', ` Z${(50 + offset).toFixed(3)} `);
    }
    assert.deepEqual(special, normal);
    assert.deepEqual(generate({ cutMode: 'before', rearSpecialOffset: offset, shellCut }),
      generate({ cutMode: 'before', shellCut }));
  }
  assert.deepEqual(generate({ cutMode: 'rearSpecial', shellCut }),
    generate({ cutMode: 'rearSpecial', rearSpecialOffset: 5, shellCut }));
}

console.log('Spezialblockschnitt: OK');
