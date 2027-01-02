# Dados do mapa (corre na nuvem): relevo, satelite, mascaras de paises, contorno para o mapa antigo.
import io,json,math,os,sys,time,urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage
Image.MAX_IMAGE_PIXELS=None
O=sys.argv[1];os.makedirs(O,exist_ok=True)
PL=json.load(open(sys.argv[2],encoding='utf-8'));CAM=PL['cam'];L0=CAM['lon']
env=lambda l:(l-L0+180)%360-180+L0
S=CAM['S']      # 1 unidade = 100 km na latitude do centro
EX=8.0                                            # relevo exagerado
def merc(lon,lat):return (lon+180)/360,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2
def get(u):
    for k in range(6):
        try:return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'map-render/1.0'}),timeout=60).read()
        except Exception:
            if k==5:raise
            time.sleep(1+2*k)
def mosaico(t,z,b):
    n=2**z;x0,y0=merc(b[0],b[3]);x1,y1=merc(b[2],b[1]);X0,Y0,X1,Y1=[math.floor(v*n) for v in(x0,y0,x1,y1)];Y1=min(Y1,n-1)
    im=Image.new('RGB',((X1-X0+1)*256,(Y1-Y0+1)*256))
    def um(j):return j,get(t.format(z=z,x=j[0]%n,y=j[1]))
    with ThreadPoolExecutor(16) as e:
        for (x,y),d in e.map(um,[(x,y) for y in range(Y0,Y1+1) for x in range(X0,X1+1)]):
            im.paste(Image.open(io.BytesIO(d)).convert('RGB'),((x-X0)*256,(y-Y0)*256))
    N=n*256;return im.crop((round(x0*N-X0*256),round(y0*N-Y0*256),round(x1*N-X0*256),round(y1*N-Y0*256)))
