import pyarrow.parquet as pq,geopandas as gpd,pandas as pd,numpy as np,shapely,time,json
from shapely.geometry import Point,LineString
from shapely.ops import substring
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
D='/tmp/w/d/'
def L(t):
    d=pq.read_table(D+f'osm/{t}.parquet').to_pandas()
    return gpd.GeoDataFrame(d.drop(columns='geometry'),geometry=shapely.from_wkb(d.geometry),crs=4326).to_crs(32188)
da=gpd.read_file(D+'inspq/sj.gpkg').to_crs(32188)
sj=da[(da.SDRNOM.str.contains('Saint-J'))&(da.ADPOP2021>0)].copy()
seg=L('segment'); seg=seg[seg.subtype=='road']
WALK=seg[~seg['class'].isin(['motorway','trunk'])]
# bati residentiel: empreinte 40-1500 m2, hors zones commerciales/industrielles/ecoles
b=L('building'); b=b[(b.subtype.isna()|b.subtype.eq('residential'))&~b['class'].isin(['garage','shed','roof'])].copy()
b['a']=b.area; b=b[(b.a>=60)&(b.a<=2500)]; b['geometry']=b.centroid
lu=L('land_use'); lup=lu[lu.geometry.type.isin(['Polygon','MultiPolygon'])]
nr=lup[lup['class'].isin(['commercial','retail','industrial','school','college','hospital','farmyard','farmland','cemetery','quarry','landfill'])]
b=b[~b.index.isin(gpd.sjoin(b,nr[['geometry']],predicate='within').index)]
o=gpd.sjoin(b[['a','geometry']],sj[['ADIDU','ADPOP2021','QuintMat','QuintMatRSS','QuintSoc','geometry']],predicate='within')
o=o[~o.index.duplicated()]
o['w']=o.ADPOP2021*o.a/o.groupby('ADIDU').a.transform('sum'); o=o.reset_index(drop=True)
# parcs publics >=0,5 ha
pk=lup[lup['class'].isin(['park','nature_reserve','recreation_ground','dog_park'])&~lup['class'].eq('dog_park')].copy(); pk=pk[pk.area>=5000].reset_index(drop=True)
class Net:
    def __init__(s,lines,step=60):
        ids={};pts=[];I=[];J=[];W=[]
        def nid(p):
            k=(round(p[0],1),round(p[1],1))
            if k not in ids: ids[k]=len(pts);pts.append(k)
            return ids[k]
        for g,cons in lines:
            c=np.asarray(g.coords)[:,:2]; dd=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]; T=dd[-1]
            if T<=0: continue
            cut=set([0,T])
            if cons is not None: cut|={x*T for x in cons}
            cs=sorted(cut); full=set(cs)
            for u,v in zip(cs[:-1],cs[1:]):
                n=int((v-u)//step)
                full|={u+(v-u)*k/(n+1) for k in range(1,n+1)}
            cs=sorted(full); P=[(np.interp(x,dd,c[:,0]),np.interp(x,dd,c[:,1])) for x in cs]
            N=[nid(p) for p in P]
            for a,bb,u,v in zip(N[:-1],N[1:],cs[:-1],cs[1:]):
                if a!=bb: I.append(a);J.append(bb);W.append(max(v-u,.1))
        s.xy=np.array(pts);n=len(pts)
        e=pd.DataFrame(dict(a=np.minimum(I,J),b=np.maximum(I,J),w=W)).groupby(['a','b']).w.min().reset_index(); s.I,s.J,s.W=e.a.values,e.b.values,e.w.values
        m=csr_matrix((e.w,(e.a,e.b)),shape=(n,n)); s.g=m+m.T; s.t=cKDTree(s.xy)
    def dist(s,src,lim):
        return dijkstra(s.g,directed=False,indices=np.unique(src),limit=lim,min_only=True)
def lines(df): return [(g,[c['at'] for c in cs]) for g,cs in zip(df.geometry,df.connectors)]
def entries(net,poly,buf=25):
    q=shapely.points(net.xy); t=shapely.STRtree(q); r=t.query(poly.buffer(buf),predicate='contains')
    return r
OXY=np.c_[o.geometry.x,o.geometry.y]
def access(net,parks,lim=1600):
    e=np.unique(np.concatenate([entries(net,p) for p in parks]+[np.array([],int)])); d=net.dist(e,lim)
    dd,ii=net.t.query(OXY); r=d[ii]+dd; return r
def eucl(parks):
    t=shapely.STRtree(parks); i=t.nearest(o.geometry.values); return shapely.distance(o.geometry.values,np.array(parks,object)[i])
def pct(d,s,m=None):
    m=np.ones(len(o),bool) if m is None else m
    return 100*o.w[m&(d<=s)].sum()/o.w[m].sum()
def show(n,d):
    for s in (300,500,800): print(f'{n} <= {s} m: tous {pct(d,s):.1f}', ' '.join(f'Q{q}:{pct(d,s,o.QuintMat.eq(q).values):.1f}' for q in range(1,6)))
