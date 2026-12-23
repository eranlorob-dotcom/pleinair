{
const D=JSON.parse(document.getElementById('donnees').textContent), E=creerMoteur(D);
const $=i=>document.getElementById(i), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fmt=(n,d=0)=>Number(n).toLocaleString('fr-CA',{minimumFractionDigits:d,maximumFractionDigits:d});
const css=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const SEUILS={pied:[[300,'300 m (milieu urbain)'],[500,'500 m (périurbain)'],[800,'800 m (10 min)'],[1500,'1,5 km (rural)']],velo:[[1250,'1,25 km (5 min)'],[2500,'2,5 km (10 min)'],[3750,'3,75 km (15 min)']]};
const FICHE=[['gratuit','Coût pour l’usager',['Gratuit','Payant']],['universel','Accès universel',['Complet','Partiel','Aucun']],['saisons','Saisons',['Quatre saisons','Une partie de l’année']],['services','Bancs, ombre, toilettes, éclairage',['Prévus','Prévus en partie','Aucun']],['terrain','Statut du terrain',['Public','Privé avec entente','Privé sans entente']],['eau','Accès à l’eau',['Oui','Non']],['consult','Besoins et sécurité validés avec les résidents',['Oui','En cours','Non']],['info','Signalisation et présence sur les cartes',['Prévues','Non prévues']]];
let ouvert=true, S={items:[],o:{mode:'pied',seuil:300,min:.5,pistes:false},sel:null}, gardes=[], outil=null, pts=[], id=1, av,ap,R, dernier='';
const net=o=>o.map(({avis,...x})=>x);

/* ----- carte ----- */
const map=L.map('map',{zoomControl:false,doubleClickZoom:false,preferCanvas:false}).setView([45.785,-74.005],13);
L.control.zoom({position:'topright',zoomInTitle:'Agrandir',zoomOutTitle:'Réduire'}).addTo(map);
map.attributionControl.setPrefix(false);
// Fonds du gouvernement du Québec, tels que publiés par IGO : https://github.com/infra-geo-ouverte/sdg
// Les tuiles sont lues en direct et ne sont pas copiées dans le dépôt. Sans elles, l’outil dessine sa propre carte.
let tuiles=false;
const QC='© <a href="https://www.quebec.ca/droit-auteur">Gouvernement du Québec</a> · Données : © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, Overture Maps, INSPQ';
const FONDS={carte:'carte_gouv_qc_public@EPSG_3857/{z}/{x}/{-y}.png',photo:'orthos@EPSG_3857/{z}/{x}/{-y}.jpeg'}, couches={};
for(const k in FONDS)couches[k]=L.tileLayer('https://carto.msp.gouv.qc.ca/tms/1.0.0/'+FONDS[k],{attribution:QC,maxZoom:18}).on('tileload',()=>etatFond(k,true));
let fondActif='carte';
function etatFond(k,ok){if(k!==fondActif||(ok&&tuiles===k))return;tuiles=ok?k:false;document.documentElement.classList.toggle('clair',tuiles==='carte');document.documentElement.classList.toggle('photo',tuiles==='photo');
  $('fond-avis').hidden=true;zones.forEach(l=>l.setStyle(styleZone(l.q)));fond.dessine();rues.dessine();if(R)rendu();}
function choisirFond(k){map.removeLayer(couches[fondActif]);fondActif=k;couches[k].addTo(map);document.querySelectorAll('[data-fond]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.fond===k));
  tuiles=false;etatFond(k,false);clearTimeout(choisirFond.h);choisirFond.h=setTimeout(()=>{$('fond-avis').hidden=!!tuiles;},6000);}
const styleZone=q=>({color:css('--trait-zone'),fillColor:css('--defav'),fillOpacity:q>=4?+css('--defav-op'):0}), zones=[];
const sw=(c)=>L.latLng(c[1],c[0]), ring=r=>r.map(q=>[q[1],q[0]]);
map.createPane('zones').style.zIndex=350;
D.da.forEach((d,i)=>{const l=L.polygon(d.r.map(r=>[ring(r)]),{pane:'zones',weight:.6,...styleZone(d.q),interactive:true}).addTo(map);l.q=d.q;zones.push(l);
  l.bindTooltip(()=>{let t=0,a=0,b=0;for(let k=0;k<E.B;k++)if(E.ba[k]===i){t+=E.bw[k];if(av[k])a+=E.bw[k];if(ap[k])b+=E.bw[k];}
    return '<div class="tt-nom">'+(d.q?'Quintile '+d.q+(d.q>=4?', secteur défavorisé':''):'Sans indice')+'</div><div class="tt-mrc">'+fmt(d.p)+' résidents</div><div>Accès : '+fmt(100*a/t)+' %'+(S.items.length?', puis '+fmt(100*b/t)+' %':'')+'</div>';},{className:'muni-tooltip',sticky:true,direction:'top',offset:[0,-8]});});
const Toile=L.Layer.extend({onAdd(m){this.m=m;const c=this.c=L.DomUtil.create('canvas','leaflet-zoom-hide');c.style.pointerEvents='none';m.getPane(this.p).appendChild(c);m.on('moveend zoomend resize viewreset',this.dessine,this);this.dessine();},
  initialize(p,f){this.p=p;this.f=f;},
  dessine(){if(!this.m)return;const s=this.m.getSize(),r=Math.min(2,devicePixelRatio||1),c=this.c;c.width=s.x*r;c.height=s.y*r;c.style.width=s.x+'px';c.style.height=s.y+'px';L.DomUtil.setPosition(c,this.m.containerPointToLayerPoint([0,0]));
    const g=c.getContext('2d');g.setTransform(r,0,0,r,0,0);
    const z=this.m.getZoom(),a=this.m.latLngToContainerPoint(E.versLL(0,0)),b=this.m.latLngToContainerPoint(E.versLL(10000,10000)),kx=(b.x-a.x)/1e4,ky=(b.y-a.y)/1e4;
    this.f(g,(x,y)=>[a.x+x*kx,a.y+y*ky],s,z,Math.abs(kx));}});
const poly=(g,P,rs)=>{g.beginPath();for(const r of rs)for(const l of r){l.forEach((c,i)=>{const [x,y]=E.versXY(c[1],c[0]),q=P(x,y);i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]);});g.closePath();}g.fill('evenodd');};
map.createPane('fond').style.zIndex=340; map.createPane('gens').style.zIndex=420;
const fond=new Toile('fond',(g,P,s,z)=>{if(!tuiles){g.fillStyle=css('--eau');D.water.forEach(w=>poly(g,P,[w.r]));}});
const rues=new Toile('zones',(g,P,s,z)=>{
  g.fillStyle=css('--parc');D.parks.forEach(p=>poly(g,P,[p.r]));
  if(tuiles)return;for(const gros of [0,1]){g.beginPath();for(let k=0;k<E.M;k++){const f=E.ef[k];if(((f&8)?1:0)!==gros||(z<14&&f&4))continue;const a=E.ek[2*k],b=E.ek[2*k+1],p=P(E.X(a),E.Y(a)),q=P(E.X(b),E.Y(b));if(Math.max(p[0],q[0])<0||Math.max(p[1],q[1])<0||Math.min(p[0],q[0])>s.x||Math.min(p[1],q[1])>s.y)continue;g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);}
    g.strokeStyle=css(gros?'--rue2':'--rue');g.lineWidth=gros?(z>14?3:1.6):(z>14?1.6:.7);g.stroke();}});
