// A sua seleção de capítulos: guardada no aparelho e na nuvem (Firestore, documento estudo/receita_plano).
(function(g){
const CHAVE='receita_selecao_v1';
const hoje=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const ler=()=>{try{return JSON.parse(localStorage.getItem(CHAVE))}catch(e){return null}};
const gravar=e=>localStorage.setItem(CHAVE,JSON.stringify(e));
// aplica a seleção sobre os cursos; capítulo novo (que você ainda não viu) segue a sugestão
function cursosCom(C,e){
  if(!e)return C;
  return C.map(c=>{const s=e.sel[c.n];if(!s||(e.versao||0)<(c.versao||0))return c;   // marcação nova feita por pedido seu vale sobre a antiga
    const vistos=e.conhecidos[c.n]||[];
    return{...c,sel:c.ch.map((x,j)=>(s.includes(x[0])||(!vistos.includes(x[0])&&c.sel.includes(j)))?j:-1).filter(j=>j>=0)}});
}
// quando o plano é refeito a pedido, os dias até o corte passam a ser os novos (uma vez só)
function refazer(e,padrao){
  if(!padrao.refeito||(e.refeito||0)>=padrao.refeito)return;
  e.fixos=ate(padrao,padrao.corte);e.refeito=padrao.refeito;e.em=Date.now();gravar(e);
}
const planoDe=(C,padrao,e)=>e?(refazer(e,padrao),g.gerarPlano(cursosCom(C,e),e.fixos)):padrao;
const ate=(P,d)=>Object.fromEntries(Object.entries(P.dias).filter(([k])=>k<=d));
// nova seleção: os dias até hoje ficam como estavam
function novo(C,padrao,anterior,marcados){
  const P=planoDe(C,padrao,anterior),sel={},conhecidos={};
  C.forEach((c,i)=>{sel[c.n]=(marcados[i]||[]).map(j=>c.ch[j][0]);conhecidos[c.n]=c.ch.map(x=>x[0])});
  return{sel,conhecidos,fixos:ate(P,hoje()),refeito:padrao.refeito,versao:Math.max(...C.map(c=>c.versao||0)),em:Date.now()};
}
// dias que já passaram ficam congelados, mesmo que os cursos mudem depois
function congelar(e,P){
  if(!e)return false;const f=ate(P,hoje());
  if(Object.keys(f).length<=Object.keys(e.fixos).length)return false;
  e.fixos=f;e.em=Date.now();gravar(e);return true;
}
// nv = {fs, db}; vale o mais recente entre aparelho e nuvem
async function sincronizar(nv){
  const ref=nv.fs.doc(nv.db,'estudo','receita_plano'),s=await nv.fs.getDoc(ref),loc=ler(),rem=s.exists()?JSON.parse(s.data().json):null;
  if(rem&&(!loc||rem.em>loc.em)){gravar(rem);return true}
  if(loc&&(!rem||loc.em>rem.em))await nv.fs.setDoc(ref,{json:JSON.stringify(loc),em:loc.em});
  return false;
}
g.Estado={ler,gravar,cursosCom,planoDe,novo,congelar,sincronizar,hoje};
})(typeof window!=='undefined'?window:globalThis);
