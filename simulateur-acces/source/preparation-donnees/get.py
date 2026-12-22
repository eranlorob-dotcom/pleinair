import sys,os,pyarrow.dataset as ds,pyarrow.fs as fs,pyarrow.compute as pc,time
theme,typ,cols=sys.argv[1],sys.argv[2],sys.argv[3].split(',')
t=time.time()
prox=os.environ.get('HTTPS_PROXY')
s3=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=prox)
d=ds.dataset(f'overturemaps-us-west-2/release/2026-12-16.0/theme={theme}/type={typ}/',filesystem=s3,format='parquet')
W,S,E,N=-74.18,45.71,-73.91,45.89
f=(pc.field('bbox','xmin')<E)&(pc.field('bbox','xmax')>W)&(pc.field('bbox','ymin')<N)&(pc.field('bbox','ymax')>S)
tb=d.to_table(columns=cols,filter=f)
import pyarrow.parquet as pq
pq.write_table(tb,f'/tmp/w/d/osm/{typ}.parquet');print(typ,tb.num_rows,round(time.time()-t))
