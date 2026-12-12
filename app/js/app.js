/* Interfaccia. */
{
const M=M730, S=M.store, C=M.C, CATS=M.CATS, eur=M.eur, eur0=M.eur0;
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const uid=p=>(p||'s')+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const num=v=>{if(v===null||v===undefined||v==='')return null;if(typeof v==='number')return isFinite(v)?v:null;let t=String(v).trim().replace(/[€\s]/g,'');if(t.includes(','))t=t.replace(/\./g,'').replace(',','.');const n=parseFloat(t);return isFinite(n)?n:null};
const fmtD=d=>(d||'').split('-').reverse().join('/');
let editId=null, lastDel=null;
const hist=(old,a)=>[...((old&&old.hist)||[]),{ts:Date.now(),a}].slice(-20);
const YK=M.YK;
const Yof=y=>{S.prof.y=S.prof.y||{};return S.prof.y[y]=S.prof.y[y]||{}};
const Y=()=>Yof($('anno').value);
function migrate(){const p=S.prof;if(YK.some(k=>p[k]!==undefined&&p[k]!==''&&!(k==='gg'&&+p[k]===365)&&!(k==='cu'&&!Object.keys(p[k]||{}).length))){const b=Yof($('anno').value);for(const k of YK){if(p[k]!==undefined&&b[k]===undefined)b[k]=p[k]}}for(const k of YK)delete p[k]}
const status=t=>{$('status').textContent=t};
const catOpts=sel=>CATS.map(c=>`<option value="${c.k}"${c.k===sel?' selected':''}>${esc(c.n)}</option>`).join('');

/* ---------- form spesa ---------- */
$('cat').innerHTML=catOpts();
$('fil').innerHTML='<option value="">Tutte</option>'+catOpts();
const catNote=()=>{$('catNote').textContent=C[$('cat').value].note};
$('cat').addEventListener('change',catNote);catNote();
$('dat').value=today();
$('anno').value=String(Math.min(2026,Math.max(2025,new Date().getFullYear()-1))); // la dichiarazione dell'anno in corso riguarda i redditi dell'anno prima
$('fs').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(e){toast('Qui la pagina intera non è consentita: apri l\'app con "Apri in una nuova scheda" dal menu dell\'artifact',false)}});
document.addEventListener('fullscreenchange',()=>{$('fs').textContent=document.fullscreenElement?'Esci da tutta pagina':'Tutta pagina'});

