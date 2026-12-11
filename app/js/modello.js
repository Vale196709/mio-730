/* Facsimile del modello 730 per quadri e righi: bozza non ufficiale, da ricopiare nella precompilata o portare al CAF.
   M.modelloData costruisce i contenuti; M.modello li rende in HTML, M.modelloPdf in PDF (jsPDF + autotable). */
window.M730 = window.M730 || {};
(function(M){
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const e2=v=>(Math.round((+v||0)*100)/100).toLocaleString('it-IT',{minimumFractionDigits:2,maximumFractionDigits:2});
const BANNER="BOZZA NON UFFICIALE, NON VALIDA AI FINI FISCALI. Facsimile prodotto con l'app personale \"Il mio 730\" per ricopiare i dati nel 730 precompilato o per il CAF. Controlla ogni rigo con il modello e le istruzioni ufficiali.";

/* Ogni sezione: {h: titolo, lvl: 2|3, head: [...], num: [indici colonne numeriche], rows: [[...]], note, boxes: [[etichetta, valore]]} */
M.modelloData=function(items,prof,y){
  const S=prof, yb={...S,...(((S.y||{})[y])||{})}, cu=yb.cu||{}, an=S.anag||{};
  const L=M.liquida(items,S,y), fam=S.fam||[];
  const its=items.filter(i=>(i.data||'').slice(0,4)===String(y)&&(i.tra||(M.C[i.cat]||{}).cash));
  const grp={};
  for(const i of its){const R=M.RIGO[i.cat];if(!R)continue;const c=M.C[i.cat];const k=i.cat+(c.per?'|'+(i.ben||'Io').trim().toLowerCase():'');(grp[k]=grp[k]||{R,c,ben:c.per?(i.ben||'Io'):'',imp:0}).imp+=(+i.imp||0)}
  const g=Object.values(grp);
  const e1=g.filter(x=>x.R.r==='E1'), e7=g.filter(x=>x.R.r==='E7'), e8=g.filter(x=>x.R.r==='E8-E10').sort((a,b)=>a.R.cod-b.R.cod);
  const ed=(S.edil||[]).map(e=>{const t=M.EDIL[e.tipo]||M.EDIL.altro,a=+e.anno||0,n=+e.rate||t.rate;return {e,t,a,n,rata:y-a+1,perc:(e.perc!==''&&e.perc!=null)?+e.perc:Math.round(t.perc(a,e.pc!==false)*100)}}).filter(x=>x.a&&y>=x.a&&y<x.a+x.n);
  const sez3=ed.filter(x=>['ristr','sism','barr','sup','altro'].includes(x.e.tipo)), mob=ed.filter(x=>x.e.tipo==='mob'), eco=ed.filter(x=>x.e.tipo==='eco');
  const sgn=v=>v>0.005?'debito '+e2(v):v<-0.005?'credito '+e2(-v):'0,00';
  const sec=[];
  sec.push({h:'Frontespizio: dati del contribuente',boxes:[['Cognome e nome',an.nome||''],['Codice fiscale',an.cf||''],['Comune di residenza',an.comune||''],["Sostituto d'imposta",cu.datore||'']]});
  sec.push({h:'Familiari a carico',head:['Relazione','Nome','Età al 31/12','Mesi a carico','% detrazione','Disabilità'],
    rows:fam.length?fam.map(f=>[(M.FAMCOD[f.tipo]||'')+(f.tipo==='figlio'&&f.disab?' / D':''),f.nome||'',f.eta??'',f.mesi??12,(f.perc||100)+'%',f.disab?'sì':'']):[['Nessun familiare a carico','','','','','']],
    note:'Codici: C coniuge, F figlio (F1 per il primo), D figlio con disabilità, G genitore o altro ascendente convivente.'});
  if(yb.ced21||yb.ced10)sec.push({h:'Quadro B: fabbricati in cedolare secca',head:['Regime','Canone annuo','Imposta'],num:[1,2],
    rows:[yb.ced21?['Cedolare 21%',e2(yb.ced21),e2(yb.ced21*.21)]:null,yb.ced10?['Cedolare 10% (canone concordato)',e2(yb.ced10),e2(yb.ced10*.10)]:null].filter(Boolean)});
  sec.push({h:'Quadro C: redditi di lavoro dipendente',head:['Rigo','Descrizione','Dalla CU','Importo'],num:[3],rows:[
    ['C1 col. 3','Reddito di lavoro dipendente (col. 1 tipologia: 2)','punto 1',e2(yb.red)],
    ['C5 col. 1','Giorni di lavoro dipendente','punto 6',String(yb.gg??365)],
    ['C9 col. 1','Ritenute IRPEF','punto 21',e2(cu.ritenute_irpef)],
    ['C9 col. 2','Ritenute addizionale regionale','punto 22',e2(cu.addizionale_regionale)],
    ['Add. comunale',"Acconto e saldo trattenuti nell'anno",'punti 26 e 27',e2(cu.addizionale_comunale)],
    ['Add. comunale',"Acconto per l'anno successivo",'punto 29',e2(cu.acconto_comunale_succ)],
    ['C14 col. 2','Trattamento integrativo erogato','punto 391',e2(cu.ti_erogato)]],
    note:"Le colonne dei righi delle addizionali comunali seguono l'ordine dei punti della CU: verifica la posizione sul modello."});
  if(yb.altri)sec.push({h:'Altri redditi',head:['Descrizione','Importo'],num:[1],rows:[['Altri redditi IRPEF (quadri B o D)',e2(yb.altri)]]});
  const er=[...e1.map(x=>['E1 col. 2','',x.R.d,'',e2(x.imp)]),...e7.map(x=>['E7','',x.R.d,'',e2(x.imp)]),...e8.map((x,i)=>[i<3?'E'+(8+i):'E8-E10 (agg.)',String(x.R.cod),x.R.d,x.ben,e2(x.imp)])];
  sec.push({h:'Quadro E, sezione I: spese che danno diritto a detrazione',head:['Rigo','Codice','Spesa','Per chi','Importo'],num:[4],rows:er.length?er:[['Nessuna spesa','','','','']],
    note:'Importi lordi: franchigie e limiti li applica il calcolo. Solo spese pagate con mezzi tracciabili, salvo farmaci e prestazioni SSN. Oltre tre righi E8-E10 si usa un modulo aggiuntivo.'});
  if(yb.ded)sec.push({h:'Sezione II: oneri deducibili',lvl:3,head:['Descrizione','Importo'],num:[1],rows:[['Oneri deducibili (es. previdenza complementare)',e2(yb.ded)]]});
  if(sez3.length)sec.push({h:'Sezione III A: recupero del patrimonio edilizio',lvl:3,head:['Tipo','Anno spesa','Spesa','N. rata','Rate','%'],num:[2],rows:sez3.map(x=>[x.t.n+(x.e.des?', '+x.e.des:''),String(x.a),e2(x.e.imp),String(x.rata),String(x.n),x.perc+'%'])});
  if(mob.length)sec.push({h:'Sezione III C: bonus mobili',lvl:3,head:['Anno spesa','Spesa','N. rata'],num:[1],rows:mob.map(x=>[String(x.a),e2(Math.min(+x.e.imp||0,x.t.lim||Infinity)),String(x.rata)])});
  if(eco.length)sec.push({h:'Sezione IV: risparmio energetico',lvl:3,head:['Anno spesa','Spesa','N. rata','%'],num:[1],rows:eco.map(x=>[String(x.a),e2(x.e.imp),String(x.rata),x.perc+'%'])});
  const lq=[['Reddito complessivo',L.rc],['Oneri deducibili',L.ded],['Reddito imponibile',L.base],['Imposta lorda',L.lorda],['Detrazioni per familiari a carico',L.dFam.tot],['Detrazioni per lavoro dipendente',L.dLav],['Detrazioni per oneri (sezione I) e bonus casa',L.oneri.det],['Altre detrazioni',L.altreDet],['Totale detrazioni',L.detTot],['Imposta netta',L.netta],['Ritenute',L.rit],['Addizionale regionale dovuta',L.regDov],['Addizionale regionale trattenuta',+cu.addizionale_regionale||0],['Addizionale comunale dovuta',L.comDov],['Addizionale comunale trattenuta',+cu.addizionale_comunale||0],['Trattamento integrativo spettante',L.ti],['Cedolare secca dovuta',L.cedImp]].map(([a,b])=>[a,e2(b)]);
  lq.push(['Saldo IRPEF',sgn(L.irpefSaldo)],['Saldo addizionale regionale',sgn(L.regSaldo)],['Saldo addizionale comunale',sgn(L.comSaldo)]);
  if(L.tiSaldo)lq.push(['Saldo trattamento integrativo',sgn(L.tiSaldo)]);
  if(L.cedImp)lq.push(['Saldo cedolare secca',sgn(L.cedSaldo)]);
  lq.push(["Acconto IRPEF per l'anno successivo",e2(L.accIrpef)+(L.acc1?' (1ª rata '+e2(L.acc1)+', 2ª rata '+e2(L.acc2)+')':'')],['Acconto addizionale comunale',e2(L.accCom)]);
  if(L.cedAccNext)lq.push(['Acconto cedolare secca',e2(L.cedAccNext)]);
  const fin=L.risultato<=0?'Rimborso '+e2(-L.risultato):'Da versare '+e2(L.risultato);
  sec.push({h:'Prospetto di liquidazione (730-3), stima',head:['Voce','Importo'],num:[1],rows:lq,total:['Risultato finale',fin]});
  if(L.warns.length)sec.push({h:'Avvertenze',lvl:3,list:L.warns});
  return {y,title:`Modello 730/${y+1}, redditi ${y}`,gen:'Generato il '+new Date().toLocaleString('it-IT')+'. Importi in euro.',banner:BANNER,sec,
    foot:`Rimborso o debito vengono di norma gestiti in busta paga dal sostituto d'imposta a partire da luglio. Documenti da conservare fino al ${M.conservaFino(y)}.`};
};

M.modello=function(items,prof,y){
  const D=M.modelloData(items,prof,y);
  const tbl=s=>`<table><tr>${s.head.map((h,i)=>`<th${(s.num||[]).includes(i)?' class="n"':''}>${esc(h)}</th>`).join('')}</tr>${s.rows.map(r=>`<tr>${r.map((c,i)=>`<td${(s.num||[]).includes(i)?' class="n"':''}>${esc(c)}</td>`).join('')}</tr>`).join('')}${s.total?`<tr><td><b>${esc(s.total[0])}</b></td><td class="n"><b>${esc(s.total[1])}</b></td></tr>`:''}</table>`;
  const body=D.sec.map(s=>{const h=s.lvl===3?`<h3>${esc(s.h)}</h3>`:`<h2>${esc(s.h)}</h2>`;
    if(s.boxes)return h+`<div class="bxs">${s.boxes.map(([a,b])=>`<div class="bx"><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('')}</div>`;
    if(s.list)return h+`<ul>${s.list.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>`;
    return h+tbl(s)+(s.note?`<p class="note">${esc(s.note)}</p>`:'')}).join('\n');
  return `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><title>Facsimile 730, redditi ${D.y}</title><style>
body{font:13px/1.45 system-ui,sans-serif;color:#14161a;margin:24px;position:relative}
.wm{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;font:700 90px/1 system-ui;color:rgba(154,59,18,.10);transform:rotate(-30deg);z-index:0}
.top{border:2px solid #9a3b12;color:#9a3b12;padding:8px 12px;font-weight:600;margin-bottom:16px}
h1{font:26px Georgia,serif;margin:0 0 4px}h2{font:600 15px system-ui;background:#0b5d63;color:#fff;padding:5px 8px;margin:22px 0 6px}h3{font:600 13px system-ui;margin:12px 0 4px;color:#0b5d63}
table{border-collapse:collapse;width:100%;position:relative;z-index:1}td,th{border:1px solid #9aa7aa;padding:4px 6px;text-align:left;vertical-align:top}th{background:#eef3f3;font-weight:600;font-size:12px}.n{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.bxs{display:flex;flex-wrap:wrap;gap:6px}.bx{border:1px solid #9aa7aa;padding:4px 8px;min-width:150px}.bx span{display:block;font-size:11px;color:#5b6168}.bx b{font-size:14px}
.note{font-size:12px;color:#5b6168}@media print{body{margin:10mm}h2{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style></head><body><div class="wm">BOZZA</div><div class="top">${esc(D.banner)}</div>
<h1>${esc(D.title)}</h1><p class="note">${esc(D.gen)}</p>
${body}
<p class="note">${esc(D.foot)}</p></body></html>`;
};

/* ---------- PDF ---------- */
let libP=null;
const addScript=src=>new Promise((ok,ko)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>ko(new Error('Impossibile caricare '+src));document.head.appendChild(s)});
M.pdfLib=()=>libP||(libP=addScript('js/vendor/jspdf.umd.min.js').then(()=>addScript('js/vendor/jspdf.plugin.autotable.min.js')).then(()=>window.jspdf.jsPDF));
/* jsPDF: data -> ArrayBuffer del PDF */
M.modelloPdf=function(jsPDF,items,prof,y){
  const D=M.modelloData(items,prof,y);
  const doc=new jsPDF({unit:'mm',format:'a4'});
  const W=doc.internal.pageSize.getWidth(), H=doc.internal.pageSize.getHeight(), mx=14;
  const TEAL=[11,93,99], RUST=[154,59,18], INK=[20,22,26], MUT=[91,97,104];
  let yy=16;
  const need=h=>{if(yy+h>H-16){doc.addPage();yy=16}};
  const para=(t,size,color,style)=>{doc.setFont('helvetica',style||'normal');doc.setFontSize(size);doc.setTextColor(...color);const lines=doc.splitTextToSize(t,W-2*mx);need(lines.length*size*.42+2);doc.text(lines,mx,yy);yy+=lines.length*size*.42+2};
  // banner
  doc.setDrawColor(...RUST);doc.setLineWidth(.6);doc.setFont('helvetica','bold');doc.setFontSize(9);
  const bl=doc.splitTextToSize(D.banner,W-2*mx-6);doc.rect(mx,yy-4,W-2*mx,bl.length*3.9+4);doc.setTextColor(...RUST);doc.text(bl,mx+3,yy+.5);yy+=bl.length*3.9+6;
  doc.setFont('times','normal');doc.setFontSize(20);doc.setTextColor(...INK);doc.text(D.title,mx,yy+2);yy+=8;
  para(D.gen,8.5,MUT);
  for(const s of D.sec){
    need(14);
    if(s.lvl===3){yy+=2;doc.setFont('helvetica','bold');doc.setFontSize(10.5);doc.setTextColor(...TEAL);doc.text(s.h,mx,yy);yy+=4}
    else{yy+=3;doc.setFillColor(...TEAL);doc.rect(mx,yy-4.5,W-2*mx,7,'F');doc.setFont('helvetica','bold');doc.setFontSize(11);doc.setTextColor(255,255,255);doc.text(s.h,mx+2,yy);yy+=5}
    if(s.boxes){const bw=(W-2*mx-6)/2;s.boxes.forEach(([a,b],i)=>{const x=mx+(i%2)*(bw+6);if(i%2===0&&i)yy+=13;need(13);doc.setDrawColor(154,167,170);doc.setLineWidth(.2);doc.rect(x,yy,bw,11);doc.setFont('helvetica','normal');doc.setFontSize(7.5);doc.setTextColor(...MUT);doc.text(a,x+2,yy+3.8);doc.setFont('helvetica','bold');doc.setFontSize(10);doc.setTextColor(...INK);doc.text(String(b||''),x+2,yy+8.6)});yy+=15;continue}
    if(s.list){for(const w of s.list)para('• '+w,9,INK);continue}
    const body=s.rows.map(r=>r.map(String));
    if(s.total)body.push([s.total[0],s.total[1]]);
    const colStyles={};(s.num||[]).forEach(i=>colStyles[i]={halign:'right'});
    doc.autoTable({startY:yy,head:[s.head],body,margin:{left:mx,right:mx},theme:'grid',
      styles:{font:'helvetica',fontSize:8.5,cellPadding:1.6,textColor:INK,lineColor:[154,167,170],lineWidth:.15},
      headStyles:{fillColor:[238,243,243],textColor:INK,fontStyle:'bold'},columnStyles:colStyles,
      didParseCell:d=>{if(s.total&&d.section==='body'&&d.row.index===body.length-1)d.cell.styles.fontStyle='bold';if(d.section==='head'&&(s.num||[]).includes(d.column.index))d.cell.styles.halign='right'}});
    yy=doc.lastAutoTable.finalY+4.5;
    if(s.note)para(s.note,7.5,MUT);
  }
  yy+=2;para(D.foot,8,MUT);
  // filigrana e numero di pagina su ogni pagina
  const n=doc.getNumberOfPages();
  for(let p=1;p<=n;p++){doc.setPage(p);
    if(doc.GState){doc.saveGraphicsState();doc.setGState(new doc.GState({opacity:.09}))}
    doc.setFont('helvetica','bold');doc.setFontSize(110);doc.setTextColor(...RUST);doc.text('BOZZA',W/2,H/2,{align:'center',angle:30,baseline:'middle'});
    if(doc.GState)doc.restoreGraphicsState();
    doc.setFont('helvetica','normal');doc.setFontSize(7.5);doc.setTextColor(...MUT);doc.text('Bozza non ufficiale · '+D.title+' · pagina '+p+' di '+n,W/2,H-8,{align:'center'})}
  return doc.output('arraybuffer');
};
})(M730);
