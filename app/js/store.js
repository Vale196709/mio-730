/* Archivio: database privato dell'artifact (data/users/<id>/), oppure localStorage se non disponibile. */
window.M730 = window.M730 || {};
(function(M){
const LK='mio730';
const S=M.store={mode:'none',db:null,cp:'',items:[],docs:[],prof:{red:'',fig:0,dis:false,mpre:true,gg:365,pre:{},cu:{},defPreset:'lazio-roma'}};
const lsSave=()=>{try{localStorage.setItem(LK,JSON.stringify({items:S.items,docs:S.docs,prof:S.prof}))}catch(e){}};
S.put=async function(o){if(S.mode==='db')await S.db.doc(S.cp+'/'+o.id).set(o);else lsSave()};
S.del=async function(id){if(S.mode==='db')await S.db.doc(S.cp+'/'+id).delete();else lsSave()};
let pT=null;
S.saveProf=function(onErr){clearTimeout(pT);pT=setTimeout(async()=>{if(S.mode==='db'){try{await S.db.doc(S.cp+'/profilo').set({kind:'profilo',id:'profilo',...S.prof})}catch(e){onErr&&onErr()}}else lsSave()},700)};
const tmo=(p,ms)=>Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(new Error('timeout')),ms))]);
S.load=async function(){
  try{
    const r=await tmo((async()=>{
      if(!window.claude||!claude.use)return null;
      const [d,u]=await Promise.all([claude.use('db'),claude.use('user')]);
      if(!d||!u)return null;
      return {d,id:await u.id()};
    })(),10000);
    if(r){
      S.db=r.d;S.cp='data/users/'+r.id;
      const snap=await tmo(S.db.collection(S.cp).get(),10000);
      const it=[],dc=[];
      for(const s of snap.docs){const v=s.data();
        if(v.kind==='profilo'){const {kind,id,...p}=v;S.prof={...S.prof,...p,pre:{...(p.pre||{})},cu:{...(p.cu||{})}}}
        else if(v.kind==='spesa')it.push({...v});else if(v.kind==='doc')dc.push({...v})}
      S.items=it;S.docs=dc;S.mode='db';return S.mode;
    }
  }catch(e){}
  S.mode='local';
  try{const o=JSON.parse(localStorage.getItem(LK)||'null');if(o){S.items=o.items||[];S.docs=o.docs||[];S.prof={...S.prof,...(o.prof||{})}}}catch(e){}
  return S.mode;
};
})(M730);