const gens=new Toile('gens',(g,P,s,z)=>{if(!ap)return;const r=z<13?1.1:z<14?1.6:z<15?2.3:z<16?3.4:5, t=[[css('--pt-sans'),r],[css('--pt-acces'),r],[css('--pt-gagne'),r*1.35]];
  for(const c of [0,1,2]){if(c===2){g.shadowColor=css('--pt-halo');g.shadowBlur=5;}g.fillStyle=t[c][0];const q=t[c][1];g.beginPath();for(let i=0;i<E.B;i++){const k=av[i]?1:ap[i]?2:0;if(k!==c)continue;const p=P(E.bx[2*i]/2,E.bx[2*i+1]/2);if(p[0]<-5||p[1]<-5||p[0]>s.x+5||p[1]>s.y+5)continue;g.moveTo(p[0]+q,p[1]);g.arc(p[0],p[1],q,0,7);}g.fill();}g.shadowBlur=0;});
fond.addTo(map);rues.addTo(map);gens.addTo(map);
document.querySelectorAll('[data-fond]').forEach(b=>{b.onclick=()=>choisirFond(b.dataset.fond);L.DomEvent.disableClickPropagation(b);});choisirFond('carte');
const calque=L.layerGroup().addTo(map), brouillon=L.layerGroup().addTo(map);