const NUMS=['red','gg','altri','ded','altreDet','ced21','ced10','cedAcc','accF24','eccIrpef','eccReg','eccCom','crediti','sepD7','e21','e22','e23','e24','e26','e27','prevCU','e36','dCap','dAut','dDiv','dOcc','ritD'];
const usoOpts=v=>Object.entries(M.USI).map(([k,n])=>`<option value="${k}"${+k===+v?' selected':''}>${k} · ${esc(n)}</option>`).join('');
function renderImm(){const im=Y().imm||[];const F=M.fabbricati(im);
  $('immList').innerHTML=im.map((x,i)=>{const u=+x.uso||1,aff=u===3||u===8,R=F.rows[i]||{};return `<div class="prop" data-im="${i}"><div class="grid">
    <div><label>Descrizione</label><input data-k="des" value="${esc(x.des||'')}" placeholder="es. via Roma 1, box"></div>
    <div><label>Utilizzo (colonna 2)</label><select data-k="uso">${usoOpts(u)}</select></div>
    <div><label>Rendita catastale (€, non rivalutata)</label><input data-k="rend" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(x.rend??'')}"></div>
    <div><label>Giorni di possesso</label><input data-k="gg" type="number" min="0" max="365" value="${esc(x.gg??'')}" placeholder="365"></div>
    <div><label>Percentuale di possesso</label><input data-k="perc" type="number" min="0" max="100" step="0.01" value="${esc(x.perc??'')}" placeholder="100"></div>
    <div><label>Codice comune</label><input data-k="com" value="${esc(x.com||'')}" placeholder="H501"></div>
    ${aff?`<div><label>Canone annuo totale (€)</label><input data-k="can" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(x.can??'')}"></div>`:''}
  </div>
  ${aff?`<label class="chk"><input data-k="ced" type="checkbox" ${x.ced?'checked':''}> Cedolare secca (${u===8?'10%':'21%'})</label>${u===8?`<label class="chk"><input data-k="ata" type="checkbox" ${x.ata!==false?'checked':''}> Comune ad alta tensione abitativa (Roma sì)</label>`:''}`:''}
  ${u===2?`<label class="chk"><input data-k="stesso" type="checkbox" ${x.stesso?'checked':''}> Nello stesso comune dell'abitazione principale</label>`:''}
  <div class="row" style="justify-content:space-between;margin-top:4px"><span>${R.c21||R.c10?'Canone in cedolare: <strong>'+eur(R.c21+R.c10)+'</strong>':'Reddito IRPEF: <strong>'+eur(R.r||0)+'</strong>'}</span><button class="link" data-rmim="${i}">Rimuovi</button></div></div>`}).join('')||'<p class="note">Nessun immobile.</p>'}
$('addImm').addEventListener('click',()=>{const b=Y();b.imm=[...(b.imm||[]),{uso:(b.imm||[]).length?3:1,rend:'',gg:'',perc:'',des:''}];renderImm();saveProf();render()});
$('immList').addEventListener('click',e=>{const b=e.target.closest('button[data-rmim]');if(!b)return;const y=Y();y.imm=(y.imm||[]).filter((_,i)=>i!==+b.dataset.rmim);renderImm();saveProf();render()});
const immEdit=ev=>{const el=ev.target,box=el.closest('[data-im]');if(!box||!el.dataset.k)return;const x=(Y().imm||[])[+box.dataset.im];if(!x)return;const k=el.dataset.k;
  x[k]=el.type==='checkbox'?el.checked:(k==='des'||k==='com')?el.value:(el.value===''?'':num(el.value));
  saveProf();render();if(ev.type==='change')renderImm()};
$('immList').addEventListener('input',immEdit);$('immList').addEventListener('change',immEdit);
function sums(L){const s=(k,v)=>{const e=document.querySelector(`[data-sum="${k}"]`);if(e)e.textContent=v>0.004?eur(v):''};
  s('imm',L.fab.irpef+L.fab.ced21+L.fab.ced10+(+Y().altri||0)+(+Y().ced21||0)+(+Y().ced10||0));s('ded',L.ded);s('prec',L.accF24+L.eccIrpef+L.eccReg+L.eccCom+(+Y().crediti||0));s('d',L.redD+(+Y().sepD7||0))}
$('regRows').innerHTML=[0,1,2,3].map(i=>`<div><label for="rl${i}">Scaglione ${i+1}: fino a (€)</label><input id="rl${i}" data-reg="${i},0" type="number" min="0" step="1" inputmode="decimal" placeholder="${i?'':'15000'}"></div><div><label for="ra${i}">Aliquota (%)</label><input id="ra${i}" data-reg="${i},1" type="number" min="0" max="5" step="0.01" inputmode="decimal" placeholder="${i?'':'1,23'}"></div>`).join('');
$('apreset').innerHTML=Object.entries(M.ADD_PRESETS||{}).map(([k,v])=>`<option value="${esc(k)}">${esc(v.nome)}: aliquote preimpostate</option>`).join('')+'<option value="">Altra residenza: inserisco io le aliquote</option>';
const presetOf=()=>{const v=(S.prof.add||{}).preset;return v===undefined?'lazio-roma':v};
function showPreset(){const k=presetOf();$('apreset').value=k;$('addManual').hidden=!!k;const pr=k&&M.ADD_PRESETS[k];
  $('presetNote').textContent=pr?'Regionale: 1,73% fino a 15.000 € e 3,33% oltre, ma 1,73% su tutto se l\'imponibile non supera 28.000 €; 60 € di detrazione appena sopra. Comunale: 0,9% con esenzione fino a 14.000 €.':''}
$('apreset').addEventListener('change',()=>{S.prof.add={...(S.prof.add||{}),preset:$('apreset').value};showPreset();saveProf();render()});
function fillProf(){showPreset();renderImm();const p=S.prof,yb=Y();for(const id of NUMS)$(id).value=yb[id]??'';if(!yb.gg&&yb.gg!==0)$('gg').value=365;$('mpre').checked=p.mpre!==false;$('mut2021').checked=!!p.mut2021;
  for(const el of document.querySelectorAll('[data-cu]'))el.value=(yb.cu||{})[el.dataset.cu]??'';
  const ad=p.add||{};for(const el of document.querySelectorAll('[data-add]'))el.value=ad[el.dataset.add]??'';
  for(const el of document.querySelectorAll('[data-reg]')){const [i,j]=el.dataset.reg.split(',').map(Number);el.value=((ad.reg||[])[i]||[])[j]??''}
  renderFam();renderEd()}
const FAMT={coniuge:'Coniuge',figlio:'Figlio',altro:'Genitore convivente'};
function renderFam(){const fam=S.prof.fam||[];
  $('famList').innerHTML=fam.map((f,i)=>`<tr data-f="${i}"><td>${esc(FAMT[f.tipo]||f.tipo)}</td><td><input data-k="nome" value="${esc(f.nome||'')}" aria-label="Nome"></td><td>${f.tipo==='figlio'?`<input data-k="eta" type="number" min="0" max="99" value="${esc(f.eta??'')}" aria-label="Età" style="max-width:70px">`:''}</td><td><input data-k="mesi" type="number" min="0" max="12" value="${esc(f.mesi??12)}" aria-label="Mesi a carico" style="max-width:70px"></td><td>${f.tipo==='coniuge'?'':`<select data-k="perc" aria-label="Percentuale"><option value="100"${+f.perc!==50?' selected':''}>100%</option><option value="50"${+f.perc===50?' selected':''}>50%</option></select>`}</td><td>${f.tipo==='figlio'?`<input data-k="disab" type="checkbox" ${f.disab?'checked':''} aria-label="Disabile" style="width:22px;min-height:22px">`:''}</td><td><button class="link" data-rmf="${i}">Rimuovi</button></td></tr>`).join('')||'<tr><td colspan="7" class="note">Nessun familiare a carico.</td></tr>'}
document.querySelector('#familiari').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.addfam){S.prof.fam=[...(S.prof.fam||[]),{tipo:b.dataset.addfam,nome:'',mesi:12,perc:100}];renderFam();saveProf();render()}
  if(b.dataset.rmf!==undefined){S.prof.fam=(S.prof.fam||[]).filter((_,i)=>i!==+b.dataset.rmf);renderFam();saveProf();render()}});
const famEdit=e=>{const el=e.target;const tr=el.closest('tr[data-f]');if(!tr||!el.dataset.k)return;const f=(S.prof.fam||[])[+tr.dataset.f];if(!f)return;
  const k=el.dataset.k;f[k]=el.type==='checkbox'?el.checked:(k==='nome'?el.value:num(el.value));saveProf();render()};
$('famList').addEventListener('input',famEdit);$('famList').addEventListener('change',famEdit);
for(const el of document.querySelectorAll('[data-add]'))el.addEventListener('input',()=>{S.prof.add={...(S.prof.add||{}),[el.dataset.add]:num(el.value)};saveProf();render()});
for(const el of document.querySelectorAll('[data-reg]'))el.addEventListener('input',()=>{const [i,j]=el.dataset.reg.split(',').map(Number);const ad={...(S.prof.add||{})};const reg=[0,1,2,3].map(k=>[...((ad.reg||[])[k]||['',''])]);reg[i][j]=el.value===''?'':num(el.value);ad.reg=reg;S.prof.add=ad;saveProf();render()});
const saveProf=()=>S.saveProf(()=>status('Errore nel salvataggio del profilo'));
for(const id of NUMS)$(id).addEventListener('input',()=>{Y()[id]=$(id).value===''?'':+$(id).value;saveProf();render()});
$('mpre').addEventListener('change',()=>{S.prof.mpre=$('mpre').checked;saveProf();render()});
$('mut2021').addEventListener('change',()=>{S.prof.mut2021=$('mut2021').checked;saveProf();render()});
/* bonus casa */
const edOpts=sel=>Object.entries(M.EDIL).map(([k,v])=>`<option value="${k}"${k===sel?' selected':''}>${esc(v.n)}</option>`).join('');
function edRata(e){const t=M.EDIL[e.tipo]||M.EDIL.altro;const a=+e.anno||0;const imp=t.lim?Math.min(+e.imp||0,t.lim):(+e.imp||0);const perc=(e.perc!==''&&e.perc!=null)?+e.perc/100:t.perc(a,e.pc!==false);return imp*perc/(+e.rate||t.rate)}
function edPercDef(e){const t=M.EDIL[e.tipo]||M.EDIL.altro;return Math.round(t.perc(+e.anno||0,e.pc!==false)*100)}
function renderEd(){const ed=S.prof.edil||[];
  $('edList').innerHTML=ed.map((e,i)=>`<div class="prop" data-ed="${i}"><div class="grid">
    <div><label>Tipo</label><select data-k="tipo">${edOpts(e.tipo)}</select></div>
    <div><label>Descrizione</label><input data-k="des" value="${esc(e.des||'')}"></div>
    <div><label>Anno della spesa</label><input data-k="anno" type="number" min="2010" max="2030" value="${esc(e.anno??'')}"></div>
    <div><label>Importo pagato (€)</label><input data-k="imp" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(e.imp??'')}"></div>
    <div><label>Detrazione (%)</label><input data-k="perc" type="number" min="0" max="110" step="1" value="${esc(e.perc??'')}" placeholder="${edPercDef(e)}"></div>
    <div><label>Numero di rate</label><input data-k="rate" type="number" min="1" max="10" value="${esc(e.rate??'')}" placeholder="${(M.EDIL[e.tipo]||M.EDIL.altro).rate}"></div>
  </div><label class="chk"><input data-k="pc" type="checkbox" ${e.pc!==false?'checked':''}> Abitazione principale</label>
  <div class="row" style="justify-content:space-between;margin-top:4px"><span>Rata annua: <strong data-rata>${eur(edRata(e))}</strong></span><button class="link" data-rmed="${i}">Rimuovi</button></div></div>`).join('')||'<p class="note">Nessun intervento.</p>'}
$('addEd').addEventListener('click',()=>{S.prof.edil=[...(S.prof.edil||[]),{tipo:'ristr',anno:+$('anno').value,imp:'',pc:true,perc:'',rate:''}];renderEd();saveProf();render()});
$('edList').addEventListener('click',e=>{const b=e.target.closest('button[data-rmed]');if(!b)return;S.prof.edil=(S.prof.edil||[]).filter((_,i)=>i!==+b.dataset.rmed);renderEd();saveProf();render()});
const edEdit=ev=>{const el=ev.target;const tr=el.closest('[data-ed]');if(!tr||!el.dataset.k)return;const e=(S.prof.edil||[])[+tr.dataset.ed];if(!e)return;const k=el.dataset.k;
  e[k]=el.type==='checkbox'?el.checked:(k==='des'||k==='tipo')?el.value:(el.value===''?'':num(el.value));
  tr.querySelector('[data-rata]').textContent=eur(edRata(e));const pi=tr.querySelector('[data-k="perc"]');pi.placeholder=edPercDef(e);
  if(ev.type==='change'&&(k==='tipo'))renderEd();saveProf();render()};
$('edList').addEventListener('input',edEdit);$('edList').addEventListener('change',edEdit);
for(const el of document.querySelectorAll('[data-cu]'))el.addEventListener('input',()=>{const yb=Y();yb.cu={...(yb.cu||{}),[el.dataset.cu]:el.type==='number'?num(el.value):el.value};if(/^add_com_/.test(el.dataset.cu))yb.cu.addizionale_comunale=(+yb.cu.add_com_acc||0)+(+yb.cu.add_com_saldo||0);saveProf();render()});
$('anno').addEventListener('change',()=>{S.prof.anno=$('anno').value;saveProf();fillProf();render()});
$('fil').addEventListener('change',render);
$('q').addEventListener('input',render);

function render(){
  const L=M.liquida(S.items,S.prof,+$('anno').value), R=L.oneri;sums(L);
  $('fDet').textContent=eur0(R.det);
  if(L.rc){$('fRimL').textContent=L.risultato<=0?'Rimborso stimato':'Da pagare (stima)';$('fRim').textContent=eur0(Math.abs(L.risultato));
    $('fCap').textContent='IRPEF lorda '+eur0(L.lorda)+', detrazioni totali '+eur0(L.detTot)+(L.perse>0.5?' (in parte non utilizzabili)':'');$('fBar').style.width=(L.lorda?Math.min(100,L.detTot/L.lorda*100):100)+'%'}
  else{$('fRimL').textContent='Risultato del 730';$('fRim').textContent='—';$('fCap').textContent='Inserisci il reddito o carica la CU per calcolare il risultato';$('fBar').style.width='0'}
  const sgn=v=>v>0.005?'Da pagare '+eur(v):v<-0.005?'A credito '+eur(-v):eur(0);
  const LR=[['Reddito complessivo',eur(L.rc)],L.ded?['Oneri deducibili','− '+eur(L.ded)]:null,['Reddito imponibile',eur(L.base)],['IRPEF lorda',eur(L.lorda)],
    ['Detrazione lavoro dipendente','− '+eur(L.dLav),'sub'],L.dFam.tot?['Detrazioni familiari a carico','− '+eur(L.dFam.tot),'sub']:null,['Detrazioni per oneri e bonus casa (quadro E)','− '+eur(R.det),'sub'],L.altreDet?['Altre detrazioni','− '+eur(L.altreDet),'sub']:null,
    ['IRPEF netta',eur(L.netta)],L.crediti?['Crediti d\'imposta (quadro G)','− '+eur(L.crediti),'sub']:null,['Ritenute IRPEF (CU)','− '+eur(L.rit),'sub'],L.accF24?['Acconti versati con F24 (quadro F)','− '+eur(L.accF24),'sub']:null,L.eccIrpef?['Eccedenza IRPEF anno precedente (quadro F)','− '+eur(L.eccIrpef),'sub']:null,['Saldo IRPEF',sgn(L.irpefSaldo)],
    (L.ti||L.tiErog)?['Trattamento integrativo spettante',eur(L.ti),'sub']:null,(L.ti||L.tiErog)?['Trattamento integrativo già ricevuto',eur(L.tiErog),'sub']:null,(L.ti||L.tiErog)?['Saldo trattamento integrativo',sgn(L.tiSaldo)]:null,
    L.cedImp?['Cedolare secca dovuta',eur(L.cedImp),'sub']:null,L.cedImp?['Saldo cedolare secca',sgn(L.cedSaldo)]:null,L.cedAccNext?['Acconto cedolare anno dopo',eur(L.cedAccNext)]:null,
    ['Addizionale regionale dovuta',eur(L.regDov),'sub'],['Saldo addizionale regionale',sgn(L.regSaldo)],['Addizionale comunale dovuta',eur(L.comDov),'sub'],['Saldo addizionale comunale',sgn(L.comSaldo)],
    L.accIrpef?['Acconto IRPEF anno dopo',eur(L.accIrpef)+(L.acc1?' (luglio '+eur(L.acc1)+', novembre '+eur(L.acc2)+')':' (novembre)')]:null,L.accCom?['Acconto addizionale comunale',eur(L.accCom)]:null,
    ['Risultato del 730',L.risultato<=0?'Rimborso '+eur(-L.risultato):'Da pagare '+eur(L.risultato),'tot']].filter(Boolean);
  $('liq').tBodies[0].innerHTML=LR.map(([a,b,c])=>`<tr class="${c||''}"><td>${esc(a)}</td><td class="n">${esc(b)}</td></tr>`).join('');
  $('liqWarns').innerHTML=L.warns.filter(w=>!R.warns.includes(w)).map(w=>`<p class="warn">${esc(w)}</p>`).join('');
  const f=$('fil').value,q=$('q').value.trim().toLowerCase();
  const vis=R.its.filter(i=>(!f||i.cat===f)&&(!q||((i.des||'')+' '+(i.ben||'')).toLowerCase().includes(q))).sort((a,b)=>(b.data||'').localeCompare(a.data||''));
  $('list').innerHTML=vis.map(i=>{const d=i.docId&&S.docs.find(x=>x.id===i.docId);
    return `<tr><td>${esc(fmtD(i.data))}</td><td>${esc(C[i.cat]?.n||i.cat)}</td><td>${esc(i.des)}${i.tra||C[i.cat]?.cash?'':' <span class="warn">contanti</span>'}${d&&d.url&&/^(https:\/\/|\/_blob\/)/.test(d.url)?` <a href="${esc(d.url)}" target="_blank" rel="noopener">documento</a>`:''}</td><td>${esc(i.ben||'Io')}</td><td class="n">${eur(+i.imp||0)}</td><td class="n"><button class="link" data-e="${esc(i.id)}">Modifica</button><button class="link" data-d="${esc(i.id)}">Elimina</button></td></tr>`}).join('');
  $('empty').hidden=vis.length>0;
  $('empty').textContent=R.its.length?'Nessuna spesa corrisponde al filtro.':"Nessuna spesa per quest'anno. Aggiungi la prima qui sopra.";
  const used=R.rows.filter(x=>x.n);
  $('sum').tBodies[0].innerHTML=used.length?used.map(x=>`<tr><td>${esc(x.c.n)}</td><td class="n">${eur(x.spent)}</td><td class="n pos">${eur(x.det)}</td></tr>`).join(''):'<tr><td colspan="3" class="note">Ancora nessuna spesa.</td></tr>';
  $('tS').textContent=eur(used.reduce((a,x)=>a+x.spent,0));$('tD').textContent=eur(R.det);
  $('warns').innerHTML=R.warns.map(w=>`<p class="warn">${esc(w)}</p>`).join('');
  const pre=S.prof.pre||{};const pk=R.y+'';
  const pb=$('pre').tBodies[0];const foc=document.activeElement&&pb.contains(document.activeElement)?document.activeElement.dataset.p:null;
  pb.innerHTML=CATS.map(x=>{const r=R.rows.find(z=>z.c.k===x.k);const v=(pre[pk]||{})[x.k];const has=v!==undefined&&v!=='';const d=has?r.spent-(+v):null;
    return `<tr><td>${esc(x.n)}</td><td class="n">${eur(r.spent)}</td><td class="n"><input data-p="${x.k}" type="number" step="0.01" min="0" inputmode="decimal" aria-label="Precompilato ${esc(x.n)}" value="${has?esc(v):''}"></td><td class="n ${d>0.005?'pos':d<-0.005?'neg':''}">${has?(d>0.005?'+':'')+eur(d):''}</td></tr>`}).join('');
  if(foc){const el=pb.querySelector(`[data-p="${foc}"]`);if(el){el.focus();const l=el.value.length;try{el.setSelectionRange(l,l)}catch(e){}}}
  renderCtl();
  $('persone').innerHTML=[...new Set(S.items.map(i=>i.ben).filter(Boolean))].map(p=>`<option value="${esc(p)}">`).join('');
}

$('pre').addEventListener('change',e=>{const k=e.target.dataset.p;if(!k)return;const y=$('anno').value;S.prof.pre=S.prof.pre||{};S.prof.pre[y]={...(S.prof.pre[y]||{}),[k]:e.target.value};saveProf();render()});

async function addSpesa(it){const i=S.items.findIndex(x=>x.id===it.id);if(i>=0)S.items[i]=it;else S.items.push(it);try{await S.put(it)}catch(err){toast('Salvataggio non riuscito, riprova',false)}}
$('f').addEventListener('submit',async e=>{
  e.preventDefault();
  const imp=parseFloat($('imp').value);if(!(imp>0)){$('imp').focus();return}
  const old=editId&&S.items.find(x=>x.id===editId);
  const it={...(old||{}),kind:'spesa',id:editId||uid(),cat:$('cat').value,imp,data:$('dat').value||today(),ben:$('ben').value.trim(),des:$('des').value.trim(),tra:$('tra').checked,prova:$('prova').checked,cons:$('cons').checked,ts:Date.now()};
  it.hist=hist(old,old?'modificata ('+[old.imp!==imp?'importo '+eur(+old.imp||0)+' → '+eur(imp):'',old.cat!==it.cat?'categoria':'',old.data!==it.data?'data':''].filter(Boolean).join(', ')+')':'inserita a mano');
  const y=it.data.slice(0,4);if(y==='2025'||y==='2026')$('anno').value=y;
  resetForm();const p=addSpesa(it);render();await p;
});
function resetForm(){editId=null;$('prova').checked=false;$('cons').checked=false;$('imp').value='';$('des').value='';$('save').textContent='Aggiungi spesa';$('cancel').hidden=true;$('tra').checked=true}
$('cancel').addEventListener('click',resetForm);

$('list').addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.e){const it=S.items.find(x=>x.id===b.dataset.e);if(!it)return;editId=it.id;$('cat').value=it.cat;$('imp').value=it.imp;$('dat').value=it.data;$('ben').value=it.ben||'';$('des').value=it.des||'';$('tra').checked=!!it.tra;$('prova').checked=!!it.prova;$('cons').checked=!!it.cons;catNote();$('save').textContent='Salva modifica';$('cancel').hidden=false;$('f').scrollIntoView({behavior:'smooth',block:'start'});$('imp').focus()}
  if(b.dataset.d){const it=S.items.find(x=>x.id===b.dataset.d);if(!it)return;S.items=S.items.filter(x=>x!==it);lastDel=it;render();toast('Spesa eliminata',true);try{await S.del(it.id)}catch(err){}}
});
let tT=null;
function toast(m,undo){$('tMsg').textContent=m;$('undo').hidden=!undo;$('toast').style.display='flex';clearTimeout(tT);tT=setTimeout(()=>$('toast').style.display='none',6000)}
$('undo').addEventListener('click',async()=>{if(!lastDel)return;const it=lastDel;lastDel=null;$('toast').style.display='none';await addSpesa(it);render()});

$('copy').addEventListener('click',async()=>{
  const L=M.liquida(S.items,S.prof,+$('anno').value),R=L.oneri;
  const t=['Riepilogo 730, anno '+R.y+' (stima)',...R.rows.filter(x=>x.n).map(x=>`${x.c.n}: speso ${eur(x.spent)}, detrazione ${eur(x.det)}`),`Totale detrazioni: ${eur(R.det)}`,`IRPEF netta: ${eur(L.netta)}`,`Saldo IRPEF: ${eur(L.irpefSaldo)}`,`Saldo addizionale regionale: ${eur(L.regSaldo)}`,`Saldo addizionale comunale: ${eur(L.comSaldo)}`,`Trattamento integrativo: ${eur(L.tiSaldo)}`,`Cedolare secca: ${eur(L.cedSaldo+L.cedAccNext)}`,`Acconti: ${eur(L.accIrpef+L.accCom)}`,`Risultato: ${L.risultato<=0?'rimborso '+eur(-L.risultato):'da pagare '+eur(L.risultato)}`,...L.warns].join('\n');
  try{await navigator.clipboard.writeText(t);toast('Riepilogo copiato',false)}catch(e){toast('Copia non consentita qui',false)}
});

/* ---------- documenti ---------- */
const TIPI={CU:'Certificazione Unica',precompilato:'730 precompilato',spesa:'Spesa',mutuo:'Certificazione mutuo',bonus_casa:'Bonus casa',altro:'Altro'};
function prePanel(d){const P=d.estr.precompilato||{},ya=+P.anno_redditi||+d.estr.anno||0,Lq=P.liquidazione||{};
  let h=`<div class="prop"><strong>730 precompilato, redditi ${esc(ya||'?')}</strong>`;
  if(P.sintesi)h+='<p class="warn" style="margin:4px 0">È solo la pagina di sintesi: per il confronto completo carica il modello 730 precompilato con il prospetto di liquidazione (dal sito dell\'Agenzia, scarica il PDF del modello).</p>';
  if(!d.preApplied)h+=`<p class="note" style="margin:4px 0">Importa redditi e ritenute, familiari, spese del quadro E, bonus casa in corso e cedolare secca come base per l'anno ${esc(ya)}. Gli importi del quadro E vanno anche nel confronto con il precompilato.</p><div class="row"><button data-pre="${esc(d.id)}">Importa come base</button></div>`;
  else h+='<p class="note" style="margin:4px 0">Dati importati.</p>';
  if(ya&&Object.keys(Lq).length){const L=M.liquida(S.items,S.prof,ya);
    const V=[['Reddito complessivo',Lq.reddito_complessivo,L.rc],['IRPEF lorda',Lq.irpef_lorda,L.lorda],['Detrazione lavoro',Lq.det_lavoro,L.dLav],['Detrazioni familiari',Lq.det_familiari,L.dFam.tot],['Detrazioni oneri',Lq.det_oneri,L.oneri.det+L.altreDet],['IRPEF netta',Lq.irpef_netta,L.netta],['Addizionale regionale',Lq.addizionale_regionale_dovuta,L.regDov],['Addizionale comunale',Lq.addizionale_comunale_dovuta,L.comDov],['Risultato (+ debito, − credito)',Lq.risultato,L.risultato]];
    h+=`<p style="margin:10px 0 4px"><strong>Verifica del calcolo</strong> <span class="note">Agenzia delle Entrate e app, anno ${esc(ya)}</span></p><div class="scroll"><table><thead><tr><th>Voce</th><th class="n">Agenzia</th><th class="n">App</th><th class="n">Diff.</th></tr></thead><tbody>${V.map(([l,a,b])=>{const n=num(a);const df=n===null?null:b-n;return `<tr><td>${esc(l)}</td><td class="n">${n===null?'—':esc(eur(n))}</td><td class="n">${esc(eur(b))}</td><td class="n ${df!==null&&Math.abs(df)>1?'neg':''}">${df===null?'':esc(eur(df))}</td></tr>`}).join('')}</tbody></table></div>`}
  return h+'</div>'}
