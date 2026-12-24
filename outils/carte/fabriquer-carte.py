import numpy as np, shapefile, zlib, base64, math
from PIL import Image, ImageDraw
from scipy import ndimage as nd
W,H=1000,574; L0,T0,PD=-24.6,71.6,13.5
S=4
def xy(lon,lat,s=1): return ((lon-L0)*PD*s,(T0-lat)*PD*s)
def poly(name,img,v,minr=None):
    d=ImageDraw.Draw(img); r=shapefile.Reader(f'ne/{name}/ne_10m_{name}')
    for sh in r.shapes():
        if not len(sh.points): continue
        b=sh.bbox
        if b[2]<L0-1 or b[0]>L0+W/PD+1 or b[3]<T0-H/PD-1 or b[1]>T0+1: continue
        ps=list(sh.parts)+[len(sh.points)]
        for a,z in zip(ps,ps[1:]):
            p=[xy(*q[:2],S) for q in sh.points[a:z]]
            if len(p)<3: continue
            area=sum((p2[0]-p1[0])*(p2[1]+p1[1]) for p1,p2 in zip(p,p[1:]))
            d.polygon(p,fill=v if area>0 or True else 1-v) if area<0 else d.polygon(p,fill=(1-v))
img=Image.new('L',(W*S,H*S),0)
# exterior rings clockwise -> in y-down sign check below
def rings(name,v):
    global img
    d=ImageDraw.Draw(img); r=shapefile.Reader(f'ne/{name}/ne_10m_{name}'); ext=[];hol=[]
    for sh in r.shapes():
        if not len(sh.points): continue
        ps=list(sh.parts)+[len(sh.points)]
        for a,z in zip(ps,ps[1:]):
            q=np.array([c[:2] for c in sh.points[a:z]])
            if len(q)<3: continue
            if q[:,0].max()<L0-1 or q[:,0].min()>L0+W/PD+1 or q[:,1].max()<T0-H/PD-1 or q[:,1].min()>T0+1: continue
            A=np.sum((q[1:,0]-q[:-1,0])*(q[1:,1]+q[:-1,1]))
            (ext if A>0 else hol).append([xy(*c,S) for c in q])
    for p in ext: d.polygon(p,fill=v)
    for p in hol: d.polygon(p,fill=255-v)
rings('land',255); rings('minor_islands',255)
land=np.asarray(img.resize((W,H),Image.BOX)).copy()>118
img=Image.new('L',(W*S,H*S),0); rings('lakes',255); rings('lakes_europe',255)
lake=np.asarray(img.resize((W,H),Image.BOX)).copy()>118
land&=~lake; land[:45,:60]=False
# straits
im=Image.fromarray(land.astype('u1')*255); d=ImageDraw.Draw(im)
for pts,w in [([(29.2,41.35),(29.02,41.05),(28.9,40.9)],2),([(26.0,39.95),(26.35,40.1),(26.7,40.4),(27.2,40.6)],2),([(36.5,44.9),(36.6,45.3),(36.8,45.6)],2),([(-6.2,35.93),(-5.0,35.97)],2),([(10.9,54.6),(10.9,55.6),(11.0,56.2)],2),([(12.65,55.4),(12.75,55.8),(12.5,56.3)],2)]:
    d.line([xy(*p) for p in pts],fill=0,width=w)
land=np.asarray(im)>0
lab,n=nd.label(land); sz=nd.sum(land,lab,range(n+1)); land&=sz[lab]>=14
lab,n=nd.label(~land); sz=nd.sum(~land,lab,range(n+1)); print('eaux',sorted(sz)[-6:])
big=np.argmax(sz); ocean=lab==big
small=(~land)&(sz[lab]<6); land|=small
water=~land
# elevation
M=np.zeros((8*256,8*256))
for i,x in enumerate(range(13,21)):
    for j,y in enumerate(range(7,15)):
        t=np.asarray(Image.open(f'el/{x}_{y}.png').convert('RGB')).astype(float); M[j*256:j*256+256,i*256:i*256+256]=t[...,0]*256+t[...,1]+t[...,2]/256-32768
lon=L0+(np.arange(W)+.5)/PD; lat=np.radians(T0-(np.arange(H)+.5)/PD)
X=((lon+180)/360*32-13)*256; Y=((1-np.log(np.tan(lat)+1/np.cos(lat))/math.pi)/2*32-7)*256
gx,gy=np.meshgrid(X,Y); E=nd.map_coordinates(M,[gy,gx],order=1,mode='nearest')
rel=nd.maximum_filter(E,3)-nd.minimum_filter(E,3)
gyy,gxx=np.gradient(E); shade=(gxx+gyy) # lumiere nord-ouest
h=np.clip(np.sqrt(np.maximum(E,0))*.36+rel*.022,0,22); 
h=np.clip(h-np.clip(shade*.03,-7,7),0,30)
# rivers
im=Image.new('L',(W,H),0); d=ImageDraw.Draw(im); cnt=0
for name,mx in (('rivers_lake_centerlines',6),('rivers_europe',7)):
    r=shapefile.Reader(f'ne/{name}/ne_10m_{name}',encoding='utf8',encodingErrors='replace'); f=[x[0].lower() for x in r.fields[1:]]; k=f.index('scalerank')
    for s in r.iterShapeRecords():
        if s.record[k] is None or s.record[k]>mx or not len(s.shape.points): continue
        ps=list(s.shape.parts)+[len(s.shape.points)]
        for a,z in zip(ps,ps[1:]):
            q=s.shape.points[a:z]
            if max(c[0] for c in q)<L0 or min(c[0] for c in q)>L0+W/PD or max(c[1] for c in q)<29: continue
            p=[tuple(int(v) for v in xy(*c[:2])) for c in q]
            for (x0,y0),(x1,y1) in zip(p,p[1:]): d.line([(x0,y0),(x1,y0),(x1,y1)],fill=255) if abs(x1-x0)+abs(y1-y0)<3 else d.line([(x0,y0),(x1,y1)],fill=255)
            cnt+=1
river=(np.asarray(im)>0)&land; print('rivieres',cnt,river.sum(),'terre',land.sum(),land.mean())
T=np.where(land,1+np.round(h),0).astype('u1'); T[water&~ocean]=255; T[river]|=64
print('plaine/colline/montagne',[(land&(h<10)).sum(),(land&(h>=10)&(h<20)).sum(),(land&(h>=20)).sum()])
z=zlib.compress(T.tobytes(),9)[2:-4]; print('octets',len(z))
open('carte-europe.js','w').write('// Carte d\'Europe 1000 x 574. Données publiques : Natural Earth (côtes, fleuves, lacs) et Terrain Tiles (altitude).\n// Un octet par case, compressé (deflate) : 0 mer, 255 lac, sinon 1 + relief (0 a 30), +64 si fleuve.\nexport const MAPGEO={W:1000,H:574,lon0:%s,lat0:%s,ppd:%s,data:"%s"};\n'%(L0,T0,PD,base64.b64encode(z).decode()))
P=np.zeros((H,W,3)); P[:]=(70,125,175); h2=h[...,None]
pl=np.array([188,212,138])*1.;hi=np.array([226,206,160])*1.;mo=np.array([244,244,244])*1.
c=np.where(h2<10,pl+(hi-pl)*(np.clip(h2-5,0,5)/5*.55),np.where(h2<20,hi-(h2-10)*1.2,mo)); P[land]=c[land]; P[river]=(110,160,205)
Image.fromarray(P.astype('u1')).save('map.png')