/* ----- scénario ----- */
const nomPar=(it)=>{const r=it.t==='velo'?E.rueAretes(it.edges):it.t==='site'?E.rue(it.lat,it.lng):E.rue(...it.pts[0]);return (it.t==='site'?'Site':it.t==='lien'?'Sentier':'Voie cyclable')+(r?', '+r:'');};
function ajouter(it){it.id=id++;it.nom=it.nom||nomPar(it);it.fiche=it.fiche||{};S.items.push(it);S.sel=it.id;maj();}
function maj(){av=E.calculer([],S.o);ap=S.items.length?E.calculer(S.items,S.o):av;R=E.bilan(av,ap);rendu();sauver();}
function geo(it){const f=it.t==='velo'?null:it;if(it.t==='velo')return it.edges.map(k=>[E.ek[2*k],E.ek[2*k+1]].map(n=>E.versLL(E.X(n),E.Y(n))));return f.pts;}
function rendu(){
  const n=S.items.length;$('annuler').disabled=$('vider').disabled=$('garder').disabled=!n;
  const lieu=S.o.mode==='pied'?'à '+fmt(S.o.seuil)+' m ou moins à pied':'à '+fmt(S.o.seuil/1000,2)+' km ou moins par des rues calmes';
  if(n){$('h-lab').textContent='Personnes qui gagnent l’accès';$('h-big').textContent=(Math.round(R.gain)?'+':'')+fmt(R.gain);
    $('h-sub').textContent=Math.round(R.gain)?'dont '+fmt(R.gainD)+' ('+fmt(100*R.gainD/R.gain)+' %) en secteur défavorisé. Un lieu de plein air '+lieu+'.':'Aucun gain avec cette mesure. Essayez une autre distance, un autre mode ou un autre emplacement.';}
  else{$('h-lab').textContent='Situation actuelle';$('h-big').textContent=fmt(R.txAv,1)+' %';$('h-sub').textContent='des résidents ont un lieu de plein air d’au moins '+String(S.o.min).replace('.',',')+' ha '+lieu+'. Ajoutez un projet pour voir l’effet.';}
  const barre=(t,a,b)=>'<div class="grp"><div class="t"><span>'+t+'</span><b>'+fmt(a,1)+(n?' → '+fmt(b,1):'')+' %</b></div><div class="piste"><i class="ap" style="width:'+b+'%"></i><i class="av" style="width:'+a+'%"></i></div></div>';
  $('groupes').innerHTML=barre('Secteurs défavorisés',R.txAvD,R.txApD)+barre('Autres secteurs',R.txAvA,R.txApA);
  const e=(a,b)=>fmt(Math.abs(a-b),1)+' points '+(a>=b?'en faveur des secteurs défavorisés':'au détriment des secteurs défavorisés');
  $('ecart').textContent='Écart : '+e(R.txAvD,R.txAvA)+(n?', puis '+e(R.txApD,R.txApA):'')+'. '+fmt(R.totD-R.apD)+' personnes en secteur défavorisé restent sans accès.';
  $('items').innerHTML=n?S.items.map(it=>{const d=it.t==='site'?fmt(it.ha,1)+' ha':fmt(it.t==='velo'?E.longueurAretes(it.edges):E.longueur(it.pts))+' m'+(it.t==='lien'?(it.dest?', lieu de plein air':', simple lien')+(it.velo?', ouvert aux vélos':''):', protégée');
    return '<div class="item'+(it.id===S.sel?' sel':'')+'" data-id="'+it.id+'"><div class="h"><input type="text" value="'+esc(it.nom)+'" aria-label="Nom du projet" id="nom'+it.id+'"><button class="ico" data-a="voir" title="Voir sur la carte" aria-label="Voir sur la carte"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg></button><button class="ico" data-a="oter" title="Retirer" aria-label="Retirer"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div><div class="d">'+d+'</div>'+(it.avis||[]).map(a=>'<div class="avis">'+esc(a)+'</div>').join('')+
    '<details'+(it.ouvert?' open':'')+'><summary>Fiche du projet</summary><div class="deux">'+(it.t==='site'?'<label class="ch">Superficie (ha)<input type="number" min="0.1" max="500" step="0.1" value="'+it.ha+'" data-ha></label>':'')+FICHE.map(f=>'<label class="ch">'+f[1]+'<select data-f="'+f[0]+'"><option value="">À documenter</option>'+f[2].map(v=>'<option'+(it.fiche[f[0]]===v?' selected':'')+'>'+v+'</option>').join('')+'</select></label>').join('')+'</div></details></div>';}).join(''):'<p>Aucun projet pour l’instant.</p>';
  six();comparer();
  calque.clearLayers();S.items.forEach(it=>{const sel=it.id===S.sel,c=css('--teal-l');
    if(it.t==='site'){L.circle([it.lat,it.lng],{radius:E.rayon(it.ha),color:css('--trace'),weight:sel?3:2,fillColor:css('--blue'),fillOpacity:.85}).addTo(calque).bindTooltip(esc(it.nom),{className:'muni-tooltip'}).on('click',()=>{if(!outil){S.sel=it.id;rendu();}});}
    else L.polyline(geo(it),{color:it.t==='velo'?css('--trace-velo'):css('--trace'),weight:sel?6:4,dashArray:it.t==='lien'?'2 9':null,lineCap:'round'}).addTo(calque).bindTooltip(esc(it.nom),{className:'muni-tooltip',sticky:true});});
  gens.dessine();
}
function six(){const it=S.items.find(i=>i.id===S.sel)||S.items[S.items.length-1], v=k=>it&&it.fiche[k]?esc(it.fiche[k]):'', m='<span class="manque">À documenter</span>';
  const j=(...a)=>a.filter(x=>x[1]).map(x=>x[0]+' : '+x[1].toLowerCase()).join('<br>')||m, u=x=>fmt(x,2);
  $('six').innerHTML='<table class="six"><tr><td>Accessibilité</td><td>'+fmt(R.txAv,1)+(S.items.length?' → '+fmt(R.txAp,1):'')+' % des résidents à portée</td></tr><tr><td>Disponibilité</td><td>Lieux à portée, en moyenne, en secteur défavorisé : '+u(R.nAvD)+(S.items.length?' → '+u(R.nApD):'')+'<br>Ailleurs : '+u(R.nAvA)+(S.items.length?' → '+u(R.nApA):'')+'</td></tr>'+
  (it?'<tr><td>Aménagement</td><td>'+j(['Accès universel',v('universel')],['Saisons',v('saisons')],['Services',v('services')])+'</td></tr><tr><td>Abordabilité</td><td>'+j(['Coût',v('gratuit')])+'</td></tr><tr><td>Acceptabilité</td><td>'+j(['Validée avec les résidents',v('consult')])+'</td></tr><tr><td>Sensibilisation</td><td>'+j(['Signalisation et cartes',v('info')])+'</td></tr>':'')+'</table>'+
  (it?'<p class="note">Les quatre dernières lignes viennent de la fiche de « '+esc(it.nom)+' ». Elles ne sont pas prédites et n’entrent dans aucun score.'+(it.fiche.terrain==='Privé sans entente'?' Terrain privé sans entente : cet accès peut disparaître.':'')+'</p>':'<p class="note">Ajoutez un projet pour documenter l’aménagement, le coût, l’acceptabilité et la sensibilisation.</p>');}
