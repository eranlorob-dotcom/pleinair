from model import *
t=time.time(); net=Net(lines(WALK)); print('noeuds',len(net.xy),'pop',o.w.sum(),'AD',sj.shape[0],'bat',len(o),'parcs',len(pk),'pop manquante',sj.ADPOP2021.sum()-o.w.sum(),round(time.time()-t,1),'s')
print('pop par Q',o.groupby('QuintMat').w.sum().round().to_dict())
P=list(pk.geometry); de=eucl(P); t=time.time(); dn=access(net,P); print('calc',round(time.time()-t,2))
show('eucl',de); show('reseau',dn)
gap=(de<=300)&(dn>800); print('proche a vol d oiseau, loin par reseau',o.w[gap].sum())
x=o.assign(de=de,dn=dn)[gap].groupby(['ADIDU','QuintMat']).agg(w=('w','sum'),x=('geometry',lambda g:g.x.mean()),y=('geometry',lambda g:g.y.mean()),de=('de','mean')).sort_values('w',ascending=False).head(12);print(x)
o['dn']=dn;o['de']=de;o.to_pickle('/tmp/w/s/o.pkl')