async function importPre(d){const P=d.estr.precompilato||{},ya=+P.anno_redditi||+d.estr.anno;if(!ya)return toast('Anno dei redditi non riconosciuto',false);
  const yb=Yof(ya),c=P.quadro_c||{};
  if(num(c.reddito_lavoro_dipendente)!==null)yb.red=Math.round(num(c.reddito_lavoro_dipendente));
  if(num(c.giorni_lavoro)!==null)yb.gg=num(c.giorni_lavoro);
  if(num(P.altri_redditi))yb.altri=num(P.altri_redditi);if(num(P.oneri_deducibili))yb.ded=num(P.oneri_deducibili);
  const nn=o=>Object.fromEntries(Object.entries(o).filter(([k,v])=>v!==null&&v!==undefined));
  yb.cu={...(yb.cu||{}),...nn({ritenute_irpef:num(c.ritenute_irpef),addizionale_regionale:num(c.addizionale_regionale),addizionale_comunale:num(c.add_com_acconto)!==null||num(c.add_com_saldo)!==null?(num(c.add_com_acconto)||0)+(num(c.add_com_saldo)||0):num(c.addizionale_comunale),add_com_acc:num(c.add_com_acconto),add_com_saldo:num(c.add_com_saldo),acconto_comunale_succ:num(c.acconto_comunale_succ),ti_erogato:num(c.ti_erogato)}),docId:d.id};
  const im=(P.immobili||[]).filter(x=>num(x.rend)!==null||num(x.can)!==null);
  if(im.length&&!(yb.imm||[]).length){yb.imm=im.map(x=>({des:x.des||'',rend:num(x.rend)??'',uso:M.USI[num(x.uso)]?num(x.uso):9,gg:num(x.gg)??'',perc:num(x.perc)??'',can:num(x.can)??'',com:x.com||'',ced:!!x.ced}));if(num(P.altri_redditi))yb.altri=Math.max(0,Math.round((num(P.altri_redditi)-M.fabbricati(yb.imm).irpef)*100)/100)||'';var immCed=im.some(x=>x.ced)}
  const dg=P.deducibili||{};for(const [k,s] of [['e21','e21'],['e22','e22'],['e23','e23'],['e24','e24'],['e26','e26'],['e27','e27_versati'],['prevCU','e27_dedotti_cu'],['e36','e36']])if(num(dg[s]))yb[k]=num(dg[s]);
  if(Object.keys(dg).some(k=>num(dg[k])))delete yb.ded;
  const ec=P.eccedenze||{};if(num(ec.irpef))yb.eccIrpef=num(ec.irpef);if(num(ec.add_reg))yb.eccReg=num(ec.add_reg);if(num(ec.add_com))yb.eccCom=num(ec.add_com);
  if(num(P.acconti_f24))yb.accF24=num(P.acconti_f24);if(num(P.crediti_g))yb.crediti=num(P.crediti_g);if(num(P.tassazione_separata_d7))yb.sepD7=num(P.tassazione_separata_d7);
  const ce=immCed?{acconti_versati:(P.cedolare||{}).acconti_versati}:(P.cedolare||{});if(num(ce.canoni_21))yb.ced21=num(ce.canoni_21);if(num(ce.canoni_10))yb.ced10=num(ce.canoni_10);if(num(ce.acconti_versati))yb.cedAcc=num(ce.acconti_versati);
  const fam=(P.familiari||[]).filter(f=>['coniuge','figlio','altro'].includes(f.tipo));
  if(fam.length&&!(S.prof.fam||[]).length)S.prof.fam=fam.map(f=>({tipo:f.tipo,nome:f.nome||'',eta:num(f.eta),mesi:num(f.mesi)??12,perc:num(f.perc)||100}));
  const ed=S.prof.edil||[];for(const b of (P.bonus_casa||[])){const it={tipo:M.EDIL[b.tipo]?b.tipo:'altro',des:b.des||'',anno:num(b.anno),imp:num(b.imp)||0,pc:true,perc:num(b.perc)??'',rate:num(b.rate)??'',docId:d.id};
    if(!ed.some(x=>x.tipo===it.tipo&&+x.anno===+it.anno&&Math.abs((+x.imp||0)-it.imp)<1))ed.push(it)}S.prof.edil=ed;
  const pre={};for(const o of (P.oneri||[])){if(!C[o.cat])continue;pre[o.cat]=((+pre[o.cat]||0)+(num(o.imp)||0)).toFixed(2)}
  S.prof.pre={...(S.prof.pre||{}),[ya]:{...((S.prof.pre||{})[ya]||{}),...pre}};
  let n=0;for(const [i,o] of (P.oneri||[]).entries()){const v=num(o.imp);if(!C[o.cat]||!(v>0))continue;await addSpesa({kind:'spesa',id:uid(),cat:o.cat,imp:v,data:ya+'-12-31',ben:C[o.cat].per?'Rigo '+(i+1):'',des:'Dal 730 precompilato',tra:true,docId:d.id,cons:true,prova:true,ts:Date.now(),hist:hist(null,'importata dal 730 precompilato')});n++}
  d.preApplied=true;$('anno').value=String(ya);fillProf();saveProf();await saveDoc(d);renderDocs();render();toast('Precompilato importato per il '+ya+(n?' ('+n+' voci di spesa)':''),false)}