const mesure=o=>(o.mode==='pied'?'À pied, '+(o.seuil<1000?fmt(o.seuil)+' m':fmt(o.seuil/1000,1)+' km'):'À vélo, '+fmt(o.seuil/1000,2)+' km')+', '+String(o.min).replace('.',',')+' ha et plus'+(o.pistes?', pistes comptées':'');
function comparer(){$('comparer').innerHTML=gardes.length?'<table><thead><tr><th>Scénario</th><th class="n">Gagnent l’accès</th><th class="n">En secteur défavorisé</th><th></th></tr></thead><tbody>'+gardes.map((g,i)=>{const r=E.bilan(E.calculer([],g.o),E.calculer(g.items,g.o));return '<tr><td><button class="lien" data-ouvrir="'+i+'">'+esc(g.nom)+'</button><br><span class="manque">'+mesure(g.o)+'</span></td><td class="n">'+fmt(r.gain)+'</td><td class="n">'+fmt(r.gainD)+(Math.round(r.gain)?'<br>('+fmt(100*r.gainD/r.gain)+' %)':'')+'</td><td><button class="ico" data-jeter="'+i+'" aria-label="Retirer de la comparaison" title="Retirer">✕</button></td></tr>';}).join('')+'</tbody></table><p class="note">Chaque scénario garde sa mesure. Comparez entre eux ceux qui ont la même.</p>':'<p>Gardez un scénario, modifiez vos projets, puis gardez-en un autre. Ils s’afficheront ici côte à côte.</p>';}

