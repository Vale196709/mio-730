/* Motore di calcolo: funzioni pure, senza DOM, testabili a parte. */
window.M730 = window.M730 || {};
(function(M){
M.irpef = function(r,y){const sc=M.IRPEF[y>=2026?2026:2025];let t=0,prev=0;for(const [lim,a] of sc){if(r>prev)t+=(Math.min(r,lim)-prev)*a;prev=lim}return t};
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
    return {c,spent,amm,nt,det:0,n:list.length};
  });
  const warns=[];
  if(r>75000&&y>=2025){
    const base=r>100000?8000:14000;const fig=+prof.fig||0;
    const k=prof.dis||fig>=3?1:fig===2?.85:fig===1?.7:.5;const lim=base*k;
    const inT=rows.filter(x=>!(x.c.exT||(x.c.mut&&prof.mpre!==false)));
    const tot=inT.reduce((a,x)=>a+x.amm,0);
    if(tot>lim){const f=lim/tot;inT.forEach(x=>x.amm*=f);warns.push('Reddito oltre 75.000 €: le spese soggette al tetto sono ridotte a '+eur(lim)+' ('+M.eur0(base)+' × '+k+').')}
  }
  rows.forEach(x=>x.det=x.amm*.19);
  if(r>120000){const f=Math.max(0,(240000-r)/120000);rows.filter(x=>!x.c.exR).forEach(x=>x.det*=f);warns.push('Reddito oltre 120.000 €: detrazioni ridotte al '+Math.round(f*100)+'% (escluse sanitarie e mutuo).')}
  if(y>=2026&&r>200000){let cut=440;for(const x of rows.filter(x=>x.c.k!=='san')){const t=Math.min(cut,x.det);x.det-=t;cut-=t}warns.push('Reddito oltre 200.000 €: detrazioni al 19% ridotte di 440 € (escluse sanitarie).')}
  rows.forEach(x=>{if(x.nt>0)warns.push(x.c.n+': '+eur(x.nt)+' pagati senza mezzo tracciabile, esclusi dal calcolo.')});
  const det=rows.reduce((a,x)=>a+x.det,0);
  const cap=Math.max(0,M.irpef(r,y)-M.detLav(r,prof.gg));
  return {y,r,rows,det,cap,rim:r?Math.min(det,cap):det,warns,its};
};
})(M730);
