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
// --- liquidazione ---
{
  const fam = [{ tipo: 'coniuge', mesi: 12 }, { tipo: 'figlio', eta: 10 }, { tipo: 'figlio', eta: 23, perc: 100 }];
  const d = M.detFam(30000, fam);
  near(d.coniuge, 710, 'coniuge 30k (690+20)');
  near(d.figli, 950 * (95000 - 30000) / 95000, 'un solo figlio con detrazione: soglia 95k');
  near(M.addReg(40000, [[28000, 1.23], [50000, 1.7], ['', 2]]), 28000 * .0123 + 12000 * .017, 'regionale a scaglioni');
  near(M.addCom(10000, 0.8, 12000), 0, 'esenzione comunale');
  const prof = { red: 30000, gg: 365, cu: { ritenute_irpef: 3000, addizionale_regionale: 369, addizionale_comunale: 240 }, add: { reg: [['', 1.23]], com: 0.8 } };
  const L = M.liquida([], prof, 2026);
  near(L.lorda, 28000 * .23 + 2000 * .33, 'lorda');
  near(L.netta, Math.max(0, L.lorda - M.detLav(30000, 365)), 'netta');
  near(L.regSaldo, 30000 * .0123 - 369, 'saldo regionale');
  near(L.comSaldo, 0, 'saldo comunale');
  console.log('Liquidazione: test superati');
}
{
  const o = M730.ADD_PRESETS['lazio-roma'][2026];
  near(M.addReg(25000, o.reg, o), 25000 * .0173, 'Lazio sotto 28.000: 1,73% su tutto');
  near(M.addReg(29000, o.reg, o), 15000 * .0173 + 14000 * .0333 - 60, 'Lazio 28-30k: scaglioni meno 60');
  near(M.addReg(40000, o.reg, o), 15000 * .0173 + 25000 * .0333, 'Lazio oltre 30k');
  near(M.addCom(13000, o.com, o.esenz), 0, 'Roma esente fino a 14.000');
  const L = M.liquida([], { red: 40000, gg: 365, cu: { ritenute_irpef: 9000 }, add: { preset: 'lazio-roma' } }, 2026);
  near(L.comDov, 40000 * .009, 'Roma 0,9%');
  console.log('Lazio/Roma: test superati');
}
{
  // donazioni ETS al 30%
  near(M.compute([{ cat: 'ets', imp: 100, data: '2026-02-01', tra: true }], { red: 30000 }, 2026).det, 30, 'ETS 30%');
  // partiti: sotto 30 € niente
  near(M.compute([{ cat: 'par', imp: 20, data: '2026-02-01', tra: true }], { red: 30000 }, 2026).det, 0, 'partiti minimo 30');
  // bonus casa: ristrutturazione 2025 prima casa 20.000 → 50% in 10 rate = 1.000 nel 2026
  const ed = [{ tipo: 'ristr', anno: 2025, imp: 20000, pc: true }];
  near(M.compute([], { red: 30000, edil: ed }, 2026).det, 1000, 'rata ristrutturazione');
  near(M.compute([], { red: 30000, edil: ed }, 2035).det, 0, 'rate finite');
  near(M.compute([], { red: 30000, edil: [{ tipo: 'ristr', anno: 2026, imp: 20000, pc: false }] }, 2026).det, 720, 'seconda casa 36%');
  // trattamento integrativo sotto 15.000
  const L = M.liquida([], { red: 14000, gg: 365, cu: { ritenute_irpef: 1300, ti_erogato: 1200 } }, 2026);
  near(L.ti, 1200, 'TI spettante'); near(L.tiSaldo, 0, 'TI già erogato');
  // cedolare secca
  const C = M.liquida([], { red: 30000, gg: 365, ced21: 6000, cedAcc: 1000, cu: { ritenute_irpef: 5000 } }, 2026);
  near(C.cedImp, 1260, 'cedolare 21%'); near(C.cedSaldo, 260, 'saldo cedolare'); near(C.cedAccNext, 1260, 'acconto cedolare');
  console.log('Bonus casa, TI, cedolare: test superati');
}
{
  // dati per anno: il bucket dell'anno prevale
  const prof = { y: { 2025: { red: 20000, gg: 365, cu: { ritenute_irpef: 2500 } }, 2026: { red: 40000, gg: 365 } } };
  near(M.liquida([], prof, 2025).rc, 20000, 'bucket 2025');
  near(M.liquida([], prof, 2026).rc, 40000, 'bucket 2026');
  console.log('Dati per anno: test superati');
}
{
  const items = [
    { id: 'a', cat: 'spo', imp: 200, data: '2026-03-01', ben: 'Luca', tra: true, prova: true, cons: true },
    { id: 'b', cat: 'ist', imp: 100, data: '2026-03-01', ben: 'Anna', tra: false },
    { id: 'c', cat: 'san', imp: 50, data: '2026-03-01', tra: true, docId: 'd1' }
  ];
  const A = M.audit(items, { fam: [{ tipo: 'figlio', nome: 'Luca', eta: 20 }], pre: { 2026: { san: 80 } } }, 2026);
  assert.ok(A.rows[0].iss.some(x => /5 e 18/.test(x.t)), 'età sport');
  assert.ok(A.rows[1].iss.some(x => /contanti/.test(x.t)) && A.rows[1].iss.some(x => /familiari a carico/.test(x.t)), 'contanti e familiare');
  assert.ok(!A.rows[2].iss.some(x => x.g === 'err'), 'sanitaria documentata ok');
  assert.equal(A.mod.length, 1, 'modifica rispetto al precompilato');
  assert.equal(M.conservaFino(2026), '31/12/2032');
  console.log('Controllo fiscale: test superati');
}
{
  require('../app/js/modello.js');
  const items = [{ cat: 'spo', imp: 250, data: '2026-02-01', ben: 'Luca', tra: true }, { cat: 'san', imp: 900, data: '2026-02-01', tra: true }];
  const prof = { y: { 2026: { red: 30000, cu: { ritenute_irpef: 5000 } } } };
  const h = M.modello(items, prof, 2026);
  assert.ok(h.includes('BOZZA NON UFFICIALE') && h.includes('>16</b>'), 'facsimile con codice 16');
  const docs = [{ estr: { precompilato: { anno_redditi: 2026, quadro_c: { reddito_lavoro_dipendente: 30000, ritenute_irpef: 5000 }, oneri: [{ cat: 'san', imp: 700 }, { cat: 'spo', imp: 250 }] } } }];
  const D = M.modelloData(items, prof, 2026, docs);
  const diffs = D.sec.flatMap(s => s.rows).filter(r => r.cols.some(c => c.d)).map(r => r.code);
  assert.deepEqual(diffs, ['E1'], 'solo le sanitarie differiscono dal precompilato');
  console.log('Facsimile: test superati');
}