P=json.loads(get('https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson'))['features']
P10=json.loads(get('https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson'))['features']
def aneis(f):
    g=f['geometry'];return [p[0] for p in (g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']])]
def nome(f):return f['properties'].get('ADMIN')
ALT={'Turkey':'Türkiye','Türkiye':'Turkey'}
FR=json.loads(get('https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_boundary_lines_land.geojson'))['features']
def faz(tag,b,z,zt,GW):
    img=mosaico('https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg',z,b)
    ter=mosaico('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',zt,b)
    W,H=img.size;print(tag,W,H)
    t=np.asarray(ter,np.float32);h=t[...,0]*256+t[...,1]+t[...,2]/256-32768
    h=ndimage.zoom(h,(H/h.shape[0],W/h.shape[1]),order=1)[:H,:W]
    x0,y0=merc(b[0],b[3]);x1,y1=merc(b[2],b[1])
    # terra pelo contorno oficial (o satelite engana-se em lagoas e nuvens)
    mk={}
    def desenha(fs):
        m=Image.new('L',(W,H));q0=ImageDraw.Draw(m)
        for f in fs:
            for a in aneis(f):
                for volta in(-1,0,1):
                    q=[(((p[0]+360*volta+180)/360-x0)/(x1-x0)*W,(merc(0,max(-84.9,min(84.9,p[1])))[1]-y0)/(y1-y0)*H) for p in a]
                    if max(p[0] for p in q)<0 or min(p[0] for p in q)>W or max(p[1] for p in q)<0 or min(p[1] for p in q)>H:continue
                    q0.polygon(q,fill=255)
        return np.asarray(m)>127
    mk['terra']=desenha(P10)
    for c in PL['paises']:mk[c]=desenha([f for f in P10 if nome(f) in(c,ALT.get(c))])
    agua=~mk['terra']
    # fundo do mar sempre do zoom 4: nos zooms altos há mares (Cáspio) com degraus
    t4=np.asarray(mosaico('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',4,b),np.float32);f4=t4[...,0]*256+t4[...,1]+t4[...,2]/256-32768;
    # o Cáspio vem em degraus mesmo no zoom 4: aí alisa-se muito mais
    _h,_w=f4.shape;_x0,_y0=merc(b[0],b[3]);_x1,_y1=merc(b[2],b[1]);_q=lambda lo,la:(int((merc(lo,la)[0]-_x0)/(_x1-_x0)*_w),int((merc(lo,la)[1]-_y0)/(_y1-_y0)*_h));_a,_t=_q(44,48.5);_c,_d=_q(57,35.5);_a,_t,_c,_d=max(_a,0),max(_t,0),min(_c,_w),min(_d,_h)
    if _c-_a>8 and _d-_t>8:
        _r=f4[_t:_d,_a:_c];f4[_t:_d,_a:_c]=np.where(_r<-20,np.minimum(ndimage.gaussian_filter(np.minimum(_r,-20),7),-21),_r)
    f4=np.asarray(Image.fromarray(ndimage.gaussian_filter(f4,1.2)).resize((W,H),Image.BICUBIC))
    hl=np.where(agua,np.minimum(f4,-1),np.maximum(h,2))
    km=S*100*(x1-x0)/W
    dt=ndimage.distance_transform_edt(agua)*km
    a=np.asarray(img,np.float32)/255;lin=a**2.2
    l=(lin@np.array([.2126,.7152,.0722],np.float32))[...,None]
    L=np.clip((l+(lin-l)*1.05)*np.array([1.16,1.06,.90],np.float32)*1.35,0,1)**1.06
    # desertos sem queimar: ombro suave nas altas luzes, cor mais neutra
    lL=(L@np.array([.2126,.7152,.0722],np.float32))[...,None];alvo=lL/(1+2.3*lL);L=(lL+(L-lL)*.86)*(alvo/np.maximum(lL,1e-4))*np.array([1.05,.985,.90],np.float32)*1.16
    # mar pela profundidade real
    dep=np.clip(-ndimage.gaussian_filter(hl,2),0,5000)
    raso=np.maximum(np.exp(-dep/28),np.exp(-dt/7)*.5)[...,None];dd=np.clip(dep/3800,0,1)[...,None]**.7
    mar=np.array([.016,.078,.125],np.float32)*(1-dd)+np.array([.005,.021,.046],np.float32)*dd
    mar=mar*(1-raso*.8)+np.array([.035,.21,.235],np.float32)*raso*.8
    # luz baixa de noroeste + sombras, ja cozidas na textura
    y=ndimage.gaussian_filter(np.where(agua,0,hl),.8)/1000*EX
    fundo=ndimage.gaussian_filter(np.where(agua,hl,0),2.5)/1000*2.2
    def luz(q):
        gy,gx=np.gradient(q,km);n=np.stack([-gx,np.ones_like(gx),-gy],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
        s=np.array([-.62,.52,-.58],np.float32);s/=np.linalg.norm(s);return np.clip(n@s,0,1)/s[1]
    som=np.ones_like(y);dx,dz=-.73,-.68;q=1.0
    yy=y[::2,::2];oc=np.zeros_like(yy);R,C=np.mgrid[0:yy.shape[0],0:yy.shape[1]].astype(np.float32)
    while q<60:
        hs=ndimage.map_coordinates(yy,[R+dz*q/km/2,C+dx*q/km/2],order=1,mode='nearest');oc=np.maximum(oc,(hs-yy-q*.55)/(.15+q*.06));q*=1.28
    som=ndimage.zoom(np.clip(1-oc,0,1),(H/yy.shape[0],W/yy.shape[1]),order=1)[:H,:W]
    L=L*np.clip(luz(y)*(.35+.65*som)*.92+.13,0,2.1)[...,None]
    mar=mar*np.clip(.55+.45*luz(fundo),.45,1.5)[...,None]
    wm=ndimage.gaussian_filter(agua.astype(np.float32),.8)[...,None]
    Image.fromarray((np.clip(L*(1-wm)+mar*wm,0,1)**(1/2.2)*255+.5).astype(np.uint8)).save(f'{O}/{tag}.jpg',quality=92)
    g=lambda m:ndimage.gaussian_filter(m.astype(np.float32),.9)
    C=PL['paises']+['']*9
    for j in range(3):
        M=np.stack([g(mk[c]) if c else np.zeros((H,W),np.float32) for c in C[3*j:3*j+3]],-1)
        Image.fromarray((M*255).astype(np.uint8)).resize((W//2,H//2),Image.LANCZOS).save(f'{O}/{tag}_m{j}.png')
    # fronteiras finas de todos os países
    bl=Image.new('L',(W,H));bd=ImageDraw.Draw(bl)
    for f in FR:
        ge=f['geometry']
        for a in ([] if not ge else ge['coordinates'] if ge['type']=='MultiLineString' else [ge['coordinates']]):
            for volta in(-1,0,1):
                q=[(((p[0]+360*volta+180)/360-x0)/(x1-x0)*W,(merc(0,p[1])[1]-y0)/(y1-y0)*H) for p in a]
                if max(p[0] for p in q)<0 or min(p[0] for p in q)>W or max(p[1] for p in q)<0 or min(p[1] for p in q)>H:continue
                bd.line(q,fill=255,width=2,joint='curve')
    bl.save(f'{O}/{tag}_f.png')
    GH=round(GW*H/W);np.asarray(Image.fromarray(np.where(agua,0,hl).astype(np.float32)).resize((GW,GH),Image.BOX),'<f4').tofile(f'{O}/{tag}.bin')
    return dict(GW=GW,GH=GH,x0=x0,y0=y0,x1=x1,y1=y1)
def tenta(tag,c,GW):
    for k in range(4):
        try:return faz(tag,c['b'],c['z']-k,max(2,c['zt']-k),GW)
        except Exception as e:print('AVISO caixa',tag,'zoom',c['z']-k,type(e).__name__,str(e)[:120],flush=True)
    raise SystemExit('mapa sem dados: '+tag)
meta=dict(S=S,EX=EX,X0=CAM['X0'],Y0=CAM['Y0'],largo=tenta('largo',PL['largo'],820),finos=[])
for i,c in enumerate(PL['finos']):
    try:meta['finos'].append(dict(tenta(f'fino{i}',c,620),tag=f'fino{i}'))
    except SystemExit as e:print('AVISO',e)
json.dump(meta,open(f'{O}/meta.json','w'));print('dados prontos')
