from model import *
import json,base64
exec(open('export.py').read().split("T=Transformer")[1].join(["T=Transformer",""]).split("ek=np.array")[0]) if False else None
from pyproj import Transformer
T=Transformer.from_crs(32188,4326,always_xy=True)
d=json.load(open('data.json'))
wa=L('water'); wa=wa[wa.geometry.type.isin(['Polygon','MultiPolygon'])]; wa['geometry']=wa.geometry.simplify(5); wa=wa[wa.area>2500]
print(wa.groupby(['subtype','class']).size())
out=[]
for g,n in zip(wa.geometry,wa.names):
    for q in (g.geoms if hasattr(g,'geoms') else [g]):
        if q.area<1500: continue
        out.append(dict(n=(n or {}).get('primary') or '',r=[[[round(a,5) for a in p] for p in zip(*T.transform(*np.asarray(k.coords)[:,:2].T))] for k in [q.exterior,*[i for i in q.interiors if __import__('shapely').Polygon(i).area>1500]]]))
d['water']=out
lts=['residential','cycleway','path','footway','pedestrian','service','track','unclassified','living_street']
C=Net(lines(seg[seg['class'].isin(lts)])); w=Net(lines(WALK)); pos={tuple(k):i for i,k in enumerate(map(tuple,w.xy))}
dd,ii=C.t.query(OXY); miss=[i for i in set(ii) if tuple(C.xy[i]) not in pos]; print('manquants',len(miss),'eau',len(out))
b=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
d['cn']=b(np.array([pos.get(tuple(C.xy[i]),0) for i in ii],'<u2')); d['cd']=b((dd*10).round().clip(0,65535).astype('<u2'))
s=json.dumps(d,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c'); open('data.json','w').write(s); print(len(s)/1e6)
