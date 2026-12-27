// Gera o plano: o que estudar em cada dia (até 19/03/2027, sem sábado).
// Usado pelo painel, pela página de capítulos e pela visão geral. No terminal: node gerar.js (grava plano.json).
(function(g){
// Redistribuir o atraso: deixar em congelado.json só o que foi feito, trocar REFEITO (Date.now), CORTE (último dia guardado),
// DESDE (dia em que recomeça) e Q_PENDENTE (questões ainda por fazer).
const REFEITO=1798412113225,CORTE='2026-12-27',DESDE='2026-12-28';
const Q_PENDENTE={disc:'port',nome:'Português',tema:'Inferências e relações lógicas',id:'q|2026-12-22'};
const FATOR=1.5,RESERVA=6,FIM='2027-03-19';
const NOME=[['lt','legtrib',1.12],['ltc','ltc',1.12],['la','aduaneira',1.12],['dt','dt',1.05],['prev','dt',1.0],['cont','contab',1.0],['flu','fluencia',.95],['port','port',.95],['rlm','rlm',.95],['est','rlm',.95],['const','const',.95],['adm','adm',.95],['adg','admgeral',.95],['adp','admgeral',.95],['fin','admgeral',.95],['fin2','admgeral',.95],['ing','ingles',.95]];
const LIBERA={'Segurança da informação':'2026-12-31','Política de IA':'2027-01-20'};
const PESO2=['legtrib','ltc','aduaneira','dt','contab'];
// Tempo no ritmo dele (27/12/2026: leitura leva o dobro do portal). m = minutos do portal; pr = estrelas.
// ★★★ capítulo completo; ★★ pelo Passo (estimado em metade do material); Direito Tributário não tem Passo: teoria + poucas questões.
function tempo(k,m,pr){
  if(k==='disc')return{l:m,q:m*.5,modo:''};
  if((pr||3)>=3)return{l:m*2,q:m*.5,modo:'completo'};
  if(k==='dt')return{l:m*2,q:m*.25,modo:'teoria'};
  return{l:m,q:m*.5,modo:'passo'};
}
const tempoCurso=(n,m,pr)=>tempo(n===17?'disc':(NOME[n]||[])[0],m,pr);
const rnd=x=>{const f=Math.floor(x),d=x-f;return d>.5?f+1:d<.5?f:(f%2?f+1:f)};   // metade vai para o par
const utc=s=>new Date(s+'T00:00:00Z'),iso=d=>d.toISOString().slice(0,10);
const soma=(s,n)=>{const d=utc(s);d.setUTCDate(d.getUTCDate()+n);return iso(d)};
const wd=s=>utc(s).getUTCDay();
function gerarPlano(C,fixos){
  const S=new Map(),bonus=[],JA=new Map(),ch=(k,c)=>k+'|'+c;
  const PRONTO=new Set();
  Object.values(fixos).forEach(v=>v.itens.forEach(i=>{if(i.rev||i.disc==='rev')return;const [k,c]=i.id.split('|');if(i.fim)PRONTO.add(ch(k,c));JA.set(ch(k,c),(JA.get(ch(k,c))||0)+i.min*(i.e?1:1.5))}));
  // [capítulo, minutos no seu ritmo, estrelas, modo, fatia de questões] já sem o que foi feito
  const caps=(k,n)=>C[n].sel.map(j=>{const [nm,m]=C[n].ch[j],pr=(C[n].pr||[])[j]||3,t=tempo(k,m,pr);
    return[nm,PRONTO.has(ch(k,nm))?0:rnd(t.l+t.q)-(JA.get(ch(k,nm))||0),pr,t.modo,t.q/(t.l+t.q)]}).filter(x=>x[1]>0);
  NOME.forEach(([k,disc,r],n)=>{
    S.set(k,{disc,r,itens:caps(k,n)});
    C[n].ch.forEach(([nm,m],j)=>{if(!C[n].sel.includes(j)&&!nm.startsWith('Apresentação'))bonus.push({disc,cap:nm,min:m})});
  });
  S.set('disc',{disc:'discursiva',r:1,itens:caps('disc',17)});
  const liberado=(nm,d)=>Object.entries(LIBERA).every(([p,v])=>!nm.startsWith(p)||d>=v);
  const dias=[],ult=soma(Object.keys(fixos).sort().pop(),1);for(let d=ult>DESDE?ult:DESDE;d<=FIM;d=soma(d,1))if(wd(d)!==6)dias.push(d);
  const peso=d=>wd(d)===5?.7:wd(d)===0?1.7:1;   // sexta mais curta; domingo ele tem o dia todo
  const estudo=dias.slice(0,-RESERVA),revisao=dias.slice(-RESERVA),pesos=estudo.map(peso);
  const fila=new Map(),tot=new Map(),feito=new Map(),parte=new Map();
  S.forEach((s,k)=>{fila.set(k,s.itens.map(x=>x.slice()));tot.set(k,s.itens.reduce((a,x)=>a+x[1],0));feito.set(k,0)});
  let resto=[...tot.values()].reduce((a,b)=>a+b,0);
  const plano=JSON.parse(JSON.stringify(fixos));
  Object.values(fixos).forEach(v=>v.itens.forEach(i=>{const [k]=i.id.split('|');parte.set(ch(k,i.cap),i.p)}));
  estudo.forEach((d,n)=>{
    const cap=resto*pesos[n]/pesos.slice(n).reduce((a,b)=>a+b,0),itens=[];let usado=0;
    const prox=k=>fila.get(k).find(c=>c[1]>0&&liberado(c[0],d));
    while(cap-usado>12){
      const hoje=new Set(itens.map(i=>i.k));
      const cand=[...S.keys()].filter(k=>prox(k)&&!(k==='ltc'&&hoje.has(k)));if(!cand.length)break;   // LTC: um bloco curto por dia, para voltar mais vezes
      let novos=cand.filter(k=>!hoje.has(k));
      if(hoje.size>=3||!novos.length){novos=cand.filter(k=>hoje.has(k));if(!novos.length)novos=cand}
      if(!itens.length){const a=cand.filter(k=>['lt','ltc','la','dt'].includes(k));if(a.length)novos=a}   // todo dia começa por peso alto
      const chave=k=>(feito.get(k)/tot.get(k))/S.get(k).r;
      const k=novos.reduce((a,b)=>chave(b)<chave(a)?b:a),c=prox(k),falta=cap-usado;
      let m=Math.min(c[1],k==='ltc'?90:120,Math.max(falta,30));if(c[1]-m<25)m=c[1];
      c[1]-=m;feito.set(k,feito.get(k)+m);usado+=m;
      const key=ch(k,c[0]);parte.set(key,(parte.get(key)||0)+1);
      const ja=itens.find(i=>i.k===k&&i.cap===c[0]);
      if(ja){ja.min+=rnd(m);ja.qm=rnd(ja.min*c[4]);ja.fim=c[1]<=0}else itens.push({k,disc:S.get(k).disc,cap:c[0],min:rnd(m),qm:rnd(rnd(m)*c[4]),e:c[2],modo:c[3],p:parte.get(key),fim:c[1]<=0});
    }
    resto-=usado;
    itens.forEach(i=>{i.id=i.k+'|'+i.cap+'|'+i.p;delete i.k});
    const qs=itens.reduce((a,i)=>a+i.qm,0),tt=itens.reduce((a,i)=>a+i.min,0);
    plano[d]={itens,q:null,leit:tt-qs,ques:qs};
  });
  if(plano[DESDE]&&!fixos[DESDE])plano[DESDE].q=Q_PENDENTE;
  // uma revisão só, 3 semanas depois de fechar o capítulo (só peso 2); o resto fica para a revisão final
  const TOTAL=new Map(JA);S.forEach((s,k)=>s.itens.forEach(([n,m])=>TOTAL.set(ch(k,n),(TOTAL.get(ch(k,n))||0)+m)));
  const jaRev=new Set(Object.values(fixos).flatMap(v=>v.itens.filter(i=>i.rev).map(i=>i.id)));
  Object.keys(plano).sort().forEach(dia=>{
    plano[dia].itens.filter(i=>i.fim&&!i.rev&&PESO2.includes(i.disc)).forEach(i=>{
      const k=i.id.split('|')[0],id='rv|'+k+'|'+i.cap,alvo=soma(dia,21),quando=estudo.find(x=>x>=alvo);
      if(!quando||jaRev.has(id))return;
      const m=Math.max(10,rnd((TOTAL.get(ch(k,i.cap))||i.min)*.1/5)*5);
      plano[quando].itens.push({disc:i.disc,cap:i.cap,min:m,p:1,fim:true,rev:'curta',id});plano[quando].leit+=m;
    });
  });
  const rv=['Legislação Tributária e sobre o Consumo','Legislação Aduaneira','Direito Tributário','Previdenciário + 1 treino de discursiva','Contabilidade','Simulado completo'];
  revisao.forEach((d,i)=>{plano[d]={itens:[{disc:'rev',cap:'Revisão final: '+rv[i],min:120,p:1,fim:true,id:'rev|'+d}],q:null,leit:120,ques:60}});
  const sobra=[...fila.values()].flat().filter(c=>c[1]>0).map(c=>c[0]);
  return{fator:FATOR,dias:plano,bonus,sobra,refeito:REFEITO,corte:CORTE};
}
g.gerarPlano=gerarPlano;g.tempoReceita=tempoCurso;
if(typeof module!=='undefined'&&require.main===module){
  const fs=require('fs'),r=f=>JSON.parse(fs.readFileSync(__dirname+'/'+f));
  const p=gerarPlano(r('cursos.json'),r('congelado.json'));
  fs.writeFileSync(__dirname+'/plano.json',JSON.stringify(p));
  console.log('dias',Object.keys(p.dias).length,'sobra',p.sobra.length);
}
})(typeof window!=='undefined'?window:globalThis);
