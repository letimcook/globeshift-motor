"""Som do MT3 (modelo Cuba): gravações CC0 tocadas mais graves + sub, um som por acontecimento do plano. Sem música, sem agudos.
Uso: python som3.py plano.json narracao.wav som.wav"""
import json,os,subprocess,sys,numpy as np,soundfile as sf
P=json.load(open(sys.argv[1],encoding='utf-8'));AQ=os.path.dirname(os.path.abspath(__file__));SR=48000;rng=np.random.default_rng(7)
DUR=P['dur'];n=int(DUR*SR);v,sr=sf.read(sys.argv[2]);v=v if v.ndim==1 else v.mean(1);voz=np.interp(np.arange(n)/SR,np.arange(len(v))/sr,v,right=0)
seco=np.zeros((n,2));sala=np.zeros((n,2))
def filt(x,lo=0,hi=20000,o=4):
    X=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);H=1/(1+(f/hi)**o)
    if lo:H=H/(1+(lo/np.maximum(f,.5))**o)
    return np.fft.irfft(X*H,len(x))
norm=lambda y:y/(np.abs(y).max()+1e-9);R=lambda d:rng.standard_normal(int(d*SR));T=lambda d:np.arange(int(d*SR))/SR
CA={}
def g(f,tom=1,lo=25,hi=9000):
    if f not in CA:
        x,s=sf.read(f'{AQ}/kit/{f}');CA[f]=(x if x.ndim==1 else x.mean(1),s)
    x,s=CA[f];N=int(len(x)*SR/s/tom);y=np.interp(np.arange(N)*s*tom/SR,np.arange(len(x)),x);y=filt(np.pad(y,(0,2400)),lo,hi);y[-2400:]*=np.linspace(1,0,2400);return norm(y)
def sub(f=46,d=1.5,a=.014):t=T(d);return norm(np.sin(2*np.pi*(f*t*.78+f*.22*(1-np.exp(-t*7))/7))*np.exp(-t*3.4)*np.clip(t/a,0,1))
def ar(d,lo=80,hi=700,p=.6):t=T(d)/d;return norm(filt(R(d),lo,hi,2)*np.where(t<p,(t/p)**2.2,(np.clip(1-t,0,1)/(1-p))**1.5))
def poe(t,y,db,pan=0,eco=.35):
    p=int(max(0,t)*SR);y=y[:max(0,n-p)]*10**(db/20)
    for c,k in((0,np.cos((pan+1)*np.pi/4)*1.414),(1,np.sin((pan+1)*np.pi/4)*1.414)):seco[p:p+len(y),c]+=y*k;sala[p:p+len(y),c]+=y*k*eco
def peso(t,f,tom,db,pan=0,s=46,sd=-3,hi=2000,eco=.5):poe(t-.004,g(f,tom,30,hi),db,pan,eco);poe(t,sub(s),db+sd,pan*.3,.1)
def motor(d,lo=32,hi=420):t=T(d);e=np.clip(t/.3,0,1)*np.clip((d-t)/.5,0,1);return norm(filt(R(d),lo,hi,2)*(.8+.2*np.sin(2*np.pi*.9*t))+.35*filt(R(d),lo,90,3))*e
def zumbe(d,a=86,b=78):t=T(d);p=2*np.pi*np.cumsum(np.linspace(a,b,len(t)))/SR;return norm(filt(sum(np.sin(p*h+h)/h for h in(1,2,3,4))*(1+.25*np.sin(2*np.pi*11*t))+.3*R(d),55,520,2))*np.clip(t/.25,0,1)*np.clip((d-t)/.3,0,1)
pan=lambda i:(-.3,.25,-.1,.35)[i%4];ult={}
def livre(k,t,m):
    if t-ult.get(k,-9)<m:return False
    ult[k]=t;return True
for a,b in zip(P['cam_k'][1::2],P['cam_k'][2::2]):   # viagens da câmara: ar grave
    if b[0]-a[0]>.5 and abs(np.log(b[3]/a[3]))>.35:poe(a[0],ar(min(1.8,b[0]-a[0]+.2),45,300,.75),-21,0)