const busy={}; // id doc -> messaggio di avanzamento
const files={}; // id doc -> File, solo in questa sessione
function renderDocs(){
  const docs=[...S.docs].sort((a,b)=>(b.ts||0)-(a.ts||0));
  $('docList').innerHTML=docs.map(d=>{
    const e=d.estr||null, open=d.url&&/^(https:\/\/|\/_blob\/)/.test(d.url);
    let body='';
    if(busy[d.id])body=`<p class="note">${esc(busy[d.id])}</p>`;
    else if(d.err)body=`<p class="warn">${esc(d.err)}</p>${files[d.id]||open?`<button class="link" data-read="${esc(d.id)}">Riprova la lettura</button>`:''}`;
    else if(e){
      body+=e.descrizione?`<p style="margin:4px 0">${esc(e.descrizione)}</p>`:'';
      if(e.note)body+=`<p class="note" style="margin:4px 0">${esc(e.note)}</p>`;
      if(e.cu&&!d.cuApplied){const c=e.cu;const F=[['Datore',c.datore,0],['Reddito lavoro dipendente',c.reddito_lavoro_dipendente,1],['Giorni di lavoro',c.giorni_lavoro,2],['Ritenute IRPEF',c.ritenute_irpef,1],['Addizionale regionale',c.addizionale_regionale,1],['Addizionale comunale (acconto + saldo)',(num(c.acconto_addizionale_comunale)||0)+(num(c.saldo_addizionale_comunale)||0),1]];
        body+=`<div class="prop"><strong>Dati della CU</strong><table><tbody>${F.map(([l,v,t])=>`<tr><td>${esc(l)}</td><td class="n">${v===null||v===undefined||v===''?'—':t===1?esc(eur(num(v)||0)):esc(v)}</td></tr>`).join('')}</tbody></table><div class="row"><button data-cu="${esc(d.id)}">Usa questi dati nel profilo</button><button class="ghost" data-cux="${esc(d.id)}">Ignora</button></div></div>`}
      if(e.precompilato)body+=prePanel(d);
      else if(e.tipo==='precompilato')body+=`<p class="warn" style="margin:4px 0">Letto con la versione precedente, che non usava la pagina di sintesi. Premi "Rileggi con Claude" per ricavarne i dati.</p>`;
      const bc=(e.bonus_casa||[]);
      if(bc.length&&!d.bcApplied)body+=`<div class="prop"><strong>Lavori per il bonus casa</strong><table><tbody>${bc.map(b=>`<tr><td>${esc((M.EDIL[b.tipo]||M.EDIL.altro).n)}${b.des?', '+esc(b.des):''}</td><td>${esc(b.anno??'')}</td><td class="n">${esc(eur(num(b.imp)||0))}</td></tr>`).join('')}</tbody></table><div class="row"><button data-bc="${esc(d.id)}">Aggiungi ai bonus casa</button></div></div>`;
      const sp=(e.spese||[]).filter((s,i)=>!(d.done||[]).includes(i));
      if(sp.length){body+=`<div class="prop"><strong>Spese trovate</strong> <span class="note">controlla e correggi prima di aggiungerle</span><div class="scroll"><table class="stack"><thead><tr><th></th><th>Categoria</th><th>Data</th><th>Descrizione</th><th>Per chi</th><th class="n">Importo</th></tr></thead><tbody>${(e.spese||[]).map((s,i)=>(d.done||[]).includes(i)?'':`<tr data-doc="${esc(d.id)}" data-i="${i}"><td><input type="checkbox" class="sel" checked aria-label="Includi" style="width:22px;min-height:22px"></td><td><select class="pc">${catOpts(C[s.cat]?s.cat:'san')}</select></td><td><input class="pd" type="date" value="${esc(/^\d{4}-\d{2}-\d{2}$/.test(s.data||'')?s.data:today())}"></td><td><input class="pe" value="${esc(s.des||'')}"></td><td><input class="pb" value="${esc(s.ben||'')}" list="persone"></td><td class="n"><input class="pi" type="number" step="0.01" min="0" value="${esc(num(s.imp)??'')}"></td></tr>`).join('')}</tbody></table></div><div class="row"><button data-add="${esc(d.id)}">Aggiungi le spese selezionate</button></div></div>`}
      else if(!e.precompilato&&!(e.cu&&!d.cuApplied)&&!(bc.length&&!d.bcApplied))body+=`<p class="note">${(d.done||[]).length?'Dati già registrati.':'Nessuna spesa detraibile trovata.'}</p>`;
    }else body=`<p class="note">Non ancora letto.</p>${files[d.id]||open?`<button class="link" data-read="${esc(d.id)}">Leggi con Claude</button>`:''}`;
    return `<div class="doc"><h3>${esc(d.name)} ${e&&e.tipo?`<span class="pill">${esc(TIPI[e.tipo]||e.tipo)}</span>`:''}</h3><div class="meta">Caricato il ${esc(new Date(d.ts||0).toLocaleDateString("it-IT"))}${open?` · <button class="link" data-open="${esc(d.id)}">Apri</button>`:d.local?' · non archiviato online':''}${e&&(open||files[d.id])&&!busy[d.id]?` · <button class="link" data-read="${esc(d.id)}">Rileggi con Claude</button>`:''} · <button class="link" data-rm="${esc(d.id)}">Elimina</button></div>${body}</div>`;
  }).join('')||'<p class="note">Nessun documento caricato.</p>';
}
async function saveDoc(d){const i=S.docs.findIndex(x=>x.id===d.id);if(i>=0)S.docs[i]=d;else S.docs.push(d);try{await S.put(d)}catch(e){}}
async function handleFiles(list){
  for(const file of list){
    if(!/^(application\/pdf|image\/(jpeg|png|webp))$/.test(file.type)){toast('Formato non supportato: '+file.name,false);continue}
    const d={kind:'doc',id:uid('d'),name:file.name,type:file.type,size:file.size,ts:Date.now()};
    files[d.id]=file;busy[d.id]='Carico il file nell\'archivio…';S.docs.push(d);renderDocs();
    try{const up=await M.docs.upload(file);if(up)Object.assign(d,up);else d.local=true}catch(e){d.local=true}
    await saveDoc(d);
    await readDoc(d);
  }
}
async function fileOf(d){if(files[d.id])return files[d.id];
  if(!d.url||!/^(https:\/\/|\/_blob\/)/.test(d.url))return null;
  const r=await fetch(d.url);if(!r.ok)throw new Error('archivio non raggiungibile ('+r.status+')');
  const b=await r.blob();return files[d.id]=new File([b],d.name||'documento',{type:d.type||b.type})}
