# Materiais reais e livres (Poly Haven CC0), bandeiras (flagcdn, dominio publico). Corre na nuvem.
import json,os,sys,time,urllib.request
from concurrent.futures import ThreadPoolExecutor
O=sys.argv[1]+'/x';os.makedirs(O,exist_ok=True);PL=json.load(open(sys.argv[2],encoding='utf-8'))
def get(u):
    for k in range(6):
        try:return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'map-render/1.0'}),timeout=60).read()
        except Exception:
            if k==5:raise
            time.sleep(2+3*k)
def grava(p,u):
    p=f'{O}/{p}'
    if os.path.exists(p):return
    os.makedirs(os.path.dirname(p),exist_ok=True);d=get(u);open(p,'wb').write(d)
J=[]
for n,f in dict(ceu='kloofendal_48d_partly_cloudy_puresky',estudio='studio_small_09').items():J.append((f'{n}.hdr',f'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/{f}_1k.hdr'))
def tx(a):
    d=json.loads(get(f'https://api.polyhaven.com/files/{a}'));return [(f'tex/{a}_{c}.jpg',d[k]['1k']['jpg']['url']) for c,k in dict(cor='Diffuse',rug='Rough',nor='nor_gl').items() if k in d]
with ThreadPoolExecutor(6) as e:
    for L in e.map(tx,['green_metal_rust','metal_plate','concrete_floor_02','fabric_pattern_07']):J+=L
    list(e.map(lambda j:grava(*j),J))
for k in PL['bandeiras']:
    try:grava(f'b_{k}.png',f'https://flagcdn.com/w1280/{k}.png')
    except Exception as e:print('AVISO bandeira',k,type(e).__name__)
print('extra',len(J),len(PL['bandeiras']))