/* ----- outils de dessin ----- */
function choisir(t){outil=outil===t?null:t;pts=[];brouillon.clearLayers();document.body.classList.toggle('trace',!!outil);
  document.querySelectorAll('[data-outil]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.outil===outil));
  const c=$('consigne');c.hidden=!outil;$('statut').style.display=outil?'block':'none';if(!outil)return;
  const fin='<div class="rang"><button class="btn fort" id="finir" disabled>Terminer le tracé</button><button class="btn" id="quitter">Annuler</button></div>';
  if(outil==='site'){c.innerHTML='<p>Cliquez sur la carte à l’endroit du site.</p><label class="ch" style="margin-top:8px">Superficie<select id="ha"><option value="0.5">0,5 ha</option><option value="1" selected>1 ha</option><option value="2">2 ha</option><option value="5">5 ha</option><option value="10">10 ha</option><option value="25">25 ha</option></select></label><div class="rang"><button class="btn" id="quitter">Annuler</button></div>';}
  if(outil==='lien')c.innerHTML='<p>Cliquez pour poser chaque point du tracé, puis terminez. Le tracé se raccorde aux rues et aux sentiers qu’il touche.</p><label class="cc"><input type="checkbox" id="dest"><span>C’est aussi un lieu de plein air, pas seulement un lien</span></label><label class="cc"><input type="checkbox" id="ouvelo"><span>Ouvert aux vélos</span></label>'+fin;
  if(outil==='velo')c.innerHTML='<p>Cliquez au début, puis à la fin de la voie. Le tracé suit les rues. Ajoutez des points au besoin, puis terminez.</p><p class="note">L’effet se mesure à vélo : l’outil changera de mode à la fin du tracé.</p>'+fin;
  $('statut').textContent=outil==='site'?'Cliquez pour placer le site':'Cliquez pour tracer';
  $('quitter').onclick=()=>choisir(outil);if($('finir'))$('finir').onclick=finir;
  if(innerWidth<=800&&ouvert)bascule();}
function apercu(){brouillon.clearLayers();if(!pts.length)return;const c=css('--trace');
  if(outil==='lien'){L.polyline(pts,{color:c,weight:4,dashArray:'2 9',interactive:false}).addTo(brouillon);pts.forEach(p=>L.circleMarker(p,{radius:5,color:c,fillColor:css('--teal'),fillOpacity:1,weight:2,interactive:false}).addTo(brouillon));$('statut').textContent=pts.length>1?fmt(E.longueur(pts))+' m · double-clic pour terminer':'Cliquez le point suivant';}
  if(outil==='velo'){const l=[].concat(...pts.map(p=>p.edges||[]));if(l.length)L.polyline(geo({t:'velo',edges:l}),{color:css('--trace-velo'),weight:5,interactive:false}).addTo(brouillon);pts.forEach(p=>L.circleMarker(E.versLL(E.X(p.n),E.Y(p.n)),{radius:5,color:c,fillColor:css('--blue'),fillOpacity:1,weight:2,interactive:false}).addTo(brouillon));$('statut').textContent=l.length?fmt(E.longueurAretes(l))+' m · double-clic pour terminer':'Cliquez la fin de la voie';}
  $('finir').disabled=pts.length<2;}
function clic(e){if(!outil)return;const {lat,lng}=e.latlng;
  if(outil==='site'){const ha=+$('ha').value;choisir('site');ajouter({t:'site',lat,lng,ha});return;}
  if(outil==='lien'){const u=pts[pts.length-1];if(u&&E.longueur([u,[lat,lng]])<3)return;pts.push([lat,lng]);}
  if(outil==='velo'){const n=E.plusPres(lat,lng,200);if(n<0){$('statut').textContent='Aucune rue à moins de 200 m. Cliquez plus près d’une rue.';return;}const u=pts[pts.length-1];if(!u)pts.push({n});else if(u.n!==n){const c=E.chemin(u.n,n);if(!c){$('statut').textContent='Aucun chemin entre ces deux points.';return;}pts.push({n,edges:c.edges});}}
  apercu();}
function finir(){if(pts.length<2)return;if(outil==='lien'){const it={t:'lien',pts,dest:$('dest').checked,velo:$('ouvelo').checked};choisir(outil);ajouter(it);}
  else{const edges=[...new Set([].concat(...pts.map(p=>p.edges||[])))];choisir(outil);if(S.o.mode!=='velo')mesureVelo();ajouter({t:'velo',edges});}}
const mesureVelo=()=>{S.o={...S.o,mode:'velo',seuil:3750,min:10};reglages();}, mesurePied=()=>{S.o={...S.o,mode:'pied',seuil:300,min:.5};reglages();};
function reglages(){$('mode').value=S.o.mode;$('seuil').innerHTML=SEUILS[S.o.mode].map(s=>'<option value="'+s[0]+'">'+s[1]+'</option>').join('');$('seuil').value=S.o.seuil;$('min').value=S.o.min;$('pistes').checked=S.o.pistes;}
map.on('click',clic);map.on('dblclick',()=>{if(outil&&outil!=='site')finir();});
addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;if(e.key==='Escape'&&outil)choisir(outil);if(e.key==='Enter'&&outil&&pts.length>1&&e.target.tagName!=='BUTTON')finir();if((e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();defaire();}});
document.querySelectorAll('[data-outil]').forEach(b=>b.onclick=()=>choisir(b.dataset.outil));
function defaire(){if(outil&&pts.length){pts.pop();if(pts.length)apercu();else brouillon.clearLayers();return;}if(!S.items.length)return;S.items.pop();S.sel=S.items.length?S.items[S.items.length-1].id:null;maj();}
$('annuler').onclick=defaire;$('vider').onclick=()=>{S.items=[];S.sel=null;maj();};
$('mode').onchange=e=>{e.target.value==='velo'?mesureVelo():mesurePied();maj();};
$('seuil').onchange=e=>{S.o.seuil=+e.target.value;maj();};$('min').onchange=e=>{S.o.min=+e.target.value;maj();};$('pistes').onchange=e=>{S.o.pistes=e.target.checked;maj();};
const cadrer=it=>{const b=it.t==='site'?L.latLng(it.lat,it.lng).toBounds(1100):L.latLngBounds([].concat(...(it.t==='velo'?geo(it):[it.pts]))).pad(.4);map.fitBounds(b,{maxZoom:16,paddingBottomRight:[0,innerWidth<=800&&ouvert?innerHeight*.56:0]});};
$('items').addEventListener('click',e=>{const d=e.target.closest('.item');if(!d)return;const it=S.items.find(i=>i.id==d.dataset.id),a=e.target.closest('[data-a]');if(!a)return;if(a.dataset.a==='voir'){S.sel=it.id;cadrer(it);rendu();}else{S.items=S.items.filter(i=>i!==it);if(S.sel===it.id)S.sel=S.items.length?S.items[S.items.length-1].id:null;maj();}});
$('items').addEventListener('change',e=>{const it=S.items.find(i=>i.id==e.target.closest('.item').dataset.id);S.sel=it.id;if(e.target.dataset.f){it.fiche[e.target.dataset.f]=e.target.value;it.ouvert=true;rendu();sauver();}else if('ha' in e.target.dataset){it.ouvert=true;it.ha=Math.min(500,Math.max(.1,+e.target.value||.5));maj();}else{it.nom=e.target.value.trim()||nomPar(it);rendu();sauver();}});
$('items').addEventListener('toggle',e=>{const d=e.target.closest('.item');if(!d)return;const it=S.items.find(i=>i.id==d.dataset.id);if(it)it.ouvert=e.target.open;},true);
const copie=x=>JSON.parse(JSON.stringify(net(x)));
$('garder').onclick=()=>{const base=S.items.length===1?S.items[0].nom:'Scénario de '+S.items.length+' projets';let n=base,k=2;while(gardes.some(g=>g.nom===n))n=base+' ('+k+++')';gardes.push({nom:n,items:copie(S.items),o:{...S.o}});comparer();sauver();};
$('comparer').onclick=e=>{const o=e.target.closest('[data-ouvrir]'),j=e.target.closest('[data-jeter]');if(o){const g=gardes[o.dataset.ouvrir];S.o={...g.o};reglages();S.items=copie(g.items);S.items.forEach(i=>i.id=id++);S.sel=S.items[S.items.length-1].id;maj();cadrer(S.items[0]);}if(j){gardes.splice(j.dataset.jeter,1);comparer();sauver();}};