async function openDoc(d){const V=$('viewer'),B=$('vB');$('vT').textContent=d.name||'Documento';$('vN').textContent='Apro il documento…';B.innerHTML='';V.hidden=false;$('vX').focus();
  try{const f=await fileOf(d);if(!f)throw new Error('il file non è nell\'archivio online');
    if(f.type.startsWith('image/')){const i=new Image();i.alt=d.name||'';i.src=URL.createObjectURL(f);B.appendChild(i);$('vN').textContent='';return}
    const lib=await M.docs.pdfjs();const pdf=await lib.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false}).promise;
    for(let p=1;p<=pdf.numPages&&!V.hidden;p++){$('vN').textContent='pagina '+p+' di '+pdf.numPages;const pg=await pdf.getPage(p);const w=Math.min(1100,B.clientWidth-32)||800;const v0=pg.getViewport({scale:1});const vp=pg.getViewport({scale:w/v0.width*(window.devicePixelRatio||1)});
      const cv=document.createElement('canvas');cv.width=vp.width;cv.height=vp.height;cv.style.width=w+'px';B.appendChild(cv);await pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise}
    $('vN').textContent=pdf.numPages+(pdf.numPages===1?' pagina':' pagine')}
  catch(e){$('vN').textContent='';B.innerHTML=`<p class="warn">Non riesco ad aprire il documento: ${esc((e&&e.message)||e)}</p>`}}
