/* Motore di calcolo: funzioni pure, senza DOM, testabili a parte. */
window.M730 = window.M730 || {};
(function(M){
M.irpef = function(r,y){const sc=M.IRPEF[y>=2026?2026:2025];let t=0,prev=0;for(const [lim,a] of sc){if(r>prev)t+=(Math.min(r,lim)-prev)*a;prev=lim}return t};
M.detLav13 = function(r,gg){let d=0;if(r<=15000)d=1955;else if(r<=28000)d=1910+1190*(28000-r)/13000;else if(r<=50000)d=1910*(50000-r)/22000;if(r>25000&&r<=35000)d+=65;return d*Math.min(gg||365,365)/365};
M.detLav = function(r,gg){let d=0;if(r<=15000)d=1955;else if(r<=28000)d=1910+1190*(28000-r)/13000;else if(r<=50000)d=1910*(50000-r)/22000;if(r>25000&&r<=35000)d+=65;d=d*Math.min(gg||365,365)/365;
  let u=0;if(r>20000&&r<=32000)u=1000;else if(r>32000&&r<40000)u=1000*(40000-r)/8000;return d+u};
const eur=v=>(Math.round(v*100)/100).toLocaleString('it-IT',{minimumFractionDigits:2,maximumFractionDigits:2})+' €';
M.eur=eur;M.eur0=v=>Math.round(v).toLocaleString('it-IT')+' €';
/* items: spese; prof: profilo; y: anno */
M.compute = function(items,prof,y){
  const r=+prof.red||0, C=M.C;
  const its=items.filter(i=>(i.data||'').slice(0,4)===String(y));
  const rows=M.CATS.map(c=>{
    const list=its.filter(i=>i.cat===c.k);
    const spent=list.reduce((a,i)=>a+(+i.imp||0),0);
    const ok=list.filter(i=>i.tra||c.cash);
    const nt=spent-ok.reduce((a,i)=>a+(+i.imp||0),0);
    let amm;
    if(c.per){const by={};for(const i of ok){const p=(i.ben||'Io').trim().toLowerCase()||'io';by[p]=(by[p]||0)+(+i.imp||0)}amm=Object.values(by).reduce((a,v)=>a+Math.min(v,c.cap),0)}
    else{amm=ok.reduce((a,i)=>a+(+i.imp||0),0);if(c.cap)amm=Math.min(amm,c.cap)}
    if(c.fr)amm=Math.max(0,amm-c.fr);
    if(c.min&&amm<c.min)amm=0;
    return {c,spent,amm,nt,det:0,n:list.length};
  });
  // bonus casa: rata dell'anno, nel tetto solo per spese dal 2025
  for(const e of (prof.edil||[])){const t=M.EDIL[e.tipo]||M.EDIL.altro;const a=+e.anno||0,n=+e.rate||t.rate;if(!(a&&y>=a&&y<a+n))continue;
    const imp=t.lim?Math.min(+e.imp||0,t.lim):(+e.imp||0);const perc=(e.perc!==''&&e.perc!=null)?(+e.perc)/100:t.perc(a,e.pc!==false);
    rows.push({c:{k:'edil',n:t.n+(e.des?' ('+e.des+')':'')+', rata '+(y-a+1)+'/'+n,exT:a<2025,exR:true,perc,edil:true,anno:a},spent:imp/n,amm:imp/n,nt:0,det:0,n:1,ed:e})}
  const warns=[];
  if(r>75000&&y>=2025){
    const base=r>100000?8000:14000;const fig=+prof.fig||0;
    const k=prof.dis||fig>=3?1:fig===2?.85:fig===1?.7:.5;const lim=base*k;
    const inT=rows.filter(x=>!(x.c.exT||(x.c.mut&&prof.mpre!==false)));
    const tot=inT.reduce((a,x)=>a+x.amm,0);
    if(tot>lim){const f=lim/tot;inT.forEach(x=>x.amm*=f);warns.push('Reddito oltre 75.000 €: le spese soggette al tetto sono ridotte a '+eur(lim)+' ('+M.eur0(base)+' × '+k+').')}
  }
  rows.forEach(x=>x.det=x.amm*(x.c.perc||.19));
  if(r>120000){const f=Math.max(0,(240000-r)/120000);rows.filter(x=>!x.c.exR).forEach(x=>x.det*=f);warns.push('Reddito oltre 120.000 €: detrazioni ridotte al '+Math.round(f*100)+'% (escluse sanitarie e mutuo).')}
  if(y>=2026&&r>200000){let cut=440;for(const x of rows.filter(x=>x.c.k!=='san'&&!x.c.perc)){const t=Math.min(cut,x.det);x.det-=t;cut-=t}warns.push('Reddito oltre 200.000 €: detrazioni al 19% ridotte di 440 € (escluse sanitarie).')}
  rows.forEach(x=>{if(x.nt>0)warns.push(x.c.n+': '+eur(x.nt)+' pagati senza mezzo tracciabile, esclusi dal calcolo.')});
  const det=rows.reduce((a,x)=>a+x.det,0);
  const cap=Math.max(0,M.irpef(r,y)-M.detLav(r,prof.gg));
  return {y,r,rows,det,cap,rim:r?Math.min(det,cap):det,warns,its};
};
})(M730);

