// Test del motore di calcolo: node tests/engine.test.js
global.window = global;
require('../app/js/rules.js'); require('../app/js/engine.js');
const M = M730, assert = require('node:assert');
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.01, `${msg}: ${a} != ${b}`);
const P = { red: 30000, fig: 0, gg: 365, mpre: true };
// sanitarie: 19% oltre la franchigia di 129,11
near(M.compute([{ cat: 'san', imp: 500, data: '2026-03-01', tra: true }], P, 2026).det, (500 - 129.11) * .19, 'sanitarie');
// sport: 210 per ragazzo
near(M.compute([{ cat: 'spo', imp: 300, data: '2026-01-01', ben: 'A', tra: true }, { cat: 'spo', imp: 100, data: '2026-01-01', ben: 'B', tra: true }], P, 2026).det, (210 + 100) * .19, 'sport per ragazzo');
// spesa in contanti non tracciabile esclusa (non sanitaria)
near(M.compute([{ cat: 'ist', imp: 200, data: '2026-01-01', tra: false }], P, 2026).det, 0, 'tracciabilità');
// tetto oltre 75.000: 14.000 x 0,5 senza figli
near(M.compute([{ cat: 'ist', imp: 1000, data: '2026-01-01', ben: 'x', tra: true }, { cat: 'aff', imp: 2633, data: '2026-01-01', tra: true }, { cat: 'age', imp: 1000, data: '2026-01-01', tra: true }, { cat: 'mut', imp: 4000, data: '2026-01-01', tra: true }], { ...P, red: 110000 }, 2026).det,
  (4000 + 4000) * .19, 'tetto 8.000 x 0,5 = 4.000 (mutuo ante 2025 escluso)');
// IRPEF 2026 con 33% nel secondo scaglione
near(M.irpef(40000, 2026), 28000 * .23 + 12000 * .33, 'irpef 2026');
near(M.irpef(40000, 2025), 28000 * .23 + 12000 * .35, 'irpef 2025');
console.log('Tutti i test superati');
