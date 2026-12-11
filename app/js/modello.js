/* Facsimile del modello 730 per quadri e righi: bozza non ufficiale, da ricopiare nella precompilata o portare al CAF. */
window.M730 = window.M730 || {};
(function(M){
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const e2=v=>(Math.round((+v||0)*100)/100).toLocaleString('it-IT',{minimumFractionDigits:2,maximumFractionDigits:2});
const e0=v=>Math.round(+v||0).toLocaleString('it-IT');
const box=(lab,val)=>`<div class="bx"><span>${esc(lab)}</span><b>${esc(val)}</b></div>`;
M.modello=function(items,prof,y){
  const S=prof, yb={...S,...(((S.y||{})[y])||{})}, cu=yb.cu||{}, an=S.anag||{};
  const L=M.liquida(items,S,y), fam=S.fam||[];
  const its=items.filter(i=>(i.data||'').slice(0,4)===String(y)&&(i.tra||(M.C[i.cat]||{}).cash));
  // quadro E sezione I: un rigo per codice (e per persona dove il limite è individuale)
  const grp={};
  for(const i of its){const R=M.RIGO[i.cat];if(!R)continue;const c=M.C[i.cat];const k=i.cat+(c.per?'|'+(i.ben||'Io').trim().toLowerCase():'');(grp[k]=grp[k]||{R,c,ben:c.per?(i.ben||'Io'):'',imp:0}).imp+=(+i.imp||0)}
  const g=Object.values(grp);
  const e1=g.filter(x=>x.R.r==='E1'), e7=g.filter(x=>x.R.r==='E7'), e8=g.filter(x=>x.R.r==='E8-E10').sort((a,b)=>a.R.cod-b.R.cod);
  const ed=(S.edil||[]).map(e=>{const t=M.EDIL[e.tipo]||M.EDIL.altro,a=+e.anno||0,n=+e.rate||t.rate;return {e,t,a,n,rata:y-a+1,perc:(e.perc!==''&&e.perc!=null)?+e.perc:Math.round(t.perc(a,e.pc!==false)*100)}}).filter(x=>x.a&&y>=x.a&&y<x.a+x.n);
  const sez3=ed.filter(x=>['ristr','sism','barr','sup','altro'].includes(x.e.tipo)), mob=ed.filter(x=>x.e.tipo==='mob'), eco=ed.filter(x=>x.e.tipo==='eco');
  const tr=(cells)=>`<tr>${cells.map(c=>`<td${c&&c.n?' class="n"':''}>${esc(c&&c.v!==undefined?c.v:c)}</td>`).join('')}</tr>`;
  const N=v=>({v:e2(v),n:1});
  const sgn=v=>v>0.005?'debito '+e2(v):v<-0.005?'credito '+e2(-v):'0,00';
  return `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><title>Facsimile 730, redditi ${y}</title><style>
body{font:13px/1.45 system-ui,sans-serif;color:#14161a;margin:24px;position:relative}
.wm{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;font:700 90px/1 system-ui;color:rgba(154,59,18,.10);transform:rotate(-30deg);z-index:0}
.top{border:2px solid #9a3b12;color:#9a3b12;padding:8px 12px;font-weight:600;margin-bottom:16px}
h1{font:26px Georgia,serif;margin:0 0 4px}h2{font:600 15px system-ui;background:#0b5d63;color:#fff;padding:5px 8px;margin:22px 0 6px}h3{font:600 13px system-ui;margin:12px 0 4px;color:#0b5d63}
table{border-collapse:collapse;width:100%;position:relative;z-index:1}td,th{border:1px solid #9aa7aa;padding:4px 6px;text-align:left;vertical-align:top}th{background:#eef3f3;font-weight:600;font-size:12px}.n{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.bxs{display:flex;flex-wrap:wrap;gap:6px}.bx{border:1px solid #9aa7aa;padding:4px 8px;min-width:150px}.bx span{display:block;font-size:11px;color:#5b6168}.bx b{font-size:14px}
.note{font-size:12px;color:#5b6168}@media print{body{margin:10mm}h2{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style></head><body><div class="wm">BOZZA</div>
<div class="top">BOZZA NON UFFICIALE, NON VALIDA AI FINI FISCALI. Facsimile prodotto con l'app personale "Il mio 730" per ricopiare i dati nel 730 precompilato o per il CAF. Controlla ogni rigo con il modello e le istruzioni ufficiali.</div>
<h1>Modello 730/${y+1}, redditi ${y}</h1><p class="note">Generato il ${esc(new Date().toLocaleString('it-IT'))}. Importi in euro.</p>
<h2>Frontespizio: dati del contribuente</h2><div class="bxs">${box('Cognome e nome',an.nome||'')}${box('Codice fiscale',an.cf||'')}${box('Comune di residenza',an.comune||'')}${box('Sostituto d\'imposta',cu.datore||'')}</div>
<h2>Familiari a carico</h2><table><tr><th>Relazione</th><th>Nome</th><th>Età al 31/12</th><th>Mesi a carico</th><th>% detrazione</th><th>Disabilità</th></tr>${fam.map(f=>tr([(M.FAMCOD[f.tipo]||'')+(f.tipo==='figlio'&&f.disab?' / D':''),f.nome||'',f.eta??'',f.mesi??12,(f.perc||100)+'%',f.disab?'sì':''])).join('')||'<tr><td colspan="6">Nessun familiare a carico</td></tr>'}</table>
<p class="note">Codici: C coniuge, F figlio (F1 per il primo), D figlio con disabilità, G genitore o altro ascendente convivente.</p>
${(yb.ced21||yb.ced10)?`<h2>Quadro B: fabbricati in cedolare secca</h2><table><tr><th>Regime</th><th class="n">Canone annuo</th><th class="n">Imposta</th></tr>${yb.ced21?tr(['Cedolare 21%',N(yb.ced21),N(yb.ced21*.21)]):''}${yb.ced10?tr(['Cedolare 10% (canone concordato)',N(yb.ced10),N(yb.ced10*.10)]):''}</table>`:''}
<h2>Quadro C: redditi di lavoro dipendente</h2><table><tr><th>Rigo</th><th>Descrizione</th><th>Dalla CU</th><th class="n">Importo</th></tr>
${tr(['C1 col. 3','Reddito di lavoro dipendente (col. 1 tipologia: 2)','punto 1',N(yb.red)])}
${tr(['C5 col. 1','Giorni di lavoro dipendente','punto 6',{v:yb.gg??365,n:1}])}
${tr(['C9 col. 1','Ritenute IRPEF','punto 21',N(cu.ritenute_irpef)])}
${tr(['C9 col. 2','Ritenute addizionale regionale','punto 22',N(cu.addizionale_regionale)])}
${tr(['Addizionale comunale','Acconto e saldo trattenuti nell\'anno','punti 26 e 27',N(cu.addizionale_comunale)])}
${tr(['Addizionale comunale','Acconto per l\'anno successivo','punto 29',N(cu.acconto_comunale_succ)])}
${tr(['C14 col. 2','Trattamento integrativo erogato','punto 391',N(cu.ti_erogato)])}
</table><p class="note">Le colonne dei righi delle addizionali comunali seguono l'ordine dei punti della CU: verifica la posizione sul modello.</p>
${yb.altri?`<h2>Altri redditi</h2><table>${tr(['Altri redditi IRPEF (quadri B o D)',N(yb.altri)])}</table>`:''}
<h2>Quadro E, sezione I: spese che danno diritto a detrazione</h2><table><tr><th>Rigo</th><th>Codice</th><th>Spesa</th><th>Per chi</th><th class="n">Importo</th></tr>
${e1.map(x=>tr(['E1 col. 2','',x.R.d,'',N(x.imp)])).join('')}${e7.map(x=>tr(['E7','',x.R.d,'',N(x.imp)])).join('')}
${e8.map((x,i)=>tr([i<3?'E'+(8+i):'E8-E10 (rigo aggiuntivo)',x.R.cod,x.R.d,x.ben,N(x.imp)])).join('')}
${!(e1.length+e7.length+e8.length)?'<tr><td colspan="5">Nessuna spesa</td></tr>':''}</table>
<p class="note">Importi lordi: franchigie e limiti li applica il calcolo. Solo spese pagate con mezzi tracciabili, salvo farmaci e prestazioni SSN. Oltre tre righi E8-E10 si usa un modulo aggiuntivo.</p>
${yb.ded?`<h3>Sezione II: oneri deducibili</h3><table>${tr(['Oneri deducibili (es. previdenza complementare)',N(yb.ded)])}</table>`:''}
${sez3.length?`<h3>Sezione III A: recupero del patrimonio edilizio</h3><table><tr><th>Tipo</th><th>Anno spesa</th><th class="n">Spesa</th><th>N. rata</th><th>Rate</th><th>%</th></tr>${sez3.map(x=>tr([x.t.n+(x.e.des?', '+x.e.des:''),x.a,N(x.e.imp),x.rata,x.n,x.perc+'%'])).join('')}</table>`:''}
${mob.length?`<h3>Sezione III C: arredo degli immobili ristrutturati (bonus mobili)</h3><table><tr><th>Anno spesa</th><th class="n">Spesa</th><th>N. rata</th></tr>${mob.map(x=>tr([x.a,N(Math.min(+x.e.imp||0,x.t.lim||Infinity)),x.rata])).join('')}</table>`:''}
${eco.length?`<h3>Sezione IV: risparmio energetico</h3><table><tr><th>Anno spesa</th><th class="n">Spesa</th><th>N. rata</th><th>%</th></tr>${eco.map(x=>tr([x.a,N(x.e.imp),x.rata,x.perc+'%'])).join('')}</table>`:''}
<h2>Prospetto di liquidazione (730-3), stima</h2><table><tr><th>Voce</th><th class="n">Importo</th></tr>
${[['Reddito complessivo',L.rc],['Oneri deducibili',L.ded],['Reddito imponibile',L.base],['Imposta lorda',L.lorda],['Detrazioni per familiari a carico',L.dFam.tot],['Detrazioni per lavoro dipendente',L.dLav],['Detrazioni per oneri (sezione I) e bonus casa',L.oneri.det],['Altre detrazioni',L.altreDet],['Totale detrazioni',L.detTot],['Imposta netta',L.netta],['Ritenute',L.rit],['Addizionale regionale dovuta',L.regDov],['Addizionale regionale trattenuta',+cu.addizionale_regionale||0],['Addizionale comunale dovuta',L.comDov],['Addizionale comunale trattenuta',+cu.addizionale_comunale||0],['Trattamento integrativo spettante',L.ti],['Cedolare secca dovuta',L.cedImp]].map(([a,b])=>tr([a,N(b)])).join('')}
${tr(['Saldo IRPEF',{v:sgn(L.irpefSaldo),n:1}])}${tr(['Saldo addizionale regionale',{v:sgn(L.regSaldo),n:1}])}${tr(['Saldo addizionale comunale',{v:sgn(L.comSaldo),n:1}])}
${L.tiSaldo?tr(['Saldo trattamento integrativo',{v:sgn(L.tiSaldo),n:1}]):''}${L.cedImp?tr(['Saldo cedolare secca',{v:sgn(L.cedSaldo),n:1}]):''}
${tr(['Acconto IRPEF per l\'anno successivo',{v:e2(L.accIrpef)+(L.acc1?' (1ª rata '+e2(L.acc1)+', 2ª rata '+e2(L.acc2)+')':''),n:1}])}${tr(['Acconto addizionale comunale',N(L.accCom)])}${L.cedAccNext?tr(['Acconto cedolare secca',N(L.cedAccNext)]):''}
<tr><td><b>Risultato finale</b></td><td class="n"><b>${L.risultato<=0?'Rimborso '+e2(-L.risultato):'Da versare '+e2(L.risultato)}</b></td></tr></table>
${L.warns.length?`<h3>Avvertenze</h3><ul>${L.warns.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>`:''}
<p class="note">Rimborso o debito vengono di norma gestiti in busta paga dal sostituto d'imposta a partire da luglio. Documenti da conservare fino al ${esc(M.conservaFino(y))}.</p>
</body></html>`;
};
})(M730);