/* ---------- Liquidazione completa (prospetto tipo 730-3) ---------- */
(function(M){
const mc=(m)=>Math.min(12,Math.max(0,m==null||m===''?12:+m))/12;
/* Detrazioni per familiari a carico (art. 12 TUIR, regole dal 2025) */
M.detFam=function(r,fam){
  const out={coniuge:0,figli:0,altri:0,note:[]};
  const figliDet=fam.filter(f=>f.tipo==='figlio'&&((+f.eta>=21&&+f.eta<=29)||(f.disab&&+f.eta>=21)));
  for(const f of fam){
    const q=mc(f.mesi);
    if(f.tipo==='coniuge'){let d=0;
      if(r<=15000)d=800-110*r/15000;
      else if(r<=40000){d=690;if(r>29000&&r<=29200)d+=10;else if(r>29200&&r<=34700)d+=20;else if(r>34700&&r<=35000)d+=30;else if(r>35000&&r<=35100)d+=20;else if(r>35100&&r<=35200)d+=10}
      else if(r<=80000)d=690*(80000-r)/40000;
      out.coniuge+=Math.max(0,d)*q}
    else if(f.tipo==='altro'){out.altri+=Math.max(0,750*(80000-r)/80000)*q*(+f.perc||100)/100}
  }
  if(figliDet.length){const lim=95000+15000*(figliDet.length-1);const k=Math.max(0,(lim-r)/lim);
    for(const f of figliDet)out.figli+=950*k*mc(f.mesi)*(+f.perc||100)/100}
  const piccoli=fam.filter(f=>f.tipo==='figlio'&&!figliDet.includes(f));
  if(piccoli.length)out.note.push(piccoli.length+(piccoli.length===1?' figlio':' figli')+' sotto i 21 anni o dai 30 in su: nessuna detrazione (c\'è l\'assegno unico), ma resta a carico per spese e tetto.');
  out.tot=out.coniuge+out.figli+out.altri;return out;
};
/* Addizionale regionale a scaglioni: [[fino a, aliquota %], ...] */
M.addReg=function(base,sc,o){o=o||{};
  if(o.flatFino&&base<=o.flatFino){const first=(sc||[]).find(s=>+s[1]>0);return first?base*(+first[1])/100:0}
  let t=0,prev=0;const list=(sc||[]).filter(s=>+s[1]>0).map(s=>[s[0]===''||s[0]==null?Infinity:+s[0],+s[1]]).sort((a,b)=>a[0]-b[0]);
  for(const [lim,a] of list){if(base>prev)t+=(Math.min(base,lim)-prev)*a/100;prev=lim}
  if(o.detr&&base>o.detr[0]&&base<=o.detr[1])t-=o.detr[2];return Math.max(0,t)};
M.addCom=function(base,aliq,esenz){if(!(+aliq>0))return 0;if(+esenz>0&&base<=+esenz)return 0;return base*(+aliq)/100};
M.YK=['red','gg','altri','ded','altreDet','cu','ced21','ced10','cedAcc'];
M.liquida=function(items,prof,y){
  prof={...prof,...(((prof.y||{})[y])||{})};
  const fam=prof.fam||[];
  const p={...prof,fig:fam.length?fam.filter(f=>f.tipo==='figlio').length:(+prof.fig||0),dis:prof.dis||fam.some(f=>f.tipo==='figlio'&&f.disab)};
  const redLav=+prof.red||0, altri=+prof.altri||0, ded=+prof.ded||0;
  const rc=redLav+altri;                       // reddito complessivo
  const ced21=+prof.ced21||0, ced10=+prof.ced10||0;
  const rcDet=rc+ced21+ced10;                  // i canoni in cedolare contano per le soglie delle detrazioni
  const base=Math.max(0,rc-ded);               // imponibile
  const oneri=M.compute(items,{...p,red:rcDet},y);
  const lorda=M.irpef(base,y);
  const dLav=redLav>0?M.detLav(rcDet,prof.gg):0;
  const dFam=M.detFam(rcDet,fam);
  const altreDet=+prof.altreDet||0;            // es. rate bonus edilizi
  const detTot=dLav+dFam.tot+oneri.det+altreDet;
  const netta=Math.max(0,lorda-detTot);
  const perse=Math.max(0,detTot-lorda);
  const cu=prof.cu||{};
  // trattamento integrativo (art. 1 DL 3/2020)
  let ti=0;const gg=Math.min(+prof.gg||365,365);
  if(redLav>0&&rcDet<=15000){if(lorda>M.detLav13(rcDet,gg)-75*gg/365)ti=1200*gg/365}
  else if(redLav>0&&rcDet<=28000){const mut21=prof.mut2021?(oneri.rows.find(x=>x.c.k==='mut')||{det:0}).det:0;
    const ed21=oneri.rows.filter(x=>x.c.edil&&x.c.anno<=2021).reduce((a,x)=>a+x.det,0);
    const sum=M.detLav13(rcDet,gg)+dFam.tot+mut21+ed21;if(sum>lorda)ti=Math.min(1200,sum-lorda)}
  const tiErog=+cu.ti_erogato||0, tiSaldo=tiErog-ti; // >0 da restituire, <0 a credito
  // cedolare secca
  const cedImp=ced21*.21+ced10*.10, cedAcc=+prof.cedAcc||0, cedSaldo=cedImp-cedAcc, cedAccNext=cedImp>51.65?cedImp:0;
  const rit=+cu.ritenute_irpef||0;
  const irpefSaldo=netta-rit;                  // >0 debito, <0 credito
  const dovuteAdd=netta>0;                     // addizionali dovute solo se c'è IRPEF netta
  const ad0=prof.add||{}, pk=ad0.preset===undefined?(prof.defPreset||''):ad0.preset, pr=pk&&M.ADD_PRESETS&&M.ADD_PRESETS[pk];
  const pY=pr&&(pr[y]||pr[Math.max(...Object.keys(pr).filter(k=>/^\d+$/.test(k)).map(Number))]);
  const pN=pr&&(pr[y+1]||pY);
  const ad=pY?{...pY,comNext:pN.com}:ad0;
  const regDov=dovuteAdd?M.addReg(base,ad.reg,ad):0;
  const comDov=dovuteAdd?M.addCom(base,ad.com,ad.esenz):0;
  const regSaldo=regDov-(+cu.addizionale_regionale||0);
  const comSaldo=comDov-(+cu.addizionale_comunale||0);
  // acconti per l'anno successivo
  const accIrpef=irpefSaldo>51.65?irpefSaldo:0;
  const accComTot=dovuteAdd?M.addCom(base,ad.comNext||ad.com,ad.esenz)*.3:0;
  const accCom=Math.max(0,accComTot-(+cu.acconto_comunale_succ||0));
  const acc1=accIrpef>257.52?accIrpef*.4:0, acc2=accIrpef-acc1;
  const risultato=irpefSaldo+tiSaldo+regSaldo+comSaldo+accIrpef+accCom+cedSaldo+cedAccNext; // >0 da pagare, <0 rimborso
  const warns=[...oneri.warns,...dFam.note];
  if(perse>0.5)warns.push('Detrazioni oltre l\'imposta: '+M.eur(perse)+' non possono essere recuperati (incapienza).');
  if(!rit&&redLav)warns.push('Mancano le ritenute IRPEF della CU (punto 21): senza di esse il risultato non è attendibile.');
  if(pY&&pY.nota)warns.push(pY.nota);
  if(!(ad.reg||[]).some(s=>+s[1]>0)&&dovuteAdd)warns.push('Imposta l\'aliquota dell\'addizionale regionale della tua regione.');
  if(tiSaldo>0.5)warns.push('Trattamento integrativo ricevuto in busta paga non spettante: '+M.eur(tiSaldo)+' da restituire.');
  return {y,rc,rcDet,ti,tiErog,tiSaldo,cedImp,cedAcc,cedSaldo,cedAccNext,base,ded,lorda,dLav,dFam,oneri,altreDet,detTot,netta,perse,rit,irpefSaldo,regDov,comDov,regSaldo,comSaldo,accIrpef,acc1,acc2,accCom,risultato,warns,cu};
};
})(M730);

