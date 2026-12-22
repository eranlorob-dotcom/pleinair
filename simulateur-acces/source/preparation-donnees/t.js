const D=JSON.parse(require('fs').readFileSync('/tmp/w/s/data.json'));const m=require('/tmp/w/app/engine.js')(D);
const P={mode:'pied',seuil:300,min:.5,pistes:false},V={mode:'velo',seuil:3750,min:10,pistes:false};
const run=(n,it,o)=>{let t=performance.now();const a=m.calculer([],o),t1=performance.now(),b=m.calculer(it,o),t2=performance.now(),r=m.bilan(a,b);console.log(n,'av',r.txAv.toFixed(1),'ap',r.txAp.toFixed(1),'gain',r.gain.toFixed(0),'D',r.gainD.toFixed(0),'D%',r.txAvD.toFixed(1),r.txApD.toFixed(1),'A%',r.txAvA.toFixed(1),r.txApA.toFixed(1),'ms',(t2-t1).toFixed(0),it.map(i=>i.avis).join('|'))};
const s=(c)=>({t:'site',lat:c[0],lng:c[1],ha:1});
run('A 1306/492',[s(D.ex.A)],P);run('B 819/819',[s(D.ex.B)],P);run('A500 1850/735',[s(D.ex.A)],{...P,seuil:500});run('lien 109/109',[{t:'lien',pts:D.ex.lien}],P);run('lien500 141',[{t:'lien',pts:D.ex.lien}],{...P,seuil:500});
run('Martigny 1253/1051',[{t:'velo',edges:D.ex.mart}],V);run('StGeorges 1300/872',[{t:'velo',edges:D.ex.stg}],V);run('pistes 40.4/39.6',[],{...P,pistes:true});