/* ----- exemples ----- */
const EX=[['Site qui joint le plus de monde',()=>({t:'site',lat:D.ex.A[0],lng:D.ex.A[1],ha:1,nom:'Site A, le plus de monde'})],['Site en secteur défavorisé',()=>({t:'site',lat:D.ex.B[0],lng:D.ex.B[1],ha:1,nom:'Site B, secteur défavorisé'})],['Lien vers un parc',()=>({t:'lien',pts:D.ex.lien,dest:false,velo:false,nom:'Lien piéton vers un parc'})],['Voie cyclable, rue de Martigny',()=>({t:'velo',edges:D.ex.mart,nom:'Voie cyclable, rue de Martigny'})]];
$('exemples').innerHTML=EX.map((x,i)=>'<button class="btn" data-ex="'+i+'">'+x[0]+'</button>').join('');
$('exemples').onclick=e=>{const b=e.target.closest('[data-ex]');if(!b)return;if(outil)choisir(outil);const it=EX[b.dataset.ex][1]();it.t==='velo'?mesureVelo():mesurePied();S.items=[];ajouter(it);cadrer(it);};

/* ----- fichiers, mémoire locale, interface ----- */
function sauver(){try{localStorage.setItem('simulateur-acces-1',JSON.stringify({items:net(S.items),o:S.o,gardes:gardes}));}catch(e){}}
const valide=l=>(Array.isArray(l)?l:[]).filter(i=>i&&(i.t==='site'?isFinite(i.lat)&&isFinite(i.lng)&&i.ha>0:i.t==='lien'?Array.isArray(i.pts)&&i.pts.length>1&&i.pts.every(p=>isFinite(p[0])&&isFinite(p[1])):i.t==='velo'&&Array.isArray(i.edges)&&i.edges.length&&i.edges.every(k=>Number.isInteger(k)&&k>=0&&k<E.M))).map(i=>({...i,ha:+i.ha||undefined,nom:String(i.nom||''),fiche:i.fiche&&typeof i.fiche==='object'?i.fiche:{},id:id++}));
function geojson(){return {type:'FeatureCollection',metadata:{titre:'Simulateur d’accès au plein air de proximité, pilote de Saint-Jérôme',source:'Santé Québec Laurentides, Direction de santé publique',date:new Date().toLocaleDateString('fr-CA'),mesure:S.o,resultat:{gagnent_acces:Math.round(R.gain),dont_defavorises:Math.round(R.gainD),taux_avant:+R.txAv.toFixed(1),taux_apres:+R.txAp.toFixed(1)}},
  features:net(S.items).map(it=>({type:'Feature',properties:{nom:it.nom,type:it.t,...it.fiche,_projet:it},geometry:it.t==='site'?{type:'Point',coordinates:[it.lng,it.lat]}:it.t==='lien'?{type:'LineString',coordinates:it.pts.map(p=>[p[1],p[0]])}:{type:'MultiLineString',coordinates:geo(it).map(l=>l.map(p=>[p[1],p[0]]))}}))};}