/* ---------- Controllo fiscale: anomalie e solidità della documentazione ---------- */
(function(M){
M.conservaFino=y=>'31/12/'+(+y+6); // presentazione nell'anno y+1, conservazione fino al 31/12 del quinto anno successivo
M.audit=function(items,prof,y){
  const its=items.filter(i=>(i.data||'').slice(0,4)===String(y));
  const fam=prof.fam||[], names=fam.map(f=>(f.nome||'').trim().toLowerCase()).filter(Boolean);
  const pre=((prof.pre||{})[y])||{};
  const out=[];let tot=0,ok=0;
  const seen={};
  for(const i of its){const c=M.C[i.cat];if(!c)continue;const iss=[];const imp=+i.imp||0;
    if(!i.tra&&!c.cash)iss.push({g:'err',t:'Pagata in contanti: non detraibile, è esclusa dal calcolo.'});
    if(!i.docId&&!i.cons)iss.push({g:'err',t:'Manca il documento: caricalo o segna che conservi l\'originale.'});
    if(i.tra&&!c.cash&&!i.prova)iss.push({g:'warn',t:'Conserva la prova del pagamento (ricevuta POS, estratto conto o bonifico).'});
    else if(i.tra&&c.cash&&!i.prova&&i.cat==='san')iss.push({g:'info',t:'Per le prestazioni sanitarie private serve la prova del pagamento tracciabile; non per farmaci e ticket SSN.'});
    const ben=(i.ben||'').trim().toLowerCase();
    if(ben&&ben!=='io'&&!/^rigo /.test(ben)&&fam.length&&!names.includes(ben))iss.push({g:'warn',t:'"'+i.ben+'" non risulta tra i familiari a carico: la spesa per un familiare non a carico in genere non è detraibile.'});
    if(i.cat==='spo'){const f=fam.find(f=>(f.nome||'').trim().toLowerCase()===ben);if(f&&f.eta!=null&&f.eta!==''&&(+f.eta<5||+f.eta>18))iss.push({g:'err',t:'Lo sport è detraibile solo per ragazzi tra 5 e 18 anni.'})}
    const key=i.cat+'|'+imp.toFixed(2)+'|'+i.data;if(seen[key])iss.push({g:'warn',t:'Possibile doppione: stessa categoria, data e importo di un\'altra spesa.'});seen[key]=1;
    if(c.min&&imp<c.min)iss.push({g:'info',t:'Sotto l\'importo minimo di '+c.min+' €.'});
    tot+=imp;if(!iss.some(x=>x.g==='err'))ok+=imp;
    out.push({i,c,iss});
  }
  // voci diverse dal precompilato
  const mod=[];
  for(const c of M.CATS){const v=pre[c.k];if(v===undefined||v==='')continue;const mine=its.filter(i=>i.cat===c.k).reduce((a,i)=>a+(+i.imp||0),0);if(Math.abs(mine-(+v))>0.5)mine>+v?mod.push({c,mine,pre:+v,d:mine-(+v)}):mod.push({c,mine,pre:+v,d:mine-(+v)})}
  for(const e of (prof.edil||[]))if(!e.docId&&!e.cons)out.push({i:{id:'edil',des:(M.EDIL[e.tipo]||M.EDIL.altro).n+(e.des?' '+e.des:''),imp:e.imp,data:String(e.anno||'')},c:{k:'edil',n:'Bonus casa'},iss:[{g:'warn',t:'Conserva fatture, bonifici parlanti e titoli edilizi per tutta la durata delle rate e i 5 anni successivi.'}],ed:e});
  const score=tot?Math.round(ok/tot*100):100;
  return {its,rows:out,mod,score,tot,ok,err:out.filter(r=>r.iss.some(x=>x.g==='err')).length,warn:out.filter(r=>r.iss.some(x=>x.g==='warn')).length};
};
})(M730);