const closeV=()=>{$('viewer').hidden=true;$('vB').innerHTML=''};
$('vX').addEventListener('click',closeV);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('viewer').hidden)closeV()});
async function readDoc(d){
  let file=null;try{file=await fileOf(d)}catch(e){d.err='Non riesco a riprendere il file: '+e.message;renderDocs();return}
  if(!file)return;
  delete d.err;busy[d.id]='Leggo il documento…';renderDocs();
  try{
    const rd=await M.docs.read(file,m=>{busy[d.id]=m;renderDocs()});
    busy[d.id]='Claude sta analizzando il documento…';renderDocs();
    const v=await M.docs.ask(d.name,rd);
    if(!v)throw new Error('Risposta non leggibile.');
    d.estr={precompilato:v.precompilato||null,tipo:v.tipo,descrizione:v.descrizione,anno:v.anno,cu:v.cu||null,spese:Array.isArray(v.spese)?v.spese.slice(0,60):[],bonus_casa:Array.isArray(v.bonus_casa)?v.bonus_casa.slice(0,10):[],note:v.note};
    d.done=[];delete d.preApplied;delete d.cuApplied;delete d.bcApplied;
  }catch(e){d.err=e&&e.code==='rate_limited'?'Troppe richieste: riprova tra qualche minuto.':(e&&e.code==='not_granted')?'Lettura automatica non autorizzata: puoi inserire i dati a mano.':'Lettura non riuscita: '+((e&&e.message)||e)}
  delete busy[d.id];await saveDoc(d);renderDocs();
}
$('file').addEventListener('change',e=>{handleFiles([...e.target.files]);e.target.value=''});
const drop=$('drop');
['dragenter','dragover'].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.add('on')}));
['dragleave','drop'].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.remove('on')}));
drop.addEventListener('drop',e=>handleFiles([...e.dataTransfer.files]));
$('docList').addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;const ds=b.dataset;
  const d=S.docs.find(x=>x.id===(ds.read||ds.cu||ds.cux||ds.add||ds.rm||ds.bc||ds.pre||ds.open));if(!d)return;
  if(ds.open)return openDoc(d);
  if(ds.pre)await importPre(d);
  if(ds.bc){S.prof.edil=[...(S.prof.edil||[]),...(d.estr.bonus_casa||[]).map(b=>({tipo:M.EDIL[b.tipo]?b.tipo:'altro',des:b.des||'',anno:num(b.anno)||+$('anno').value,imp:num(b.imp)||0,pc:true,perc:'',rate:'',docId:d.id}))];
    d.bcApplied=true;renderEd();saveProf();await saveDoc(d);renderDocs();render();toast('Interventi aggiunti ai bonus casa',false)}
  if(ds.read)readDoc(d);
  if(ds.cux){d.cuApplied=true;await saveDoc(d);renderDocs()}
  if(ds.cu){const c=d.estr.cu||{};const ya=+d.estr.anno;if(ya===2025||ya===2026){$('anno').value=String(ya);S.prof.anno=String(ya)}const p=Y();
    if(num(c.reddito_lavoro_dipendente)!==null)p.red=Math.round(num(c.reddito_lavoro_dipendente));
    if(num(c.giorni_lavoro)!==null)p.gg=num(c.giorni_lavoro);
    p.cu={...(p.cu||{}),datore:c.datore||'',ritenute_irpef:num(c.ritenute_irpef),addizionale_regionale:num(c.addizionale_regionale),add_com_acc:num(c.acconto_addizionale_comunale),add_com_saldo:num(c.saldo_addizionale_comunale),addizionale_comunale:(num(c.acconto_addizionale_comunale)||0)+(num(c.saldo_addizionale_comunale)||0),acconto_comunale_succ:num(c.acconto_addizionale_comunale_anno_successivo),ti_erogato:num(c.trattamento_integrativo_erogato),docId:d.id};
    d.cuApplied=true;fillProf();saveProf();await saveDoc(d);renderDocs();render();toast('Dati della CU salvati per l\'anno '+$('anno').value,false)}
  if(ds.add){const rows=[...$('docList').querySelectorAll(`tr[data-doc="${CSS.escape(d.id)}"]`)];const done=new Set(d.done||[]);let n=0;
    for(const tr of rows){if(!tr.querySelector('.sel').checked)continue;const imp=parseFloat(tr.querySelector('.pi').value);if(!(imp>0))continue;const i=+tr.dataset.i;const s=d.estr.spese[i]||{};
      await addSpesa({kind:'spesa',id:uid(),cat:tr.querySelector('.pc').value,imp,data:tr.querySelector('.pd').value||today(),ben:tr.querySelector('.pb').value.trim(),des:tr.querySelector('.pe').value.trim(),tra:s.tra!==false,docId:d.id,ts:Date.now(),hist:hist(null,'creata dal documento '+d.name)});done.add(i);n++}
    d.done=[...done];await saveDoc(d);renderDocs();render();toast(n+(n===1?' spesa aggiunta':' spese aggiunte'),false)}
  if(ds.rm){if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Conferma eliminazione';setTimeout(()=>{if(b.isConnected){b.dataset.sure='';b.textContent='Elimina'}},4000);return}
    S.docs=S.docs.filter(x=>x!==d);renderDocs();try{await S.del(d.id);if(d.assetId)await M.docs.remove(d.assetId)}catch(err){}
    toast('Documento eliminato (le spese già registrate restano)',false)}
});