const dire=t=>{const s=$('statut');s.textContent=t;s.style.display='block';clearTimeout(dire.h);dire.h=setTimeout(()=>{if(!outil)s.style.display='none';},3500);};
$('exporter').onclick=async()=>{const t=JSON.stringify(geojson()),f='scenario-acces.geojson';
  if(window.claude&&claude.use){try{const d=await claude.use('downloads');if(d){await d.save({filename:f,data:t});return;}}catch(e){dire('Le fichier n’a pas été enregistré.');return;}dire('L’export n’est pas offert dans cette vue. Utilisez le fichier HTML de l’outil.');return;}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'application/geo+json'}));a.download=f;a.click();};
$('importer').onclick=()=>$('fichier').click();
$('fichier').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const j=JSON.parse(await f.text()),l=valide(j.features.map(x=>x.properties._projet||(x.geometry.type==='Point'?{t:'site',lat:x.geometry.coordinates[1],lng:x.geometry.coordinates[0],ha:x.properties.ha||1,nom:x.properties.nom}:x.geometry.type==='LineString'?{t:'lien',pts:x.geometry.coordinates.map(c=>[c[1],c[0]]),nom:x.properties.nom}:null)));if(!l.length)throw 0;l.forEach(i=>{if(!i.nom)i.nom=nomPar(i);});S.items=l;S.sel=l[l.length-1].id;maj();cadrer(l[0]);dire(l.length+(l.length>1?' projets importés':' projet importé'));}catch(x){dire('Ce fichier ne contient aucun projet lisible.');}};
$('rues').innerHTML=D.names.slice(1).map(n=>'<option value="'+esc(n)+'">').join('');
$('rue').onchange=e=>{const v=e.target.value.trim().toLowerCase();if(!v)return;const k=D.names.findIndex((n,i)=>i&&n.toLowerCase()===v),j=k>0?k:D.names.findIndex((n,i)=>i&&n.toLowerCase().includes(v));if(j<1){dire('Rue introuvable.');return;}const b=L.latLngBounds([]);for(let i=0;i<E.M;i++)if(E.en[i]===j)b.extend(E.versLL(E.X(E.ek[2*i]),E.Y(E.ek[2*i])));map.fitBounds(b,{maxZoom:16});};
let z=1;const police=d=>{z=Math.max(.85,Math.min(1.35,z+d*.08));document.documentElement.style.setProperty('--z',z);};$('moins').onclick=()=>police(-1);$('plus').onclick=()=>police(1);
$('methodo-btn').onclick=()=>$('methodo-content').classList.toggle('show');
function bascule(){ouvert=!ouvert;document.querySelector('.main').classList.toggle('collapsed',!ouvert);const t=$('panel-toggle');t.classList.toggle('shifted',!ouvert);lib();setTimeout(()=>map.invalidateSize(),320);}
const lib=()=>{$('panel-toggle').textContent=innerWidth<=800?(ouvert?'Voir la carte':'Voir les résultats'):(ouvert?'◀':'▶');};$('panel-toggle').onclick=bascule;addEventListener('resize',lib);lib();
for(const i of ['panel-toggle','legend','methodo','statut']){L.DomEvent.disableClickPropagation($(i));L.DomEvent.disableScrollPropagation($(i));}
try{const m=JSON.parse(localStorage.getItem('simulateur-acces-1'));if(m){const mo=o=>SEUILS[o?.mode]?.some(s=>s[0]===o.seuil)?{mode:o.mode,seuil:o.seuil,min:[.5,1,10].includes(o.min)?o.min:.5,pistes:!!o.pistes}:{...S.o};S.items=valide(m.items);S.o=mo(m.o);gardes=(m.gardes||[]).map(g=>({nom:String(g.nom),items:valide(g.items),o:mo(g.o)})).filter(g=>g.items.length);S.sel=S.items.length?S.items[S.items.length-1].id:null;}}catch(e){}
reglages();maj();
}