{ // immobili, deducibili, quadro D e F
  const F = M.fabbricati([{ uso: 1, rend: 1000 }, { uso: 3, rend: 1000, can: 6000, perc: 50 }, { uso: 3, rend: 500, can: 4800, ced: true }, { uso: 8, rend: 800, can: 5000, ata: true }, { uso: 2, rend: 600, stesso: true }]);
  near(F.irpef, 2850 + 3325 + 315, 'fabbricati: libero 95% canone, concordato -30%, a disposizione 50%');
  near(F.ced21, 4800, 'cedolare 21%');
  const d = M.deducibili({ e23: 2000, e24: 2000, e27: 4000, prevCU: 1905.18, e36: 9000 }, 50000);
  near(d.tot, 1549.37 + 1032.91 + (5164.57 - 1905.18) + 5000, 'limiti oneri deducibili');
  const base = { y: { 2025: { red: 40000, cu: { ritenute_irpef: 9000 } } } };
  const L0 = M.liquida([], base, 2025);
  const L1 = M.liquida([], { y: { 2025: { red: 40000, cu: { ritenute_irpef: 9000 }, accF24: 100, eccIrpef: 50, dOcc: 1000, ritD: 200, imm: [{ uso: 3, rend: 500, can: 4800, ced: true }] } } }, 2025);
  near(L1.rc, L0.rc + 1000, 'quadro D nel reddito, cedolare fuori');
  near(L1.cedImp, 1008, 'cedolare da immobili');
  assert.ok(Math.abs((L1.irpefSaldo) - (L1.netta - 9200 - 150)) < 0.01, 'acconti ed eccedenze sottratti');
  console.log('Immobili, deducibili, quadri D e F: test superati');
}
