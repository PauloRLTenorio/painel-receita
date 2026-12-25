// Conexão com o Firebase do estudo da Receita (projeto receita-analista-estudo).
// No primeiro acesso, copia os registros que estavam no projeto antigo (anpd-estudo), sem apagar nada de lá.
(function(g){
const NOVO={apiKey:'AIzaSyA-8RnrffvRNcfxLXy4imfAKuu0i1PMGo4',authDomain:'receita-analista-estudo.firebaseapp.com',projectId:'receita-analista-estudo',appId:'1:673399075276:web:fb1c54c7735ffc59ed6d69'};
const ANTIGO={apiKey:'AIzaSyD3t1TyD-VWDVId7ZhWR609u8zBIIoZfe4',authDomain:'anpd-estudo.firebaseapp.com',projectId:'anpd-estudo',appId:'1:907040684491:web:856bfb30187ea220299e4e'};
g.ligarFirebase=async()=>{
  const b='https://www.gstatic.com/firebasejs/12.19.0/';
  const [a,au,fs]=await Promise.all(['app','auth','firestore-lite'].map(n=>import(b+'firebase-'+n+'.js')));
  const app=a.initializeApp(NOVO,'receita'),auth=au.getAuth(app),db=fs.getFirestore(app);
  let copia=null;
  const copiar=async()=>{
    const faltam=[];
    for(const id of ['receita','receita_plano'])if(!(await fs.getDoc(fs.doc(db,'estudo',id))).exists())faltam.push(id);
    if(!faltam.length)return;
    try{
      // o login antigo continua guardado neste navegador; é com ele que os registros são lidos
      const velho=a.initializeApp(ANTIGO),av=au.getAuth(velho);await av.authStateReady();
      if(!av.currentUser)return;
      const dv=fs.getFirestore(velho);
      for(const id of faltam){const s=await fs.getDoc(fs.doc(dv,'estudo',id));if(s.exists())await fs.setDoc(fs.doc(db,'estudo',id),s.data())}
    }catch(e){console.warn('Cópia do projeto antigo não feita',e.code||e.message)}
  };
  return{au,fs,auth,db,migrar:()=>copia||(copia=copiar())};
};
})(window);