cauda=0
for i,x in enumerate(sorted(P['ev'],key=lambda x:x['t'])):
    t,k=x['t'],x['k']
    if k in('voo','patrulha'):
        d=min(x['dur']+1,4)
        if x['v'] in('jacto','carga') and livre('mot',t,1.2):poe(t-.1,motor(d+.3),-15,pan(i))
        elif x['v']=='drone' and livre('dr',t,1):poe(t,zumbe(d),-22,pan(i),.2)
        elif x['v']=='missil' and livre('mi',t,.5):poe(t,ar(max(.5,x['dur']),90,800,.9),-15,pan(i))
        elif x['v'] in('petroleiro','fragata') and livre('mar',t,3):poe(t,norm(filt(R(d),45,260,2))*np.clip(T(d)/.5,0,1)*np.clip((d-T(d))/.6,0,1),-24,pan(i))
    elif k=='impacto' and livre('imp',t,.15):
        tt=T(1.7);peso(t,'slam_02.ogg',.42,-8,pan(i)*.5,36,2,900,.9);poe(t,norm(filt(R(1.7),28,560,2)*np.exp(-tt*3.2)*np.clip(tt/.004,0,1)),-8,pan(i)*.5,.7);poe(t+.05,norm(filt(R(1.7),60,700,2)*np.exp(-tt*1.5)),-19,0,.6)
    elif k=='pais' and x.get('bandeira') and livre('pano',t,.9):
        for j in range(3):poe(t+j*.36,g(('cloth1.ogg','cloth3.ogg','cloth2.ogg')[j],.55+.1*rng.random(),40,1400),-20-2*j,pan(i),.25)
    elif k in('pino','obj') and not x.get('mar') and livre('pin',t,.3):peso(t+.12,'bookPlace1.ogg',.5,-17,pan(i),50,-3,1600)
    elif k=='numero' and livre('num',t,.5):peso(t,'door_close_03.ogg',.40,-14,0,38,1,800,.8)
    elif k=='chip' and livre('num',t,.5):peso(t,'bookPlace2.ogg',.5,-18,0,46,-2,1500)
    elif k=='cartao' and livre('cart',t,.5):poe(t-.05,g('book_flip.5.ogg',.5,60,2000),-19,.2,.3)
    elif k=='medida':poe(t,ar(.9,60,380,.8),-20)
F=P['fecho']
for a in(F['like'],F['sub']):poe(a,g('bookPlace2.ogg',.8,60,1900),-19,0,.2);poe(a,sub(70,.35,.005),-20)
d=2.4;tt=T(d);conv=lambda x,ir:np.fft.irfft(np.fft.rfft(x,N)*np.fft.rfft(ir,N),N)[:len(x)];N=1<<int(np.ceil(np.log2(n+len(tt))))
eco=np.stack([conv(sala[:,c],filt(rng.standard_normal(len(tt))*np.exp(-tt*3.1)*np.clip(tt/.018,0,1),90,2600,2)) for c in(0,1)],1);eco*=.30*np.abs(sala).max()/(np.abs(eco).max()+1e-9)
t=np.arange(n)/SR;e=np.clip(t/.4,0,1)*np.clip((DUR-t)/.5,0,1);amb=np.zeros((n,2))
for c in(0,1):
    h=sum(np.sin(2*np.pi*f*t+c*.7+k)*(1+.4*np.sin(2*np.pi*t/(6+k)+c)) for k,f in enumerate((36.7,55.05,55.4,73.4)));amb[:,c]=e*(norm(filt(rng.standard_normal(n),70,600,2))*(.65+.35*np.sin(2*np.pi*t/5.3+c))*10**(-38/20)+norm(h)*10**(-32/20))
fx=(seco+eco)*10**(-6/20);nv=np.sqrt(filt(voz**2,0,5).clip(0));nv/=np.percentile(nv,95);duck=10**(-4*np.clip(nv,0,1)/20)
V=voz/np.abs(voz).max()*.78
# a voz manda sempre: os efeitos ficam, no conjunto, pelo menos 12 dB abaixo dela, seja qual for o volume da gravação
rel=20*np.log10(np.sqrt(((fx*duck[:,None])**2).mean())/np.sqrt((V**2).mean()));fx*=10**(min(0,-12-rel)/20)
y=V[:,None]+fx*duck[:,None]+amb;y=np.tanh(y*1.02)/np.tanh(1.02)*.9;cru=sys.argv[3]+'.cru.wav';sf.write(cru,y,SR,subtype='PCM_24')
subprocess.run(['ffmpeg','-v','error','-y','-i',cru,'-af','acompressor=threshold=-20dB:ratio=2:attack=15:release=200,loudnorm=I=-14.5:TP=-1.5:LRA=11','-ar','48000',sys.argv[3]],check=True);os.remove(cru)
q=np.abs(np.fft.rfft(fx.mean(1)))**2;f=np.fft.rfftfreq(n,1/SR);db=20*np.log10(np.sqrt(((fx*duck[:,None])**2).mean())/np.sqrt((V**2).mean()));ag=100*q[f>2000].sum()/q.sum()
print(f'efeitos face à voz {db:.1f} dB; acima de 2 kHz {ag:.2f}%')
if db>-7:print('AVISO efeitos altos demais face à voz')
if ag>3:print('AVISO efeitos com agudos')
