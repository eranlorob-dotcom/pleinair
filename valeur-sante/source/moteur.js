// Modèle : pratique ajoutée -> dose (mMET-h/sem) -> risque relatif -> cas évités -> dollars
const P={
  // Garcia et coll. 2023 (toutes causes) et Pearce et coll. 2022 (dépression) : dose, risque relatif
  mort:[[0,1],[4.375,.77],[8.75,.69],[17.5,.66]],
  dep:[[0,1],[4.4,.82],[8.8,.75]],
  sdMort:.08, sdDep:.17,            // incertitude relative sur ln(RR), tirée des IC à 95 %
  // Taux de décès au Québec pour 1000 (décès attendus 2022, INSPQ / population 2022) et adultes de Mont-Tremblant, recensement 2021
  taux:[.54,3.30,8.07,16.97], pop:[3210,1750,2105,863],
  ages:{ville:[3210,1750,2105,863],jeunes:[3210,1750,0,0],aines:[0,1750,2105,863]},
  // Part des personnes à 0, 4,4 et 8,75 mMET-h/sem avant le projet
  niveaux:{pop:[.371,.175,.454],inactifs:[.7,.2,.1],actifs:[.05,.15,.8]},
  doses:[0,4.4,8.75], rampe:5
};
function lnRR(t,d){ // interpolation linéaire de ln(RR); plafonnée au dernier point publié
  for(let i=1;i<t.length;i++) if(d<=t[i][0]){const [a,x]=t[i-1],[b,y]=t[i];return Math.log(x)+(Math.log(y)-Math.log(x))*(d-a)/(b-a)}
  return Math.log(t[t.length-1][1]);
}
function tauxDeces(age){const w=P.ages[age];return w.reduce((s,n,i)=>s+n*P.taux[i],0)/w.reduce((a,b)=>a+b)/1000}
function calcul(x){
  const prat=x.adultes*x.part, hAn=x.act.reduce((s,a)=>s+a.h*a.sem,0);
  const dose=x.act.reduce((s,a)=>s+a.h*a.sem/52*(a.met-1),0)*x.nouveau;
  const brut=x.act.reduce((s,a)=>s+a.h*a.sem/52*a.met,0)*x.nouveau;
  const red=(t,k)=>P.niveaux[x.niveau].reduce((s,w,i)=>s+w*(1-Math.exp(k*(lnRR(t,P.doses[i]+dose)-lnRR(t,P.doses[i])))),0);
  const rM=red(P.mort,x.kM??1), rD=red(P.dep,x.kD??1), t=tauxDeces(x.age);
  const decAn=prat*t*rM, depAn=prat*x.incid*rD, coutDep=x.coutDep*x.dureeDep;
  let eff=0,act=0; const ans=[];
  for(let a=1;a<=x.horizon;a++){const r=Math.min(1,a/P.rampe),f=1/Math.pow(1+x.actu,a);eff+=r;act+=r*f;ans.push(r)}
  const heat=prat*t*Math.min(.30,.11*brut/11.25);
  return {prat,hAn,dose,rM,rD,t,decAn,depAn,dec:decAn*eff,dep:depAn*eff,
    vM:decAn*act*x.vvs, vD:depAn*act*coutDep, total:act*(decAn*x.vvs+depAn*coutDep),
    heatDec:heat*eff, heatV:heat*act*x.vvs, minRes:x.adultes?prat*hAn*60/52*x.nouveau/x.adultes:0};
}
function simuler(x,n=3000){
  let s=20261222; const u=()=>{s=(s*1664525+1013904223)%4294967296;return s/4294967296};
  const tri=(a,m,b)=>{const r=u(),c=(m-a)/(b-a);return r<c?a+Math.sqrt(r*(b-a)*(m-a)):b-Math.sqrt((1-r)*(b-a)*(b-m))};
  const nor=()=>Math.sqrt(-2*Math.log(1-u()))*Math.cos(2*Math.PI*u());
  const V=[],D=[],M=[];
  for(let i=0;i<n;i++){const q=tri(.5,1,1.5),h=tri(.7,1,1.3),nv=x.nouveau;
    const r=calcul({...x,part:x.part*q,act:x.act.map(a=>({...a,h:a.h*h})),nouveau:Math.min(1,Math.max(0,nv*tri(.5,1,1.5))),kM:Math.max(0,1+P.sdMort*nor()),kD:Math.max(0,1+P.sdDep*nor())});
    V.push(r.total);D.push(r.dec);M.push(r.dep)}
  const q=a=>{a.sort((p,q)=>p-q);return [a[Math.floor(n*.05)],a[Math.floor(n*.95)]]};
  return {total:q(V),dec:q(D),dep:q(M)};
}
if(typeof module!=='undefined') module.exports={P,lnRR,tauxDeces,calcul,simuler};
