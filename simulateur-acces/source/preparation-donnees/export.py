from model import *
import base64,pickle
from pyproj import Transformer
nm=seg.names.map(lambda n:n['primary'] if n is not None else None)
# reseau avec attributs : bit1 = calme velo, bit2 = piste cyclable hors rue, bit4 = service
lts=['residential','cycleway','path','footway','pedestrian','service','track','unclassified','living_street']
names=['']+sorted(set(nm[WALK.index].dropna())); ni={n:i for i,n in enumerate(names)}
E={};ids={};pts=[]
def nid(p):
    k=(round(p[0],1),round(p[1],1))
    if k not in ids: ids[k]=len(pts);pts.append(k)
    return ids[k]
net=Net(lines(WALK))
pos={tuple(k):i for i,k in enumerate(map(tuple,net.xy))}
for (g,cons),cl,name in zip(lines(WALK),WALK['class'],nm[WALK.index]):
    one=Net.__new__(Net)
    try: one.__init__([(g,cons)])
    except Exception: continue
    fl=(1 if cl in lts else 0)|(2 if cl=='cycleway' else 0)|(4 if cl=='service' else 0)|(8 if cl in('primary','secondary','tertiary') else 0)
    for a,b_,w_ in zip(one.I,one.J,one.W):
        A=pos[tuple(one.xy[a])];B=pos[tuple(one.xy[b_])]; k=(min(A,B),max(A,B))
        o_=E.get(k)
        if o_ is None: E[k]=[w_,fl,ni.get(name,0) if isinstance(name,str) else 0]
        else: o_[0]=min(o_[0],w_);o_[1]|=fl;o_[2]=o_[2] or (ni.get(name,0) if isinstance(name,str) else 0)
print('aretes',len(E),len(net.I),'noeuds',len(net.xy))
T=Transformer.from_crs(32188,4326,always_xy=True)
lon0,lat0=-74.20,45.69; KX=np.cos(np.radians(45.79))*111319.49/1.0; KY=111150.0
def enc(xy):
    lo,la=T.transform(xy[:,0],xy[:,1]); return np.c_[(np.array(lo)-lon0)*KX*2,(np.array(la)-lat0)*KY*2].round().astype('<u2')
b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
ek=np.array(list(E),dtype='<u2'); ev=list(E.values())
Dn,In=net.t.query(OXY); adi=sj.reset_index(drop=True); dix={v:i for i,v in enumerate(adi.ADIDU)}
P=list(pk.geometry); pn=pk.names.map(lambda n:n['primary'] if n is not None else '')
inside=seg.intersects(sj.union_all())
def rings(g):
    g=g.simplify(4); gs=g.geoms if hasattr(g,'geoms') else [g]
    return [[[round(x,5),round(y,5)] for x,y in np.c_[T.transform(*np.asarray(q.exterior.coords)[:,:2].T)].tolist()] for q in gs if not q.is_empty]
mk=nm.eq('Rue de Martigny')&seg['class'].isin(['primary','secondary','tertiary'])&inside
sg=nm.eq('Rue Saint-Georges')&seg['class'].isin(['primary','secondary','tertiary'])&inside
def eids(mask):
    S=set(); ks={k:i for i,k in enumerate(E)}
    for g,c in lines(seg[mask]):
        one=Net([(g,c)])
        for a,b_ in zip(one.I,one.J):
            A=pos[tuple(one.xy[a])];B=pos[tuple(one.xy[b_])];S.add(ks[(min(A,B),max(A,B))])
    return sorted(S)
AA,BB=[np.array(pickle.load(open(f'/tmp/w/s/{k}.pkl','rb'))) for k in 'AB']
base=access(net,P);de=eucl(P)
m=(o.ADIDU.astype(str)=='24750236').values&(de<=300)&(base>800); cen=np.average(OXY[m],axis=0,weights=o.w[m]); n0=net.xy[net.t.query(cen)[1]]
pr=min(P,key=lambda g:g.distance(Point(n0))); ln=shapely.shortest_line(Point(n0),pr)
ll=lambda c:[[round(a,6) for a in reversed(T.transform(*q))] for q in c]
data=dict(o=[lon0,lat0,KX*2,KY*2],nodes=b64(enc(net.xy)),ek=b64(ek),ew=b64(np.array([e[0]*10 for e in ev]).round().clip(1,65535).astype('<u2')),ef=b64(np.array([e[1] for e in ev],'u1')),en=b64(np.array([e[2] for e in ev],'<u2')),names=names,
 bx=b64(enc(OXY)),bn=b64(In.astype('<u2')),bd=b64((Dn*10).round().clip(0,65535).astype('<u2')),bw=b64(o.w.values.astype('<f4')),ba=b64(o.ADIDU.map(dix).values.astype('u1')),
 da=[dict(q=int(q),qs=int(s),p=int(p),r=rings(g)) for q,s,p,g in zip(adi.QuintMat,adi.QuintSoc,adi.ADPOP2021,adi.geometry)],
 parks=[dict(n=n or '',a=round(g.area/1e4,2),e=[int(x) for x in entries(net,g)],r=rings(g)) for n,g in zip(pn,P)],
 ex=dict(A=ll([AA])[0],B=ll([BB])[0],lien=ll([n0,ln.coords[1]]),mart=eids(mk),stg=eids(sg)))
s=json.dumps(data,ensure_ascii=False,separators=(',',':')); open('/tmp/w/s/data.json','w').write(s); print(len(s)/1e6,'Mo',len(names),[len(v) for v in data['ex'].values()])