/* ---------- controllo fiscale ---------- */
$('ctlReq').innerHTML=[...CATS,{k:'edil',n:'Bonus casa'}].map(c=>`<p><strong>${esc(c.n)}.</strong> ${esc(M.REQ[c.k]||'')}</p>`).join('');
function renderCtl(){const y=+$('anno').value,A=M.audit(S.items,S.prof,y);
  $('ctlFigs').innerHTML=`<div class="kpi"><b>${A.score}%</b><span>dell'importo è documentato e detraibile</span></div><div class="kpi"><b>${A.err}</b><span>spese con problemi bloccanti</span></div><div class="kpi"><b>${A.warn}</b><span>spese con documenti da completare</span></div><div class="kpi"><b>${esc(M.conservaFino(y))}</b><span>conserva i documenti ${y} fino a questa data</span></div>`;
  $('ctlMod').innerHTML=A.mod.length?`<p class="warn" style="margin-top:12px"><strong>Voci diverse dal precompilato:</strong> ${A.mod.map(m=>esc(m.c.n)+' ('+(m.d>0?'+':'')+esc(eur(m.d))+')').join('; ')}. Se modifichi il precompilato, l'Agenzia può chiedere i documenti di queste voci; se lo accetti senza modifiche, gli oneri comunicati da terzi non sono soggetti a controllo formale.</p>`:'';
  const bad=A.rows.filter(r=>r.iss.length);
  $('ctlList').innerHTML=bad.length?bad.map(r=>`<div class="iss"><div class="t">${esc(r.c.n)}: ${esc(r.i.des||'senza descrizione')}, ${esc(eur(+r.i.imp||0))}${r.i.data&&r.i.data.length>4?', '+esc(fmtD(r.i.data)):''}</div><ul>${r.iss.map(x=>`<li class="${x.g}">${esc(x.t)}</li>`).join('')}</ul>${r.i.id!=='edil'?`<div class="row" style="margin-top:4px">${!r.i.docId&&!r.i.cons?`<button class="link" data-cons="${esc(r.i.id)}">Ho l'originale</button>`:''}${r.i.tra&&!r.i.prova?`<button class="link" data-prova="${esc(r.i.id)}">Ho la prova del pagamento</button>`:''}<button class="link" data-e="${esc(r.i.id)}">Modifica</button></div>`:''}</div>`).join(''):'<p class="ok">Nessuna anomalia per quest\'anno.</p>'}
$('ctlList').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.e){$('list').querySelector(`[data-e="${CSS.escape(b.dataset.e)}"]`)?.click();return}
  const id=b.dataset.cons||b.dataset.prova;const it=S.items.find(x=>x.id===id);if(!it)return;
  const k=b.dataset.cons?'cons':'prova';const n={...it,[k]:true,hist:hist(it,k==='cons'?'documento originale conservato':'prova del pagamento conservata')};await addSpesa(n);render()});
/* facsimile 730 */
for(const el of document.querySelectorAll('[data-an]'))el.addEventListener('input',()=>{S.prof.anag={...(S.prof.anag||{}),[el.dataset.an]:el.dataset.an==='cf'?el.value.toUpperCase():el.value};saveProf()});
const fillAn=()=>{for(const el of document.querySelectorAll('[data-an]'))el.value=(S.prof.anag||{})[el.dataset.an]||''};
const modHtml=()=>M.modello(S.items,S.prof,+$('anno').value,S.docs);
$('modShow').addEventListener('click',()=>{const f=$('modFrame');f.srcdoc=modHtml();f.hidden=false;f.scrollIntoView({behavior:'smooth',block:'start'})});
$('modPdf').addEventListener('click',async()=>{const b=$('modPdf');b.disabled=true;b.textContent='Preparo il PDF…';
  try{const jsPDF=await M.pdfLib();const buf=M.modelloPdf(jsPDF,S.items,S.prof,+$('anno').value,S.docs);await save('730-facsimile-redditi-'+$('anno').value+'.pdf',buf,'application/pdf')}
  catch(e){toast('PDF non riuscito: '+((e&&e.message)||e),false)}finally{b.disabled=false;b.textContent='Scarica in PDF'}});
