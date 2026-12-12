/* Facsimile del modello 730 con la struttura a righi e colonne numerate del modello ufficiale.
   Bozza non ufficiale (filigrana BOZZA, nessun logo). Se c'è un 730 precompilato importato per l'anno,
   i valori da aggiungere o cambiare rispetto al precompilato sono in rosso e grassetto.
   M.modelloData costruisce il modello; M.modello lo rende in HTML, M.modelloPdf in PDF (jsPDF + autotable). */
window.M730 = window.M730 || {};
(function(M){
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nz=v=>v!==null&&v!==undefined&&v!==''&&isFinite(+v)&&Math.abs(+v)>0.004;
const e2=v=>nz(v)?(Math.round(+v*100)/100).toLocaleString('it-IT',{minimumFractionDigits:2,maximumFractionDigits:2}):'';
const fmt=v=>(Math.round((+v||0)*100)/100).toLocaleString('it-IT',{minimumFractionDigits:2,maximumFractionDigits:2});
const BANNER="BOZZA NON UFFICIALE, NON VALIDA AI FINI FISCALI. Facsimile con la struttura del modello 730, prodotto dall'app personale \"Il mio 730\" per ricopiare i dati nel 730 precompilato o per il CAF. Controlla ogni rigo con il modello e le istruzioni ufficiali.";

/* Una casella: {n: numero colonna, l: etichetta, v: valore, num: importo, w: larghezza relativa, d: diverso dal precompilato, pre: valore del precompilato} */
const col=(n,l,v,o)=>({n,l,v:v??'',num:!!(o&&o.num),w:(o&&o.w)||1,pre:o&&o.pre,d:!!(o&&o.d)});
/* diverso se differisce di oltre 50 centesimi dal precompilato (o se il precompilato non lo ha) */
const cmp=(mine,pre,has)=>{if(!has)return {};const a=+mine||0,b=(pre===null||pre===undefined||pre==='')?0:+pre||0;return Math.abs(a-b)>0.5?{d:true,pre:e2(b)||'vuoto'}:{}};

M.modelloData=function(items,prof,y,docs){
  const S=prof, yb={...S,...(((S.y||{})[y])||{})}, cu=yb.cu||{}, an=S.anag||{};
  const L=M.liquida(items,S,y), fam=S.fam||[];
  const pd=(docs||[]).filter(d=>d.estr&&d.estr.precompilato&&+(d.estr.precompilato.anno_redditi||d.estr.anno)===+y).sort((a,b)=>(b.ts||0)-(a.ts||0))[0];
  const P=pd?pd.estr.precompilato:null, has=!!P, Pc=(P&&P.quadro_c)||{};
  const its=items.filter(i=>(i.data||'').slice(0,4)===String(y)&&(i.tra||(M.C[i.cat]||{}).cash));
  const grp={};
  for(const i of its){const R=M.RIGO[i.cat];if(!R)continue;const c=M.C[i.cat];const k=i.cat+(c.per?'|'+(i.ben||'Io').trim().toLowerCase():'');(grp[k]=grp[k]||{cat:i.cat,R,c,ben:c.per?(i.ben||'Io'):'',imp:0}).imp+=(+i.imp||0)}
  const g=Object.values(grp);
  const preCat={};for(const o of ((P&&P.oneri)||[]))if(M.C[o.cat])preCat[o.cat]=(preCat[o.cat]||0)+(+o.imp||0);
  const myCat={};for(const x of g)myCat[x.cat]=(myCat[x.cat]||0)+x.imp;
  const catO=k=>has&&Math.abs((myCat[k]||0)-(preCat[k]||0))>0.5?{d:true,pre:e2(preCat[k])||'vuoto'}:{};
  const sec=[];
  sec.push({h:'Frontespizio: dati del contribuente',rows:[
    {code:'',label:'Contribuente',cols:[col('','Codice fiscale',an.cf||'',{w:1.2}),col('','Cognome e nome',an.nome||'',{w:1.6}),col('','Comune di residenza',an.comune||'',{w:1.2})]},
    {code:'',label:'Dichiarazione',cols:[col('','Tipo',has?'730 precompilato':'730'),col('',"Sostituto d'imposta che effettua il conguaglio",cu.datore||'',{w:2.4})]}]});
  let primo=true;const pf=(P&&P.familiari)||[];
  const famRows=fam.map((f,i)=>{let rel=f.tipo==='coniuge'?'C':f.tipo==='altro'?'G':(primo?(primo=false,'F1'):'F');if(f.tipo==='figlio'&&f.disab)rel='D';
    const first=String(f.nome||'').toLowerCase().split(' ')[0];
    const inPre=!has||pf.some(p=>p.tipo===f.tipo&&(!p.nome||!first||String(p.nome).toLowerCase().includes(first)));
    const o=inPre?{}:{d:true,pre:'assente'};
    return {code:String(i+1),label:'',cols:[col(1,'Relazione',rel,o),col(2,'Codice fiscale / nome',f.nome||'',{w:1.8,...o}),col(3,'Mesi a carico',String(f.mesi??12),o),col(4,'Percentuale',(f.perc||100)+'%',o),col('','Età al 31/12',f.eta??'')]}});
  sec.push({h:'Prospetto dei familiari a carico',rows:famRows.length?famRows:[{code:'',label:'Nessun familiare a carico',cols:[]}],
    note:'C coniuge, F1 primo figlio, F altro figlio, D figlio con disabilità, G genitore o altro ascendente convivente. Per ogni familiare serve il codice fiscale.'});
  const vuoto=(code,label,cols)=>({code,label,cols:cols.map(([n,l,w])=>col(n,l,'',{w:w||1}))});
  sec.push({h:'Quadro A: redditi dei terreni',rows:[vuoto('A1','Terreno',[[1,'Reddito dominicale'],[2,'Titolo'],[3,'Reddito agrario'],[4,'Giorni'],[5,'Possesso %']])],note:'Nessun terreno registrato nell\'app.'});
  const altriB=nz(yb.altri)?{code:'',label:'Altri redditi IRPEF inseriti come totale (fabbricati e quadro D)',cols:[col('','Importo',e2(yb.altri),{num:1,...cmp(yb.altri,P&&P.altri_redditi,has)})]}:null;
  const imm=yb.imm||[];
  const immRows=imm.slice(0,6).map((x,i)=>{const u=+x.uso||1,aff=u===3||u===8;return {code:'B'+(i+1),label:(x.des||'')+(x.ced?' (cedolare secca)':''),cols:[col(1,'Rendita catastale',e2(x.rend),{num:1}),col(2,'Utilizzo',String(u)),col(3,'Giorni',String(x.gg||365)),col(4,'Possesso %',String(x.perc===''||x.perc==null?100:x.perc)),col(6,'Canone di locazione',aff?e2(x.can):'',{num:1,w:1.3}),col(9,'Codice comune',x.com||''),col(11,'Cedolare secca',x.ced?'X':'')]}});
  if(immRows.length){sec.push({h:'Quadro B: redditi dei fabbricati e altri dati',rows:[...immRows,altriB,nz(yb.ced21)||nz(yb.ced10)?{code:'',label:'Canoni in cedolare inseriti come totale',cols:[col('','Canoni al 21%',e2(yb.ced21),{num:1}),col('','Canoni al 10%',e2(yb.ced10),{num:1})]}:null].filter(Boolean),
    note:'Utilizzo: 1 abitazione principale, 2 a disposizione, 3 locazione a canone libero, 8 canone concordato, 9 altri casi. Colonne da verificare sul modello ufficiale; per i contratti in cedolare servono anche gli estremi di registrazione.'})}
  else if(!(nz(yb.ced21)||nz(yb.ced10)))sec.push({h:'Quadro B: redditi dei fabbricati e altri dati',rows:[vuoto('B1','Fabbricato',[[1,'Rendita catastale'],[2,'Utilizzo'],[3,'Giorni'],[4,'Possesso %'],[6,'Canone di locazione',1.3]]),altriB].filter(Boolean),
    note:'Per ogni immobile il modello chiede rendita, utilizzo, giorni, possesso e, se affittato, canone e dati del contratto. L\'abitazione principale non produce reddito ma va indicata.'});
  else if(nz(yb.ced21)||nz(yb.ced10)){const pc=(P&&P.cedolare)||{};
    sec.push({h:'Quadro B: redditi dei fabbricati (cedolare secca)',rows:[
      nz(yb.ced21)?{code:'B1',label:'Canone libero',cols:[col('','Canone di locazione',e2(yb.ced21),{num:1,...cmp(yb.ced21,pc.canoni_21,has)}),col('','Cedolare secca','21%')]}:null,
      nz(yb.ced10)?{code:'B2',label:'Canone concordato',cols:[col('','Canone di locazione',e2(yb.ced10),{num:1,...cmp(yb.ced10,pc.canoni_10,has)}),col('','Cedolare secca','10%')]}:null,altriB].filter(Boolean),
      note:'Per ogni immobile il modello chiede anche rendita, utilizzo, giorni, possesso e dati del contratto.'})}
  const legacyCom=!nz(cu.add_com_acc)&&!nz(cu.add_com_saldo)&&nz(cu.addizionale_comunale);
  const ggO=has&&nz(Pc.giorni_lavoro)&&+Pc.giorni_lavoro!==+(yb.gg??365)?{d:true,pre:String(Pc.giorni_lavoro)}:{};
  sec.push({h:'Quadro C: redditi di lavoro dipendente e assimilati',sub:'Sezione I: redditi di lavoro dipendente e di pensione',rows:[
    {code:'C1',label:'Lavoro dipendente',cols:[col(1,'Tipologia reddito','2'),col(2,'Indeterminato / determinato',''),col(3,'Reddito (CU punto 1)',e2(yb.red),{num:1,w:1.6,...cmp(yb.red,Pc.reddito_lavoro_dipendente,has)})]},
    {code:'C5',label:'Periodo di lavoro',cols:[col(1,'Lavoro dipendente, giorni (punto 6)',String(yb.gg??365),{w:1.4,...ggO}),col(2,'Pensione, giorni','')]}]});
  sec.push({sub:'Sezione IV: ritenute IRPEF e addizionale regionale',rows:[
    {code:'C9',label:'Ritenute IRPEF',cols:[col(1,'Ritenute IRPEF (punto 21)',e2(cu.ritenute_irpef),{num:1,w:1.4,...cmp(cu.ritenute_irpef,Pc.ritenute_irpef,has)}),col(2,'Ritenute RITA','')]},
    {code:'C10',label:'Add. regionale',cols:[col('','Ritenute addizionale regionale (punto 22)',e2(cu.addizionale_regionale),{num:1,...cmp(cu.addizionale_regionale,Pc.addizionale_regionale,has)})]}]});
  sec.push({sub:'Sezione V: ritenute addizionale comunale',rows:[
    {code:'C11',label:'Acconto '+y,cols:[col('','Acconto addizionale comunale '+y+' (punto 26)',e2(legacyCom?cu.addizionale_comunale:cu.add_com_acc),{num:1,...cmp(legacyCom?cu.addizionale_comunale:cu.add_com_acc,Pc.add_com_acconto,has)})]},
    {code:'C12',label:'Saldo '+y,cols:[col('','Saldo addizionale comunale '+y+' (punto 27)',e2(cu.add_com_saldo),{num:1,...cmp(cu.add_com_saldo,Pc.add_com_saldo,has)})]},
    {code:'C13',label:'Acconto '+(y+1),cols:[col('','Acconto addizionale comunale '+(y+1)+' (punto 29)',e2(cu.acconto_comunale_succ),{num:1,...cmp(cu.acconto_comunale_succ,Pc.acconto_comunale_succ,has)})]}],
    note:legacyCom?"Acconto e saldo dell'addizionale comunale sono stati inseriti come somma: separali nella sezione Redditi (punti 26 e 27 della CU).":''});
  sec.push({sub:'Sezione VI: trattamento integrativo e altri dati',rows:[
    {code:'C14',label:'Tratt. integrativo',cols:[col(1,'Codice (punto 390)',nz(cu.ti_erogato)?'1':''),col(2,'Trattamento integrativo erogato (punto 391)',e2(cu.ti_erogato),{num:1,w:1.6,...cmp(cu.ti_erogato,Pc.ti_erogato,has)})]}]});
  const dR=(code,label,k)=>({code,label,cols:[col(1,'Tipo',''),col(2,'Redditi',e2(yb[k]),{num:1,w:1.3}),col('','Ritenute','')]});
  sec.push({h:'Quadro D: altri redditi',rows:[
    dR('D1','Redditi di capitale','dCap'),dR('D2','Lavoro autonomo non abituale','dAut'),dR('D4','Redditi diversi','dDiv'),dR('D5','Attività occasionali e obblighi di fare','dOcc'),
    nz(yb.ritD)?{code:'',label:'Ritenute d\'acconto sui redditi del quadro D (totale)',cols:[col('','Ritenute',e2(yb.ritD),{num:1})]}:null,
    {code:'D7',label:'Redditi a tassazione separata',cols:[col(1,'Codice',''),col(2,'Anno',nz(yb.sepD7)?String(y-1):''),col(3,'Reddito (rimborso di oneri detratti)',e2(yb.sepD7),{num:1,w:1.6})]}].filter(Boolean),
    note:'D7: rimborsi di spese detratte in anni precedenti (es. rimborso dal fondo sanitario di spese già detratte). Il codice del rigo e l\'anno vanno presi dal precompilato o dalle istruzioni.'});
  const e1=g.filter(x=>x.R.r==='E1'), e7=g.filter(x=>x.R.r==='E7'), e8=g.filter(x=>x.R.r==='E8-E10').sort((a,b)=>a.R.cod-b.R.cod);
  const rowsE=[];
  rowsE.push({code:'E1',label:'Spese sanitarie',cols:[col(1,'Spese patologie esenti',''),col(2,'Spese sanitarie',e2(e1.reduce((a,x)=>a+x.imp,0)),{num:1,...catO('san')})]});
  rowsE.push({code:'E7',label:'Interessi mutui abitazione principale',cols:[col('','Importo',e2(e7.reduce((a,x)=>a+x.imp,0)),{num:1,...catO('mut')})]});
  e8.forEach((x,i)=>{const o=catO(x.cat);rowsE.push({code:i<3?'E'+(8+i):'E8-E10',label:x.R.d+(x.ben?' ('+x.ben+')':''),cols:[col(1,'Codice spesa',String(x.R.cod),o),col(2,'Importo spesa',e2(x.imp),{num:1,w:1.6,...o})]})});
  if(!e8.length)rowsE.push({code:'E8',label:'Altre spese',cols:[col(1,'Codice spesa',''),col(2,'Importo spesa','',{w:1.6})]});
  if(has)for(const k of Object.keys(preCat))if(!(myCat[k]>0)&&preCat[k]>0.5&&!['san','mut'].includes(k)){const R=M.RIGO[k];rowsE.push({code:'E8-E10',label:R.d+': nel precompilato, da togliere',cols:[col(1,'Codice spesa',String(R.cod||''),{d:true,pre:String(R.cod||'')}),col(2,'Importo spesa','0,00',{num:1,w:1.6,d:true,pre:e2(preCat[k])})]})}
  sec.push({h:'Quadro E: oneri e spese',sub:"Sezione I: spese per le quali spetta la detrazione d'imposta del 19%, 26%, 30% e 35%",rows:rowsE,
    note:'Importi lordi: franchigie e limiti si applicano nel calcolo. Oltre tre righi E8-E10 si usa un modulo aggiuntivo. Solo spese pagate con mezzi tracciabili, salvo farmaci e prestazioni SSN.'});
  const dd=L.dd, dedP=has?cmp(L.ded,P&&P.oneri_deducibili,true):{};
  sec.push({sub:'Sezione II: spese e oneri per i quali spetta la deduzione dal reddito',rows:[
    {code:'E21',label:'Contributi previdenziali e assistenziali',cols:[col('','Importo',e2(yb.e21),{num:1})]},
    {code:'E22',label:'Assegno periodico al coniuge',cols:[col('','Importo',e2(yb.e22),{num:1})]},
    {code:'E23',label:'Contributi per addetti ai servizi domestici',cols:[col('','Importo',e2(yb.e23),{num:1})]},
    {code:'E24',label:'Erogazioni a istituzioni religiose',cols:[col('','Importo',e2(yb.e24),{num:1})]},
    {code:'E26',label:'Altri oneri deducibili',cols:[col('','Importo',e2((+yb.e26||0)+(+yb.ded||0)),{num:1})]},
    {code:'E27',label:'Previdenza complementare',cols:[col('','Dedotti dal sostituto (CU)',e2(yb.prevCU),{num:1}),col('','Non dedotti dal sostituto',''),col('','Versati direttamente',e2(yb.e27),{num:1})]},
    {code:'E36',label:'Erogazioni liberali a enti del Terzo settore',cols:[col('','Importo',e2(yb.e36),{num:1})]},
    {code:'',label:'Totale oneri deducibili usati nel calcolo',cols:[col('','Totale',e2(L.ded)||'0,00',{num:1,...dedP})]}],
    note:'Limiti applicati: colf 1.549,37 €, istituzioni religiose 1.032,91 €, previdenza complementare 5.164,57 € compresa la quota della CU, Terzo settore 10% del reddito.'});
  const ed=(S.edil||[]).map(e=>{const t=M.EDIL[e.tipo]||M.EDIL.altro,a=+e.anno||0,n=+e.rate||t.rate;return {e,t,a,n,rata:y-a+1,perc:(e.perc!==''&&e.perc!=null)?+e.perc:Math.round(t.perc(a,e.pc!==false)*100)}}).filter(x=>x.a&&y>=x.a&&y<x.a+x.n);
  const pb=(P&&P.bonus_casa)||[];
  const inPreB=x=>!has||pb.some(b=>+b.anno===x.a&&Math.abs((+b.imp||0)-(+x.e.imp||0))<1);
  const bRow=(code,x)=>{const o=inPreB(x)?{}:{d:true,pre:'assente'};return {code,label:x.t.n+(x.e.des?', '+x.e.des:''),cols:[col('','Anno',String(x.a),o),col('','N. rata',x.rata+' di '+x.n,o),col('','Importo spesa',e2(x.t.lim?Math.min(+x.e.imp||0,x.t.lim):x.e.imp),{num:1,w:1.3,...o}),col('','Detrazione',x.perc+'%',o)]}};
  const s3=ed.filter(x=>['ristr','sism','barr','sup','altro'].includes(x.e.tipo)), mob=ed.filter(x=>x.e.tipo==='mob'), eco=ed.filter(x=>x.e.tipo==='eco');
  const bV=code=>vuoto(code,'',[['','Anno'],['','N. rata'],['','Importo spesa',1.3],['','Detrazione']]);
  sec.push({sub:'Sezione III A: spese per interventi di recupero del patrimonio edilizio',rows:s3.length?s3.map((x,i)=>bRow(i<3?'E'+(41+i):'E41-E43',x)):[bV('E41')]});
  sec.push({sub:'Sezione III C: spese per arredo degli immobili ristrutturati',rows:mob.length?mob.map(x=>bRow('E57',x)):[bV('E57')]});
  sec.push({sub:'Sezione IV: spese per interventi finalizzati al risparmio energetico',rows:eco.length?eco.map((x,i)=>bRow(i<2?'E'+(61+i):'E61-E62',x)):[bV('E61')]});
  sec.push({sub:'Sezione V: detrazioni per inquilini con contratto di locazione',rows:[vuoto('E71','Inquilini',[[1,'Tipologia'],[2,'Numero giorni'],[3,'Percentuale']])]});
  sec.push({sub:'Sezione VI: altre detrazioni',rows:[nz(yb.altreDet)?{code:'',label:'Altre detrazioni inserite come totale',cols:[col('','Importo detrazione',e2(yb.altreDet),{num:1})]}:vuoto('E81','Altre detrazioni',[['','Importo']])]});
  if(has){const extra=pb.filter(b=>!ed.some(x=>+b.anno===x.a&&Math.abs((+b.imp||0)-(+x.e.imp||0))<1));
    if(extra.length)sec.push({sub:'Bonus casa presenti nel precompilato ma non nell\'app',rows:extra.map(b=>({code:'',label:(M.EDIL[b.tipo]||M.EDIL.altro).n,cols:[col('','Anno',String(b.anno||''),{d:true,pre:String(b.anno||'')}),col('','Importo spesa','0,00',{num:1,d:true,pre:e2(b.imp)})]}))})}
  sec.push({h:'Quadro F: acconti, ritenute, eccedenze e altri dati',rows:[
    {code:'F1',label:'Acconti versati con F24',cols:[col('','Acconti IRPEF',e2(yb.accF24),{num:1,w:1.3}),col('','Acconto addizionale comunale',''),col('','Acconti cedolare secca',e2(yb.cedAcc),{num:1})]},
    {code:'',label:'Eccedenze dal 730 precedente, non rimborsate',cols:[col('','IRPEF',e2(yb.eccIrpef),{num:1}),col('','Addizionale regionale',e2(yb.eccReg),{num:1}),col('','Addizionale comunale',e2(yb.eccCom),{num:1})]}],
    note:'Gli acconti trattenuti in busta paga non vanno qui: sono già nelle ritenute della CU. Il rigo delle eccedenze va controllato sul modello ufficiale.'});
  sec.push({h:"Quadro G: crediti d'imposta",rows:[
    nz(yb.crediti)?{code:'',label:"Crediti d'imposta inseriti come totale (indicali nel rigo corretto)",cols:[col('','Importo',e2(yb.crediti),{num:1})]}:null,
    vuoto('G1','Riacquisto della prima casa',[['','Credito anno precedente'],['','Credito spettante']]),
    vuoto('G2','Canoni di locazione non percepiti',[['','Credito']]),
    vuoto('G3','Reintegro anticipazioni fondi pensione',[['','Somme reintegrate'],['','Credito']]),
    vuoto('G4','Redditi prodotti all\'estero',[['','Stato'],['','Reddito estero'],['','Imposta estera']]),
    vuoto('G9','Erogazioni liberali alla cultura (Art bonus)',[['','Erogazioni'],['','Credito']]),
    vuoto('G15','Altri crediti d\'imposta',[['','Codice'],['','Credito']])].filter(Boolean)});
  sec.push({h:'Quadro I: imposte da compensare',rows:[vuoto('I1','Credito da usare in compensazione con F24',[['','Codice tributo'],['','Importo']])],
    note:'Da compilare solo se vuoi usare il rimborso per pagare altre imposte (ad esempio l\'IMU) invece di riceverlo in busta paga.'});
  sec.push({h:"Quadro K: comunicazione dell'amministratore di condominio",rows:[vuoto('K1','Condominio',[['','Codice fiscale del condominio',1.6],['','Dati catastali',1.6]])],note:'Solo per chi amministra un condominio.'});
  sec.push({h:"Quadro L: ulteriori dati (residenti a Campione d'Italia)",rows:[vuoto('L1','Redditi in euro',[['','Reddito'],['','Abbattimento']])],note:"Solo per i residenti a Campione d'Italia."});
  sec.push({h:'Quadro M: redditi soggetti a tassazione separata e ad imposta sostitutiva',rows:[vuoto('M1','Redditi',[[1,'Codice'],[2,'Reddito'],[3,'Ritenute']])],note:'Redditi di capitale esteri e altri redditi senza ritenuta in Italia.'});
  sec.push({h:'Quadro T: plusvalenze di natura finanziaria',rows:[vuoto('T1','Plusvalenze',[['','Corrispettivo'],['','Costo'],['','Plusvalenza']])],note:'Cessioni di partecipazioni, cripto-attività e altri strumenti finanziari.'});
  sec.push({h:'Quadro W: investimenti e attività finanziarie all\'estero (IVIE e IVAFE)',rows:[vuoto('W1','Attività estera',[['','Codice'],['','Stato'],['','Valore'],['','Imposta']])],note:'Conti, immobili e investimenti all\'estero.'});
  const Lq=(P&&P.liquidazione)||{};
  const lr=(l,v,pv)=>{const hp=has&&pv!==undefined&&pv!==null&&pv!=='';return {l,v,pre:hp?+pv:null,d:hp&&Math.abs((+v||0)-(+pv||0))>1}};
  const liq=[lr('Reddito complessivo',L.rc,Lq.reddito_complessivo),lr('Oneri deducibili',L.ded),lr('Reddito imponibile',L.base),lr('Imposta lorda',L.lorda,Lq.irpef_lorda),
    lr('Detrazioni per familiari a carico',L.dFam.tot,Lq.det_familiari),lr('Detrazioni per lavoro dipendente',L.dLav,Lq.det_lavoro),lr('Detrazioni per oneri e bonus casa',L.oneri.det+L.altreDet,Lq.det_oneri),
    lr('Imposta netta',L.netta,Lq.irpef_netta),lr("Crediti d'imposta",L.crediti),lr('Ritenute',L.rit,Lq.ritenute),lr('Acconti versati',L.accF24),lr('Eccedenza dalla dichiarazione precedente',L.eccIrpef),lr('Saldo IRPEF (+ debito, − credito)',L.irpefSaldo,Lq.saldo_irpef),
    lr('Addizionale regionale dovuta',L.regDov,Lq.addizionale_regionale_dovuta),lr('Addizionale comunale dovuta',L.comDov,Lq.addizionale_comunale_dovuta),
    lr('Trattamento integrativo spettante',L.ti),lr('Cedolare secca dovuta',L.cedImp),
    lr("Acconto IRPEF per l'anno successivo",L.accIrpef,Lq.acconto_irpef),lr('Acconto addizionale comunale',L.accCom,Lq.acconto_comunale),
    lr('Risultato finale (+ da versare, − rimborso)',L.risultato,Lq.risultato)];
  const nd=sec.reduce((a,s)=>a+s.rows.reduce((b,r)=>b+(r.cols.some(c=>c.d)?1:0),0),0);
  return {y,has,nd,title:`Modello 730/${y+1}, redditi ${y}`,
    gen:'Generato il '+new Date().toLocaleString('it-IT')+'. '+(has?(nd?nd+(nd===1?' rigo da aggiungere o cambiare':' righi da aggiungere o cambiare')+' rispetto al 730 precompilato, in rosso grassetto.':'Nessuna differenza rispetto al 730 precompilato.'):'Importa il 730 precompilato di questo anno per evidenziare in rosso i righi da cambiare.'),
    banner:BANNER,sec,liq,warns:L.warns,foot:`Rimborso o debito vengono di norma gestiti in busta paga dal sostituto d'imposta a partire da luglio. Documenti da conservare fino al ${M.conservaFino(y)}.`};
};

/* ---------- HTML ---------- */
M.modello=function(items,prof,y,docs){
  const D=M.modelloData(items,prof,y,docs);
  const box=c=>`<div class="c${c.d?' d':''}" style="flex:${c.w} 1 0"><span>${c.n!==''?`<i>${esc(c.n)}</i>`:''}${esc(c.l)}</span><b class="${c.num?'n':''}">${esc(c.v)}</b>${c.d?`<em>precompilato: ${esc(c.pre)}</em>`:''}</div>`;
  const row=r=>`<div class="r"><div class="k"><strong>${esc(r.code)}</strong>${r.label?`<small>${esc(r.label)}</small>`:''}</div><div class="cs">${r.cols.map(box).join('')}</div></div>`;
  const body=D.sec.map(s=>`${s.h?`<h2>${esc(s.h)}</h2>`:''}${s.sub?`<h3>${esc(s.sub)}</h3>`:''}<div class="q">${s.rows.map(row).join('')}</div>${s.note?`<p class="note">${esc(s.note)}</p>`:''}`).join('\n');
  const liq=`<h2>Prospetto di liquidazione (730-3), stima</h2><table><tr><th>Voce</th><th class="n">Calcolo app</th>${D.has?'<th class="n">Precompilato</th>':''}</tr>${D.liq.map(x=>`<tr${x.d?' class="d"':''}><td>${esc(x.l)}</td><td class="n">${esc(fmt(x.v))}</td>${D.has?`<td class="n">${x.pre===null?'':esc(fmt(x.pre))}</td>`:''}</tr>`).join('')}</table>`;
  return `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><title>Facsimile 730, redditi ${D.y}</title><style>
body{font:12px/1.35 system-ui,sans-serif;color:#14161a;margin:24px}
.wm{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;font:700 110px/1 system-ui;color:rgba(154,59,18,.09);transform:rotate(-30deg);z-index:2}
.top{border:2px solid #9a3b12;color:#9a3b12;padding:8px 12px;font-weight:600;margin-bottom:14px}
h1{font:24px Georgia,serif;margin:0 0 4px}h2{font:700 13px system-ui;background:#2f3a40;color:#fff;padding:5px 8px;margin:18px 0 0}
h3{font:600 12px system-ui;background:#dfe6e8;margin:0;padding:4px 8px;border:1px solid #9aa7aa;border-top:0}
.q{border:1px solid #9aa7aa;border-top:0}.r{display:flex;border-top:1px solid #c5ced1}.r:first-child{border-top:0}
.k{width:120px;flex:none;padding:5px 6px;background:#eef2f3;border-right:1px solid #c5ced1}.k strong{display:block;font-size:13px}.k small{display:block;color:#5b6168;font-size:10.5px}
.cs{display:flex;flex:1;flex-wrap:wrap}.c{min-width:110px;border-left:1px solid #e1e6e8;padding:3px 6px 4px;display:flex;flex-direction:column;justify-content:space-between}.c:first-child{border-left:0}
.c span{font-size:10px;color:#5b6168}.c span i{font-style:normal;font-weight:700;color:#14161a;margin-right:4px}.c b{font-size:13px;font-weight:500;min-height:16px;display:block}.c b.n{text-align:right;font-variant-numeric:tabular-nums}
.c.d b{color:#c0141b;font-weight:800}.c em{font-size:9.5px;color:#c0141b;font-style:normal}
table{border-collapse:collapse;width:100%}td,th{border:1px solid #9aa7aa;padding:4px 6px;text-align:left}th{background:#dfe6e8}.n{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
tr.d td:nth-child(2){color:#c0141b;font-weight:800}
.note{font-size:11px;color:#5b6168;margin:4px 0}.gen{font-size:12px;font-weight:700;color:${D.has&&D.nd?'#c0141b':'#5b6168'}}
@media print{body{margin:8mm}h2,h3,.k{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style></head><body><div class="wm">BOZZA</div><div class="top">${esc(D.banner)}</div>
<h1>${esc(D.title)}</h1><p class="gen">${esc(D.gen)}</p>
${body}
${liq}
${D.warns.length?`<h3 style="margin-top:12px;border:0">Avvertenze</h3><ul>${D.warns.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>`:''}
<p class="note">${esc(D.foot)}</p></body></html>`;
};

/* ---------- PDF ---------- */
let libP=null;
const addScript=src=>new Promise((ok,ko)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>ko(new Error('Impossibile caricare '+src));document.head.appendChild(s)});
M.pdfLib=()=>libP||(libP=addScript('js/vendor/jspdf.umd.min.js').then(()=>addScript('js/vendor/jspdf.plugin.autotable.min.js')).then(()=>window.jspdf.jsPDF));
M.modelloPdf=function(jsPDF,items,prof,y,docs){
  const D=M.modelloData(items,prof,y,docs);
  const doc=new jsPDF({unit:'mm',format:'a4'});
  const W=doc.internal.pageSize.getWidth(), H=doc.internal.pageSize.getHeight(), mx=12, KW=30, RH=11;
  const DARK=[47,58,64], SUB=[223,230,232], KEY=[238,242,243], LINE=[154,167,170], RED=[192,20,27], RUST=[154,59,18], INK=[20,22,26], MUT=[91,97,104];
  let yy=14;
  const need=h=>{if(yy+h>H-14){doc.addPage();yy=14}};
  const para=(t,size,color,style)=>{if(!t)return;doc.setFont('helvetica',style||'normal');doc.setFontSize(size);doc.setTextColor(...color);const lines=doc.splitTextToSize(t,W-2*mx);need(lines.length*size*.4+2);doc.text(lines,mx,yy+size*.3);yy+=lines.length*size*.4+2};
  doc.setDrawColor(...RUST);doc.setLineWidth(.6);doc.setFont('helvetica','bold');doc.setFontSize(8.5);
  const bl=doc.splitTextToSize(D.banner,W-2*mx-6);doc.rect(mx,yy,W-2*mx,bl.length*3.6+3.5);doc.setTextColor(...RUST);doc.text(bl,mx+3,yy+4);yy+=bl.length*3.6+7;
  doc.setFont('times','normal');doc.setFontSize(18);doc.setTextColor(...INK);doc.text(D.title,mx,yy+4);yy+=8;
  para(D.gen,8.5,D.has&&D.nd?RED:MUT,'bold');
  for(const s of D.sec){
    if(s.h){need(8+RH);yy+=2;doc.setFillColor(...DARK);doc.rect(mx,yy,W-2*mx,6,'F');doc.setFont('helvetica','bold');doc.setFontSize(9.5);doc.setTextColor(255,255,255);doc.text(s.h,mx+2,yy+4.2);yy+=6}
    if(s.sub){need(5+RH);doc.setFillColor(...SUB);doc.setDrawColor(...LINE);doc.setLineWidth(.2);doc.rect(mx,yy,W-2*mx,5,'FD');doc.setFont('helvetica','bold');doc.setFontSize(7.8);doc.setTextColor(...INK);doc.text(doc.splitTextToSize(s.sub,W-2*mx-4)[0],mx+2,yy+3.5);yy+=5}
    for(const r of s.rows){
      const cw=W-2*mx-KW;
      const lines=[];let cur=[];for(const c of r.cols){if(cur.length>=5){lines.push(cur);cur=[]}cur.push(c)}if(cur.length)lines.push(cur);
      const h=Math.max(1,lines.length)*RH;
      need(h);
      doc.setDrawColor(...LINE);doc.setLineWidth(.2);doc.setFillColor(...KEY);doc.rect(mx,yy,KW,h,'FD');doc.rect(mx+KW,yy,cw,h);
      doc.setFont('helvetica','bold');doc.setFontSize(9.5);doc.setTextColor(...INK);doc.text(r.code||'',mx+2,yy+4.3);
      if(r.label){doc.setFont('helvetica','normal');doc.setFontSize(6.2);doc.setTextColor(...MUT);doc.text(doc.splitTextToSize(r.label,KW-3).slice(0,2),mx+2,yy+7)}
      lines.forEach((ln,li)=>{const lw=ln.reduce((a,c)=>a+c.w,0);let x=mx+KW;const y0=yy+li*RH;
        if(li)doc.line(mx+KW,y0,W-mx,y0);
        ln.forEach((c,ci)=>{const w=cw*c.w/lw;if(ci)doc.line(x,y0+1,x,y0+RH-1);
          const nn=c.n!==''?String(c.n)+'  ':'';doc.setFont('helvetica','bold');doc.setFontSize(6.2);doc.setTextColor(...INK);doc.text(nn,x+1.5,y0+3);
          const nw=doc.getTextWidth(nn);doc.setFont('helvetica','normal');doc.setTextColor(...MUT);doc.text(doc.splitTextToSize(c.l,w-3-nw)[0]||'',x+1.5+nw,y0+3);
          const v=String(c.v||'');
          if(v){doc.setFont('helvetica',c.d?'bold':'normal');doc.setFontSize(9.5);doc.setTextColor(...(c.d?RED:INK));doc.text(doc.splitTextToSize(v,w-3)[0],c.num?x+w-1.5:x+1.5,y0+7.3,{align:c.num?'right':'left'})}
          if(c.d){doc.setFont('helvetica','normal');doc.setFontSize(5.8);doc.setTextColor(...RED);doc.text('precompilato: '+c.pre,c.num?x+w-1.5:x+1.5,y0+10,{align:c.num?'right':'left'})}
          x+=w})});
      yy+=h}
    if(s.note){yy+=1;para(s.note,6.8,MUT)}
  }
  need(30);yy+=3;doc.setFillColor(...DARK);doc.rect(mx,yy,W-2*mx,6,'F');doc.setFont('helvetica','bold');doc.setFontSize(9.5);doc.setTextColor(255,255,255);doc.text('Prospetto di liquidazione (730-3), stima',mx+2,yy+4.2);yy+=6;
  const head=['Voce','Calcolo app',...(D.has?['Precompilato']:[])];
  const body=D.liq.map(x=>[x.l,fmt(x.v),...(D.has?[x.pre===null?'':fmt(x.pre)]:[])]);
  doc.autoTable({startY:yy,head:[head],body,margin:{left:mx,right:mx},theme:'grid',
    styles:{font:'helvetica',fontSize:8.3,cellPadding:1.4,textColor:INK,lineColor:LINE,lineWidth:.15},headStyles:{fillColor:SUB,textColor:INK,fontStyle:'bold'},
    columnStyles:{1:{halign:'right'},2:{halign:'right'}},
    didParseCell:d=>{if(d.section==='head'&&d.column.index>0)d.cell.styles.halign='right';if(d.section==='body'&&d.column.index===1&&D.liq[d.row.index].d){d.cell.styles.textColor=RED;d.cell.styles.fontStyle='bold'}if(d.section==='body'&&d.row.index===D.liq.length-1)d.cell.styles.fontStyle='bold'}});
  yy=doc.lastAutoTable.finalY+4;
  if(D.warns.length){para('Avvertenze',8.5,INK,'bold');for(const w of D.warns)para('• '+w,7.5,INK)}
  para(D.foot,7.5,MUT);
  const n=doc.getNumberOfPages();
  for(let p=1;p<=n;p++){doc.setPage(p);
    if(doc.GState){doc.saveGraphicsState();doc.setGState(new doc.GState({opacity:.09}))}
    doc.setFont('helvetica','bold');doc.setFontSize(120);doc.setTextColor(...RUST);doc.text('BOZZA',W/2,H/2,{align:'center',angle:30,baseline:'middle'});
    if(doc.GState)doc.restoreGraphicsState();
    doc.setFont('helvetica','normal');doc.setFontSize(7);doc.setTextColor(...MUT);doc.text('Bozza non ufficiale · '+D.title+' · pagina '+p+' di '+n,W/2,H-6,{align:'center'})}
  return doc.output('arraybuffer');
};
})(M730);
