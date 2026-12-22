/* ===== Moteur de calcul : réseau, plus courts chemins, effet d'un scénario ===== */
function creerMoteur(D){
  const oct=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
  const [LON0,LAT0,KX,KY]=D.o;                         // unités internes : demi-mètres, puis mètres
  const nx=new Uint16Array(oct(D.nodes)), N=nx.length/2;
  const ek=new Uint16Array(oct(D.ek)), ew=new Uint16Array(oct(D.ew)), ef=new Uint8Array(oct(D.ef)), en=new Uint16Array(oct(D.en)), M=ew.length;
  const bx=new Uint16Array(oct(D.bx)), bn=new Uint16Array(oct(D.bn)), bd=new Uint16Array(oct(D.bd)), bw=new Float32Array(oct(D.bw)), ba=new Uint8Array(oct(D.ba)), cn=new Uint16Array(oct(D.cn)), cd=new Uint16Array(oct(D.cd)), B=bn.length;
  const X=i=>nx[2*i]/2, Y=i=>nx[2*i+1]/2;
  const versXY=(lat,lng)=>[(lng-LON0)*KX/2,(lat-LAT0)*KY/2], versLL=(x,y)=>[LAT0+y*2/KY,LON0+x*2/KX];
  // graphe compact
  const deg=new Int32Array(N+1); for(let k=0;k<2*M;k++)deg[ek[k]+1]++; for(let i=0;i<N;i++)deg[i+1]+=deg[i];
  const p=deg.slice(), adj=new Int32Array(2*M), ae=new Int32Array(2*M);
  for(let k=0;k<M;k++){let a=ek[2*k],b=ek[2*k+1];adj[p[a]]=b;ae[p[a]++]=k;adj[p[b]]=a;ae[p[b]++]=k;}
  // index spatial des nœuds
  const C=100, grille=new Map(), cle=(x,y)=>Math.floor(x/C)*4096+Math.floor(y/C);
  for(let i=0;i<N;i++){const k=cle(X(i),Y(i));(grille.get(k)||grille.set(k,[]).get(k)).push(i);}
  function noeudsPres(x,y,r){const out=[];for(let a=Math.floor((x-r)/C);a<=Math.floor((x+r)/C);a++)for(let b=Math.floor((y-r)/C);b<=Math.floor((y+r)/C);b++)
    for(const i of grille.get(a*4096+b)||[]){const d=Math.hypot(X(i)-x,Y(i)-y);if(d<=r)out.push([d,i]);}return out.sort((u,v)=>u[0]-v[0]);}
  const calmeBase=new Uint8Array(M); for(let k=0;k<M;k++)calmeBase[k]=ef[k]&1;
  const pisteNoeuds=[...new Set([].concat(...Array.from({length:M},(_,k)=>ef[k]&2?[ek[2*k],ek[2*k+1]]:[])))];
  const parcsXY=D.parks.map(q=>q.r.map(r=>r.map(c=>versXY(c[1],c[0]))));
  const eauXY=D.water.map(q=>q.r.map(r=>r.map(c=>versXY(c[1],c[0]))));
  const dedans=(x,y,r)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,d]=r[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)s=!s;}return s;};
  const distSeg=(x,y,a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(y-a[1])*v)/((u*u+v*v)||1)));return Math.hypot(a[0]+t*u-x,a[1]+t*v-y);};
  function distPoly(x,y,rs){let m=1e9;for(const r of rs){if(dedans(x,y,r))return 0;for(let i=1;i<r.length;i++)m=Math.min(m,distSeg(x,y,r[i-1],r[i]));}return m;}
  const dansEau=(x,y)=>eauXY.some(rs=>dedans(x,y,rs[0])&&!rs.slice(1).some(h=>dedans(x,y,h)));

  function densifier(pts,pas){const q=pts.map(c=>versXY(c[0],c[1])),o=[q[0]];for(let i=1;i<q.length;i++){const [a,b]=q[i-1],[c,d]=q[i],L=Math.hypot(c-a,d-b),n=Math.max(1,Math.ceil(L/pas));for(let k=1;k<=n;k++)o.push([a+(c-a)*k/n,b+(d-b)*k/n]);}return o;}
  const longueur=pts=>{let s=0;const q=pts.map(c=>versXY(c[0],c[1]));for(let i=1;i<q.length;i++)s+=Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]);return s;};
  const longueurAretes=es=>es.reduce((s,k)=>s+ew[k]/10,0);

  /* Prolonge le réseau avec les éléments du scénario */
  function reseau(items){
    const sup=[], liens=new Map(), calme=new Set(), dest=[]; // sup : nœuds ajoutés [x,y,indiceItem]
    const lier=(a,b,w,c)=>{(liens.get(a)||liens.set(a,[]).get(a)).push([b,w,c]);(liens.get(b)||liens.set(b,[]).get(b)).push([a,w,c]);};
    items.forEach((it,k)=>{
      it.avis=[];
      if(it.t==='velo'){it.edges.forEach(e=>calme.add(e));return;}
      if(it.t!=='lien')return;
      const q=densifier(it.pts,20), deb=sup.length; let accroche=0;
      const anciens=sup.slice();
      q.forEach((c,i)=>{const id=N+sup.length;sup.push([c[0],c[1],k]);
        if(i)lier(id-1,id,Math.hypot(c[0]-q[i-1][0],c[1]-q[i-1][1]),it.velo);
        const bout=i===0||i===q.length-1, pr=noeudsPres(c[0],c[1],bout?40:12)[0];
        if(pr){lier(id,pr[1],pr[0],it.velo);accroche++;}
        anciens.forEach((s,j)=>{const d=Math.hypot(s[0]-c[0],s[1]-c[1]);if(d<=12)lier(id,N+j,d,it.velo);});});
      if(!accroche)it.avis.push('Ce tracé ne touche aucune rue ni aucun sentier : il ne change rien au calcul.');
      if(q.some(c=>dansEau(c[0],c[1])))it.avis.push('Ce tracé traverse un plan ou un cours d’eau. Le calcul suppose un pont ou une passerelle.');
      if(it.dest)dest.push(Array.from({length:q.length},(_,i)=>N+deb+i));
    });
    return {sup,liens,calme,dest};
  }
  /* Rayon d'un site circulaire équivalent */
  const rayon=ha=>Math.sqrt(ha*1e4/Math.PI);
  function entreesSite(it,R){const [x,y]=versXY(it.lat,it.lng),r=rayon(it.ha)+25;const e=noeudsPres(x,y,r).map(u=>[u[1],0]);
    R.sup.forEach((s,j)=>{if(Math.hypot(s[0]-x,s[1]-y)<=r)e.push([N+j,0]);});
    if(!e.length){const pr=noeudsPres(x,y,r+150)[0];if(pr){const d=pr[0]-rayon(it.ha);e.push([pr[1],d]);it.avis.push('Aucune rue ni aucun sentier ne touche ce site. Le calcul ajoute un accès de '+Math.round(d)+' m.');}
      else it.avis.push('Ce site est à plus de 150 m de toute rue ou de tout sentier : personne n’y a accès dans le calcul.');}
    if(dansEau(x,y))it.avis.push('Le centre de ce site est dans l’eau.');
    return e;}

  /* o = {mode:'pied'|'velo', seuil, min (ha), pistes:bool}. Rend, par bâtiment, le nombre de lieux à portée. */
  function calculer(items,o){
    const R=reseau(items), T=N+R.sup.length, velo=o.mode==='velo', S=o.seuil;
    const nb=new Uint16Array(B), dist=new Float64Array(T).fill(1e9);
    const passe=k=>!velo||calmeBase[k]||R.calme.has(k);
    const groupes=[];
    D.parks.forEach((q,i)=>{if(q.a<o.min)return;const e=q.e.map(n=>[n,0]);
      R.sup.forEach((s,j)=>{if(distPoly(s[0],s[1],parcsXY[i])<=25)e.push([N+j,0]);});groupes.push(e);});
    if(o.pistes)groupes.push(pisteNoeuds.map(n=>[n,0]));
    items.forEach(it=>{if(it.t!=='site')return;const e=entreesSite(it,R);
      if(it.ha<o.min)it.avis.push('Ce site est plus petit que la taille minimale mesurée : il ne compte pas.');else groupes.push(e);});
    R.dest.forEach(g=>groupes.push(g.map(n=>[n,0])));
    // bâtiments par nœud d'accrochage
    if(!calculer.idx){const f=(a)=>{const m=new Map();for(let i=0;i<B;i++)(m.get(a[i])||m.set(a[i],[]).get(a[i])).push(i);return m;};calculer.idx={pied:f(bn),velo:f(cn)};}
    const nouv=new Map(); // bâtiments plus près d'un nœud ajouté que de leur nœud habituel
    if(R.sup.length){const g=new Map();R.sup.forEach((s,j)=>{const k=cle(s[0],s[1]);(g.get(k)||g.set(k,[]).get(k)).push(j);});
      for(let i=0;i<B;i++){const x=bx[2*i]/2,y=bx[2*i+1]/2,lim=Math.min(100,(velo?cd:bd)[i]/10);let m=lim,mj=-1;
        const a=Math.floor(x/C),b=Math.floor(y/C);for(let u=a-1;u<=a+1;u++)for(let v=b-1;v<=b+1;v++){const l=g.get(u*4096+v);if(l)for(const j of l){const d=Math.hypot(R.sup[j][0]-x,R.sup[j][1]-y);if(d<m){m=d;mj=j;}}}
        if(mj>=0)(nouv.get(N+mj)||nouv.set(N+mj,[]).get(N+mj)).push([i,m]);}}
    const calmeN=n=>{for(let k=deg[n];k<deg[n+1];k++)if(R.calme.has(ae[k]))return true;return false;};
    for(const src of groupes){
      const tas=[],touche=[];
      const monte=i=>{while(i){const q=(i-1)>>1;if(tas[q][0]<=tas[i][0])break;const t=tas[q];tas[q]=tas[i];tas[i]=t;i=q;}};
      const met=(n,d)=>{if(d<=S&&d<dist[n]){if(dist[n]===1e9)touche.push(n);dist[n]=d;tas.push([d,n]);monte(tas.length-1);}};
      for(const [n,d] of src)met(n,d);
      while(tas.length){const [d,n]=tas[0],der=tas.pop();if(tas.length){tas[0]=der;let i=0;for(;;){let c=2*i+1;if(c>=tas.length)break;if(c+1<tas.length&&tas[c+1][0]<tas[c][0])c++;if(tas[i][0]<=tas[c][0])break;const t=tas[i];tas[i]=tas[c];tas[c]=t;i=c;}}
        if(d>dist[n])continue;
        if(n<N)for(let k=deg[n];k<deg[n+1];k++)if(passe(ae[k]))met(adj[k],d+ew[ae[k]]/10);
        const l=R.liens.get(n);if(l)for(const [m,w,c] of l)if(!velo||c)met(m,d+w);}
      const vu=new Set(), idx=calculer.idx[velo?'velo':'pied'], dd=velo?cd:bd;
      for(const n of touche){const d=dist[n];
        const l=idx.get(n);if(l)for(const i of l)if(d+dd[i]/10<=S)vu.add(i);
        if(velo&&n<N&&R.calme.size&&calmeN(n)){const l2=calculer.idx.pied.get(n);if(l2)for(const i of l2)if(d+bd[i]/10<=S)vu.add(i);}
        const s=nouv.get(n);if(s)for(const [i,w] of s)if(d+w<=S)vu.add(i);}
      vu.forEach(i=>nb[i]++);
      for(const n of touche)dist[n]=1e9;
    }
    return nb;
  }
  const defav=new Uint8Array(B);for(let i=0;i<B;i++)defav[i]=D.da[ba[i]].q>=4?1:0;
  function bilan(av,ap){const r={tot:0,totD:0,av:0,avD:0,ap:0,apD:0,gain:0,gainD:0,perte:0,sAv:0,sAvD:0,sAp:0,sApD:0};
    for(let i=0;i<B;i++){const w=bw[i],d=defav[i];r.tot+=w;if(d)r.totD+=w;
      if(av[i]){r.av+=w;if(d)r.avD+=w;}if(ap[i]){r.ap+=w;if(d)r.apD+=w;}
      if(ap[i]&&!av[i]){r.gain+=w;if(d)r.gainD+=w;}
      r.sAv+=w*av[i];r.sAp+=w*ap[i];if(d){r.sAvD+=w*av[i];r.sApD+=w*ap[i];}}
    const t=r.tot-r.totD;return Object.assign(r,{txAvD:100*r.avD/r.totD,txApD:100*r.apD/r.totD,txAvA:100*(r.av-r.avD)/t,txApA:100*(r.ap-r.apD)/t,txAv:100*r.av/r.tot,txAp:100*r.ap/r.tot,
      nAvD:r.sAvD/r.totD,nApD:r.sApD/r.totD,nAvA:(r.sAv-r.sAvD)/t,nApA:(r.sAp-r.sApD)/t});}
  /* Chemin le plus court entre deux nœuds, en suivant les rues (pour tracer une voie cyclable) */
  function chemin(a,b){const d=new Map([[a,0]]),av=new Map(),tas=[[0,a]];
    const bx_=X(b),by_=Y(b),h=n=>Math.hypot(X(n)-bx_,Y(n)-by_);
    const monte=i=>{while(i){const q=(i-1)>>1;if(tas[q][0]<=tas[i][0])break;const t=tas[q];tas[q]=tas[i];tas[i]=t;i=q;}};
    while(tas.length){const [f,n]=tas[0],der=tas.pop();if(tas.length){tas[0]=der;let i=0;for(;;){let c=2*i+1;if(c>=tas.length)break;if(c+1<tas.length&&tas[c+1][0]<tas[c][0])c++;if(tas[i][0]<=tas[c][0])break;const t=tas[i];tas[i]=tas[c];tas[c]=t;i=c;}}
      if(n===b){const es=[],ns=[b];let u=b;while(u!==a){const [v,k]=av.get(u);es.push(k);ns.push(v);u=v;}return {edges:es.reverse(),noeuds:ns.reverse()};}
      const dn=d.get(n);if(f>dn+h(n)+1e-6)continue;
      for(let k=deg[n];k<deg[n+1];k++){const m=adj[k],e=ae[k],w=ew[e]/10;const nd=dn+w;if(nd<(d.get(m)??1e18)){d.set(m,nd);av.set(m,[n,e]);tas.push([nd+h(m),m]);monte(tas.length-1);}}}
    return null;}
  function plusPres(lat,lng,r){const [x,y]=versXY(lat,lng);const q=noeudsPres(x,y,r||200)[0];return q?q[1]:-1;}
  function rue(lat,lng){const [x,y]=versXY(lat,lng);for(const [,n] of noeudsPres(x,y,250))for(let k=deg[n];k<deg[n+1];k++)if(en[ae[k]])return D.names[en[ae[k]]];return '';}
  const rueAretes=es=>{const c={};es.forEach(e=>{if(en[e])c[en[e]]=(c[en[e]]||0)+ew[e];});const k=Object.keys(c).sort((a,b)=>c[b]-c[a])[0];return k?D.names[k]:'';};
  return {N,M,B,X,Y,ek,ef,en,bx,bw,ba,defav,versXY,versLL,calculer,bilan,chemin,plusPres,rue,rueAretes,longueur,longueurAretes,rayon,deg,ae};
}
if(typeof module!=='undefined')module.exports=creerMoteur;
