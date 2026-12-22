from model import *
import pickle
net=Net(lines(WALK)); P=list(pk.geometry); base=access(net,P); de=eucl(P)
print('verif 20000:',len(o),o.geometry.nunique(), 'par AD min/med/max',o.groupby('ADIDU').size().describe()[['min','50%','max']].tolist())
Q=o.QuintMat.values; w=o.w.values; S=300
D45=Q>=4
def rep(n,d,b=base,s=S):
    g=(d<=s)&(b>s); q1=pct(d,s,Q==1);q5=pct(d,s,Q==5)
    print(f'{n}: tous {pct(b,s):.1f}->{pct(d,s):.1f}; pers. gagnees {w[g].sum():.0f} dont Q4-5 {w[g&D45].sum():.0f} ({100*w[g&D45].sum()/max(w[g].sum(),1):.0f}%); Q4-5 {pct(b,s,D45):.1f}->{pct(d,s,D45):.1f}; Q0-3 {pct(b,s,~D45):.1f}->{pct(d,s,~D45):.1f}')
# --- S1 site : grille de sites candidats de 1 ha a 250 m sur noeuds proches
x0,y0,x1,y1=sj.total_bounds; gx,gy=np.meshgrid(np.arange(x0,x1,250),np.arange(y0,y1,250)); c=np.c_[gx.ravel(),gy.ravel()]
dd,ii=net.t.query(c); c=c[dd<120]
ot=cKDTree(OXY); best=[]
Dn,In=net.t.query(OXY)
t=time.time()
cnt=np.array([w[(lambda k:np.array(k,int))(ot.query_ball_point(p,360))][base[np.array(ot.query_ball_point(p,360),int)]>S].sum() for p in c])
cntd=np.array([ (w*D45)[np.array(ot.query_ball_point(p,360),int)][base[np.array(ot.query_ball_point(p,360),int)]>S].sum() for p in c])
def site(p):
    e=entries(net,Point(p).buffer(56.4)); 
    if len(e)==0: return base
    d=net.dist(e,1600); return np.minimum(base,d[In]+Dn)
def top(score,mask,n=25):
    r=[]
    for k in np.argsort(-score)[:n]:
        d=site(c[k]); g=(d<=S)&(base>S)&mask; r.append((w[g].sum(),k))
    return max(r)
a=top(cnt,np.ones(len(o),bool)); bb=top(cntd,D45); print('recherche',round(time.time()-t,1))
for n,(v,k) in (('Site A (max total)',a),('Site B (max defavorises)',bb)):
    t=time.time(); d=site(c[k]); print(n,Point(c[k]),round(time.time()-t,3),'s'); rep(n,d); rep(n+' 500',d,s=500)
    p=[*P,Point(c[k]).buffer(56.4)]; e2=eucl(p); print('   vol d oiseau gagnees',w[(e2<=S)&(de>S)].sum().round())
    pickle.dump(c[k],open(f'/tmp/w/s/{n[5]}.pkl','wb'))
# --- S2 lien pieton : grappe 24750236 vers parc le plus proche
for ad in ('24750236','24750149','24750125','24750231'):
    m=(o.ADIDU.astype(str)==ad).values&(de<=300)&(base>800)
    cen=np.average(OXY[m],axis=0,weights=w[m]); n0=net.xy[net.t.query(cen)[1]]
    pr=min(P,key=lambda g:g.distance(Point(n0))); ln=shapely.shortest_line(Point(n0),pr)
    # bout du lien = entree du parc; relie aussi au reseau de l'autre cote si <25 m
    end=np.array(ln.coords)[1]
    s=net.t.query(cen)[1]
    d=net.dist([s],1600); d2=np.minimum(base,d[In]+Dn+ln.length)
    print(ad,'lien',round(ln.length),'m, parc',round(pr.area/1e4,1),'ha'); rep('  Lien 300',d2); rep('  Lien 500',d2,s=500); print('   vol d oiseau: +0')
# --- S3 velo calme
lts=seg[seg['class'].isin(['residential','cycleway','path','footway','pedestrian','service','track','unclassified','living_street'])]
nb=Net(lines(lts)); big=[g for g in P if g.area>=1e5]; print('grands parcs',len(big))
ba=access(nb,big,3750); print('velo calme <=3,75 km :',round(pct(ba,3750),1),'Q4-5',round(pct(ba,3750,D45),1))
full=Net(lines(seg[~seg['class'].isin(['motorway','trunk'])])); bf=access(full,big,3750); print('toutes rues :',round(pct(bf,3750),1),round(pct(bf,3750,D45),1))
print('piste lineaire: longueur cycleway km',round(seg[seg['class']=='cycleway'].clip(sj.union_all()).length.sum()/1e3,1))
json.dump(dict(n=len(net.xy),I=list(map(int,net.I)),J=list(map(int,net.J)),W=[round(x,1) for x in net.W],on=In.tolist(),od=Dn.round(1).tolist(),src=np.unique(np.concatenate([entries(net,p) for p in P])).tolist(),new=entries(net,Point(c[bb[1]]).buffer(56.4)).tolist(),w=w.round(3).tolist()),open('/tmp/w/s/g.json','w'))
