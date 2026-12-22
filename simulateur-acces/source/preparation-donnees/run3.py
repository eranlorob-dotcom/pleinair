from model import *
exec(open('/tmp/w/s/run2.py').read().split('# --- S1')[0].split('import pickle')[1])
lts=['residential','cycleway','path','footway','pedestrian','service','track','unclassified','living_street']
big=[g for g in P if g.area>=1e5]
nm=seg.names.map(lambda n:n['primary'] if n is not None else None)
inside=seg.intersects(sj.union_all())
# destination lineaire
cw=seg[(seg['class']=='cycleway')&inside]; q=shapely.STRtree(shapely.points(net.xy)); 
src=np.unique(np.concatenate([q.query(g.buffer(1),predicate='contains') for g in cw.geometry]+[entries(net,p) for p in P])); dl=np.minimum(base,net.dist(src,1600)[In]+Dn) if 'In' in globals() else None
Dn,In=net.t.query(OXY); dl=np.minimum(base,net.dist(src,1600)[In]+Dn); print('pistes comptees comme destination, 300 m:',round(pct(dl,300),1),'Q4-5',round(pct(dl,300,D45),1),'; 500:',round(pct(dl,500),1))
L0=seg[seg['class'].isin(lts)]; b0=access(Net(lines(L0)),big,3750); print('velo base',round(pct(b0,3750),1),round(pct(b0,3750,D45),1))
art=seg[seg['class'].isin(['primary','secondary','tertiary'])&inside]; ln=art.length.groupby(nm).sum().sort_values(ascending=False).head(16)
t=time.time()
for n in ln.index:
    A=pd.concat([L0,art[nm[art.index]==n]]); d=access(Net(lines(A)),big,3750); g=(d<=3750)&(b0>3750)
    print(n,round(ln[n]/1000,1),'km ; +',round(w[g].sum()),'dont Q4-5',round(w[g&D45].sum()),'->',round(pct(d,3750),1),round(pct(d,3750,D45),1)); 
    if time.time()-t>45: break