$('modDl').addEventListener('click',()=>save('730-facsimile-redditi-'+$('anno').value+'.html',modHtml(),'text/html'));
$('anno').addEventListener('change',()=>{if(!$('modFrame').hidden)$('modFrame').srcdoc=modHtml()});
/* fascicolo */
function fascicolo(){const y=+$('anno').value,L=M.liquida(S.items,S.prof,y),A=M.audit(S.items,S.prof,y);const docName=id=>{const d=S.docs.find(x=>x.id===id);return d?d.name:''};
  const fd=ts=>new Date(ts).toLocaleString('it-IT');
  const byCat=CATS.map(c=>({c,its:A.rows.filter(r=>r.c.k===c.k)})).filter(g=>g.its.length);
  const st=r=>r.iss.some(x=>x.g==='err')?'DA SISTEMARE':r.iss.some(x=>x.g==='warn')?'da completare':'completa';
  const row=r=>`<tr><td>${esc(fmtD(r.i.data))}</td><td>${esc(r.i.des||'')}</td><td>${esc(r.i.ben||'')}</td><td class="n">${esc(eur(+r.i.imp||0))}</td><td>${r.i.tra?'sì':'no'}</td><td>${esc(docName(r.i.docId)||(r.i.cons?'originale conservato':'—'))}</td><td>${r.i.prova?'sì':'—'}</td><td>${esc(st(r))}</td><td>${esc((r.i.hist||[]).map(h=>fd(h.ts)+' '+h.a).join('; '))}</td></tr>`;
  const liq=[['Reddito complessivo',L.rc],['IRPEF lorda',L.lorda],['Detrazione lavoro dipendente',L.dLav],['Detrazioni familiari',L.dFam.tot],['Detrazioni oneri e bonus casa',L.oneri.det],['IRPEF netta',L.netta],['Ritenute',L.rit],['Saldo IRPEF',L.irpefSaldo],['Addizionale regionale (saldo)',L.regSaldo],['Addizionale comunale (saldo)',L.comSaldo],['Acconti',L.accIrpef+L.accCom],['Risultato (+ debito, − credito)',L.risultato]];
  return `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><title>Fascicolo 730 redditi ${y}</title><style>body{font:14px/1.5 system-ui,sans-serif;margin:24px;color:#14161a}h1{font:28px Georgia,serif}h2{font:20px Georgia,serif;margin-top:28px;border-bottom:2px solid #0b5d63}table{border-collapse:collapse;width:100%;margin:8px 0}td,th{border-bottom:1px solid #ccc;padding:4px 6px;text-align:left;vertical-align:top}.n{text-align:right;white-space:nowrap}.w{color:#9a3b12}@media print{body{margin:0}}</style></head><body>
<h1>Fascicolo per il 730, redditi ${y}</h1><p>Generato il ${esc(fd(Date.now()))} dall'app "Il mio 730". Stima indicativa, non sostituisce il prospetto ufficiale. Documenti da conservare fino al ${esc(M.conservaFino(y))}.</p>
<p>Spese documentate e detraibili: <strong>${A.score}%</strong> dell'importo. Spese da sistemare: ${A.err}; da completare: ${A.warn}.</p>
<h2>Prospetto di liquidazione (stima)</h2><table>${liq.map(([a,b])=>`<tr><td>${esc(a)}</td><td class="n">${esc(eur(b||0))}</td></tr>`).join('')}</table>
${A.mod.length?`<h2>Voci modificate rispetto al precompilato</h2><table><tr><th>Categoria</th><th class="n">Precompilato</th><th class="n">Dichiarato</th><th class="n">Differenza</th></tr>${A.mod.map(m=>`<tr><td>${esc(m.c.n)}</td><td class="n">${esc(eur(m.pre))}</td><td class="n">${esc(eur(m.mine))}</td><td class="n">${esc(eur(m.d))}</td></tr>`).join('')}</table>`:''}
<h2>Familiari a carico</h2><table>${(S.prof.fam||[]).map(f=>`<tr><td>${esc(FAMT[f.tipo]||f.tipo)}</td><td>${esc(f.nome||'')}</td><td>${f.eta!=null&&f.eta!==''?esc(f.eta)+' anni':''}</td><td>${esc(f.mesi??12)} mesi</td><td>${esc(f.perc||100)}%</td></tr>`).join('')||'<tr><td>Nessuno</td></tr>'}</table>
<h2>Spese per categoria</h2>${byCat.map(g=>`<h3>${esc(g.c.n)}</h3><p><em>Da conservare:</em> ${esc(M.REQ[g.c.k]||'')}</p><table><tr><th>Data</th><th>Descrizione</th><th>Per chi</th><th class="n">Importo</th><th>Tracciabile</th><th>Documento</th><th>Prova pag.</th><th>Stato</th><th>Registro</th></tr>${g.its.map(row).join('')}</table>`).join('')||'<p>Nessuna spesa.</p>'}
<h2>Bonus casa</h2><table><tr><th>Tipo</th><th>Descrizione</th><th>Anno spesa</th><th class="n">Importo</th><th>Rate</th></tr>${(S.prof.edil||[]).map(e=>`<tr><td>${esc((M.EDIL[e.tipo]||M.EDIL.altro).n)}</td><td>${esc(e.des||'')}</td><td>${esc(e.anno||'')}</td><td class="n">${esc(eur(+e.imp||0))}</td><td>${esc(e.rate||(M.EDIL[e.tipo]||M.EDIL.altro).rate)}</td></tr>`).join('')||'<tr><td>Nessuno</td></tr>'}</table><p><em>Da conservare:</em> ${esc(M.REQ.edil)}</p>
<h2>Anomalie</h2><ul>${A.rows.filter(r=>r.iss.length).map(r=>`<li><strong>${esc(r.c.n)}, ${esc(r.i.des||'')} (${esc(eur(+r.i.imp||0))})</strong>: ${r.iss.map(x=>`<span class="${x.g==='err'?'w':''}">${esc(x.t)}</span>`).join(' ')}</li>`).join('')||'<li>Nessuna</li>'}</ul>
<h2>Documenti in archivio</h2><ul>${S.docs.map(d=>`<li>${esc(d.name)}, caricato il ${esc(fd(d.ts||0))}</li>`).join('')||'<li>Nessuno</li>'}</ul>
</body></html>`}
function csv(){const y=+$('anno').value,A=M.audit(S.items,S.prof,y);const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  return '\ufeff'+['Data;Categoria;Descrizione;Per chi;Importo;Tracciabile;Documento;Prova pagamento;Anomalie',...A.rows.filter(r=>r.i.id!=='edil').map(r=>[r.i.data,r.c.n,r.i.des,r.i.ben,(+r.i.imp||0).toFixed(2).replace('.',','),r.i.tra?'sì':'no',(S.docs.find(d=>d.id===r.i.docId)||{}).name||(r.i.cons?'originale':''),r.i.prova?'sì':'',r.iss.map(x=>x.t).join(' | ')].map(q).join(';'))].join('\r\n')}
let dlP=null;const dl=()=>dlP||(dlP=(window.claude&&claude.use)?claude.use('downloads'):Promise.resolve(null));
async function save(filename,data,type){let d=null;try{d=await dl()}catch(e){}
  if(!d)return toast('Il download non è disponibile in questa vista: apri l\'app da claude.ai nel browser',false);
  try{await d.save({filename,data:new Blob([data],{type})});toast('File salvato: '+filename,false)}
  catch(e){toast(e&&e.code==='declined'?'Download annullato':e&&e.code==='rate_limited'?'Attendi un momento e riprova':'Download non riuscito: usa "Copia il fascicolo"',false)}}
$('dlHtml').addEventListener('click',()=>save('fascicolo-730-redditi-'+$('anno').value+'.html',fascicolo(),'text/html'));
$('dlCsv').addEventListener('click',()=>save('spese-730-redditi-'+$('anno').value+'.csv',csv(),'text/csv'));
$('cpFasc').addEventListener('click',async()=>{const t=document.createElement('div');t.innerHTML=fascicolo().replace(/^[\s\S]*<body>|<\/body>[\s\S]*$/g,'');try{await navigator.clipboard.writeText(t.innerText);toast('Fascicolo copiato',false)}catch(e){toast('Copia non consentita qui',false)}});

render();renderDocs();
S.load().then(mode=>{
  status(mode==='db'?'Dati salvati nel tuo account, privati e disponibili su ogni dispositivo.':'Archivio online non raggiungibile: i dati restano solo in questo browser.');
  if(S.prof.anno&&[...$('anno').options].some(o=>o.value===String(S.prof.anno)))$('anno').value=String(S.prof.anno);
  migrate();fillProf();fillAn();render();renderDocs();
});
}
