/* Documenti: caricamento nell'archivio dell'artifact e lettura dei dati con Claude. */
window.M730 = window.M730 || {};
(function(M){
const D=M.docs={};
let pdfP=null;
const addScript=src=>new Promise((ok,ko)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>ko(new Error('Impossibile caricare '+src));document.head.appendChild(s)});
D.pdfjs=function(){ // pdf.js gira nel thread principale: il worker è caricato come script (nessun Worker esterno)
  if(!pdfP)pdfP=addScript('js/vendor/pdf.min.js').then(()=>addScript('js/vendor/pdf.worker.min.js')).then(()=>window.pdfjsLib);
  return pdfP;
};
const toBlob=(cv,q)=>new Promise(r=>cv.toBlob(r,'image/jpeg',q||.85));
async function shrink(file,max){ // immagini a max lato 'max' px, in JPEG
  const bmp=await createImageBitmap(file);const k=Math.min(1,max/Math.max(bmp.width,bmp.height));
  const cv=document.createElement('canvas');cv.width=Math.round(bmp.width*k);cv.height=Math.round(bmp.height*k);
  cv.getContext('2d').drawImage(bmp,0,0,cv.width,cv.height);return toBlob(cv)}
/* Ritorna {text, images[]}: testo dal PDF, oppure immagini delle pagine se è una scansione */
D.read=async function(file,onStep){
  if(file.type.startsWith('image/'))return {text:'',images:[await shrink(file,2000)]};
  if(file.type!=='application/pdf')return {text:await file.text(),images:[]};
  onStep&&onStep('Apro il PDF…');
  const lib=await D.pdfjs();
  const pdf=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise;
  const n=Math.min(pdf.numPages,30);let text='';
  for(let p=1;p<=n;p++){const pg=await pdf.getPage(p);const tc=await pg.getTextContent();
    let line='',lastY=null;for(const it of tc.items){const y=it.transform?it.transform[5]:0;if(lastY!==null&&Math.abs(y-lastY)>2){text+=line.trim()+'\n';line=''}line+=it.str+' ';lastY=y}
    text+=line.trim()+'\n--- fine pagina '+p+' ---\n'}
  if(text.replace(/[\s\-]|fine pagina \d+/g,'').length>80)return {text:text.slice(0,90000),images:[]};
  onStep&&onStep('Il PDF è una scansione: preparo le immagini…');
  const images=[];
  for(let p=1;p<=Math.min(pdf.numPages,4);p++){const pg=await pdf.getPage(p);const vp0=pg.getViewport({scale:1});const vp=pg.getViewport({scale:Math.min(2.2,1800/Math.max(vp0.width,vp0.height))});
    const cv=document.createElement('canvas');cv.width=vp.width;cv.height=vp.height;await pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;images.push(await toBlob(cv))}
  return {text:'',images};
};
D.prompt=function(name,text){
  const cats=M.CATS.map(c=>c.k+' = '+c.n).join('; ');
  return `Sei un assistente fiscale italiano. Analizza il documento allegato (file "${name}") per la dichiarazione dei redditi 730 di un lavoratore dipendente.
Rispondi SOLO con un oggetto JSON, senza testo attorno, con questa forma:
{"tipo":"CU"|"precompilato"|"spesa"|"mutuo"|"bonus_casa"|"altro","descrizione":"breve descrizione del documento","anno":numero o null (anno dei REDDITI a cui si riferisce: per la CU 2026 o il 730/2026 è 2025),
 "cu":null oppure {"datore":"", "reddito_lavoro_dipendente":numero (punto 1 o 2 della CU), "giorni_lavoro":numero (punto 6 o 7), "ritenute_irpef":numero (punto 21), "addizionale_regionale":numero (punto 22), "acconto_addizionale_comunale":numero (punto 26), "saldo_addizionale_comunale":numero (punto 27), "acconto_addizionale_comunale_anno_successivo":numero (punto 29), "trattamento_integrativo_erogato":numero (punto 391), "oneri_19_nel_cu":numero o null},
 "spese":[{"cat":"codice categoria","imp":numero in euro,"data":"AAAA-MM-GG","des":"descrizione breve","ben":"intestatario o beneficiario se indicato, altrimenti vuoto","tra":true se pagato con carta/bancomat/bonifico o non indicato, false se risulta in contanti}],
 "precompilato":null oppure (per un modello 730, un 730 precompilato, il prospetto 730-3 o anche solo la pagina "Dati di sintesi" della precompilata: in quel caso compila solo i campi presenti e metti null negli altri) {"anno_redditi":numero (anno dei redditi, es. 2025 per il 730/2026),"sintesi":true se è solo una pagina di riepilogo senza il modello completo,
   "quadro_c":{"reddito_lavoro_dipendente":numero,"giorni_lavoro":numero,"ritenute_irpef":numero,"addizionale_regionale":numero,"add_com_acconto":numero (rigo C11),"add_com_saldo":numero (rigo C12),"acconto_comunale_succ":numero,"ti_erogato":numero},
   "altri_redditi":numero (fabbricati e altri redditi IRPEF, escluso lavoro dipendente),"oneri_deducibili":numero (quadro E sezione II, esclusi i contributi già dedotti dal datore di lavoro nella CU, come la previdenza complementare trattenuta in busta paga),
   "familiari":[{"tipo":"coniuge"|"figlio"|"altro","nome":"","eta":numero (età al 31/12 dell'anno dei redditi, dal codice fiscale),"mesi":numero,"perc":numero (100 o 50)}],
   "oneri":[{"cat":"codice categoria","imp":numero (totale spesa del rigo, prima di franchigie; per le spese sanitarie somma tutte le voci comunicate dal Sistema Tessera Sanitaria e togli i rimborsi dello stesso anno comunicati dai fondi sanitari)}],
   "bonus_casa":[{"tipo":"ristr"|"eco"|"mob"|"barr"|"sism"|"sup"|"altro","anno":numero (anno della spesa),"imp":numero (spesa totale),"rate":numero,"perc":numero (percentuale),"des":""}],
   "cedolare":{"canoni_21":numero,"canoni_10":numero,"acconti_versati":numero},
   "immobili":[{"des":"indirizzo o descrizione","rend":numero (rendita catastale, col.1),"uso":numero (utilizzo, col.2),"gg":numero,"perc":numero,"can":numero (canone annuo, col.6),"com":"codice comune","ced":true se cedolare secca}],
   "deducibili":{"e21":numero,"e22":numero,"e23":numero,"e24":numero,"e26":numero,"e27_versati":numero,"e27_dedotti_cu":numero,"e36":numero},
   "eccedenze":{"irpef":numero,"add_reg":numero,"add_com":numero},"acconti_f24":numero,"crediti_g":numero,"tassazione_separata_d7":numero,
   "liquidazione":{"reddito_complessivo":numero,"irpef_lorda":numero,"det_lavoro":numero,"det_familiari":numero,"det_oneri":numero (19% e altre percentuali, bonus casa compresi),"irpef_netta":numero,"ritenute":numero,"saldo_irpef":numero (positivo debito, negativo credito),"addizionale_regionale_dovuta":numero,"addizionale_comunale_dovuta":numero,"acconto_irpef":numero,"acconto_comunale":numero,"risultato":numero (positivo se da pagare, negativo se rimborso)}},
 "note":"dubbi o avvertenze, in italiano, brevi"}
Codici categoria ammessi: ${cats}. Per una certificazione interessi del mutuo usa tipo "mutuo" e una spesa "mut" con gli interessi pagati. Per scontrini di farmacia usa "san". Per ricevute di donazioni usa "onl" (ONLUS), "par" (partiti), "ets" (enti del Terzo settore, APS) o "odv" (organizzazioni di volontariato). Per fatture di lavori edilizi, ecobonus o acquisto mobili usa tipo "bonus_casa" e aggiungi "bonus_casa":[{"tipo":"ristr"|"eco"|"mob"|"barr"|"sism"|"sup"|"altro","imp":numero,"anno":numero,"des":""}] senza inserirle in "spese". Se una voce non è detraibile non includerla. Per un 730 precompilato, anche solo la pagina di sintesi, compila "precompilato" e lascia "spese" vuoto. Una erogazione liberale indicata come deducibile va in "oneri_deducibili", non in "oneri". Rimborsi di spese di anni precedenti (tassazione separata) vanno solo nelle note. Importi con il punto decimale, senza simbolo dell'euro. Se un dato manca usa null.
${text?'\nTESTO ESTRATTO DAL DOCUMENTO:\n'+text:'\nIl documento è nelle immagini allegate.'}`;
};
let sampleP=null;
D.sample=()=>sampleP||(sampleP=(window.claude&&claude.use)?claude.use('sample'):Promise.resolve(null));
D.ask=async function(name,read){
  const sample=await D.sample();
  if(!sample)throw Object.assign(new Error('La lettura automatica non è disponibile in questa vista.'),{code:'not_granted'});
  const opts={modelTier:'default'};
  if(read.images.length){const lim=await sample.limits().catch(()=>null);if(!lim||!lim.images)throw new Error('Questa vista non può inviare immagini a Claude: carica un PDF con testo.');opts.images=read.images}
  const v=await sample.json(D.prompt(name,read.text),opts);
  return (v&&typeof v==='object')?v:null;
};
let assetsP=null;
D.upload=async function(file){
  if(!assetsP)assetsP=(window.claude&&claude.use)?claude.use('assets'):Promise.resolve(null);
  const a=await assetsP;if(!a)return null;
  const r=await a.upload(file);return {assetId:r.id,url:r.url};
};
D.remove=async function(assetId){const a=await assetsP;if(a&&assetId)await a.delete(assetId)};
})(M730);
