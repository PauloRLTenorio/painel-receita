// Conexão com o Firebase do estudo da Receita (projeto receita-analista-estudo).
(function(g){
const CONFIG={apiKey:'AIzaSyA-8RnrffvRNcfxLXy4imfAKuu0i1PMGo4',authDomain:'receita-analista-estudo.firebaseapp.com',projectId:'receita-analista-estudo',appId:'1:673399075276:web:fb1c54c7735ffc59ed6d69'};
g.ligarFirebase=async()=>{
  const b='https://www.gstatic.com/firebasejs/12.19.0/';
  const [a,au,fs]=await Promise.all(['app','auth','firestore-lite'].map(n=>import(b+'firebase-'+n+'.js')));
  const app=a.initializeApp(CONFIG,'receita'),auth=au.getAuth(app),db=fs.getFirestore(app);
  return{au,fs,auth,db};
};
})(window);
