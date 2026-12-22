const m=require('./moteur.js'),A=require('assert');
const x={adultes:2500,part:.2,act:[{h:1,sem:40,met:5.3}],nouveau:.5,niveau:'pop',age:'ville',incid:.012,coutDep:8244,dureeDep:1,vvs:4182625,actu:.027,horizon:10};
const r=m.calcul(x);console.log(r,m.simuler(x));
const near=(a,b,e=1e-6)=>A(Math.abs(a-b)<e,a+' '+b);
near(Math.exp(m.lnRR(m.P.mort,8.75)),.69);near(Math.exp(m.lnRR(m.P.mort,40)),.66);near(m.lnRR(m.P.mort,0),0);
// calcul indépendant à la main
const d=1*40/52*4.3*.5;near(r.dose,d);
const L=Math.log,rm=.371*(1-.77**(d/4.375))+.175*(1-Math.exp( (4.375<4.4?0:0)+ (L(.69/.77))*(d)/4.375))+.454*(1-Math.exp(L(.66/.69)*d/8.75));near(r.rM,rm,1e-4);
near(m.calcul({...x,nouveau:0}).total,0);
near(m.calcul({...x,part:.4}).total/r.total,2);
A(m.calcul({...x,niveau:'inactifs'}).total>r.total&&m.calcul({...x,niveau:'actifs'}).total<r.total);
// référence : 150 min/sem de marche modérée, personne inactive => 31 %
const g=m.calcul({...x,nouveau:1,act:[{h:2.5,sem:52,met:4.5}],niveau:'pop'});near(g.dose,8.75);
near(1-Math.exp(m.lnRR(m.P.mort,8.75)),.31);
let act=0;for(let a=1;a<=10;a++)act+=Math.min(1,a/5)/1.027**a;near(r.total,act*(r.decAn*4182625+r.depAn*8244),1);
for(const [k,o] of Object.entries({inact:{niveau:'inactifs'},act:{niveau:'actifs'}}))console.log(k,m.calcul({...x,...o}).total);
console.log('OK');
