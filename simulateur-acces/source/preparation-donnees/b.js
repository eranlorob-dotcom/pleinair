const G=JSON.parse(require('fs').readFileSync('/tmp/w/s/g.json'));const {n,I,J,W}=G;
let t=performance.now();const m=I.length,deg=new Int32Array(n+1);for(let k=0;k<m;k++){deg[I[k]+1]++;deg[J[k]+1]++}for(let i=0;i<n;i++)deg[i+1]+=deg[i];
const pos=deg.slice(),adj=new Int32Array(2*m),wt=new Float64Array(2*m);for(let k=0;k<m;k++){let a=pos[I[k]]++;adj[a]=J[k];wt[a]=W[k];a=pos[J[k]]++;adj[a]=I[k];wt[a]=W[k]}
console.log('graphe ms',(performance.now()-t).toFixed(0));
function dij(src,lim,d){const h=[];const up=i=>{while(i){const p=(i-1)>>1;if(h[p][0]<=h[i][0])break;[h[p],h[i]]=[h[i],h[p]];i=p}};const pop=()=>{const r=h[0],l=h.pop();if(h.length){h[0]=l;let i=0;for(;;){let c=2*i+1;if(c>=h.length)break;if(c+1<h.length&&h[c+1][0]<h[c][0])c++;if(h[i][0]<=h[c][0])break;[h[i],h[c]]=[h[c],h[i]];i=c}}return r};
for(const s of src){d[s]=0;h.push([0,s]);up(h.length-1)}let v=0;while(h.length){const [x,u]=pop();if(x>d[u])continue;v++;for(let k=deg[u];k<deg[u+1];k++){const y=x+wt[k];if(y<=lim&&y<d[adj[k]]){d[adj[k]]=y;h.push([y,adj[k]]);up(h.length-1)}}}return v}
const pop=d=>{let s=0;for(let i=0;i<G.on.length;i++)if(d[G.on[i]]+G.od[i]<=300)s+=G.w[i];return s};
const d=new Float64Array(n).fill(1e9);t=performance.now();dij(G.src,1600,d);const b=pop(d);console.log('base ms',(performance.now()-t).toFixed(0),b.toFixed(0));
const r=[];let v;for(let k=0;k<20;k++){const e=d.slice();t=performance.now();v=dij(G.new,1600,e);const c=pop(e);r.push(performance.now()-t);var g=c-b}r.sort((a,b)=>a-b);console.log('scenario ms mediane',r[10].toFixed(1),'gain',g.toFixed(0),'noeuds visites',v)
