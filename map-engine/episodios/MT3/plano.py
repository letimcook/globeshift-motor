"""MT3: episodio.json (formato v2 do bot) + tempos da voz -> plano.json (câmara, acontecimentos, legendas, caixas do mapa).
Uso: python plano.py episodio.json legendas.json tempos.json plano.json [fotos.json]"""
import json,math,re,sys,os,urllib.request,unicodedata
from difflib import SequenceMatcher
EPF,LEGF,TF,OUT=sys.argv[1:5];J=lambda f:json.load(open(f,encoding='utf-8'))
EP,LEG,T=J(EPF),J(LEGF),J(TF);AQ=os.path.dirname(os.path.abspath(__file__));AV=[]
FOT=J(sys.argv[5]) if len(sys.argv)>5 and os.path.exists(sys.argv[5]) else {}
norm=lambda w:re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFKD',w.lower()).encode('ascii','ignore').decode())
DUR=T['duracao'];INI=T['inicios']
# ---- tempo de cada palavra do guião
P=[];W=[(i,w['w'],norm(w['w'])) for i,f in enumerate(LEG) for w in f];H=[(norm(w['w']),w['s'],w['e']) for w in T['palavras'] if norm(w['w'])]
tm=[None]*len(W)
for a,b,n in SequenceMatcher(None,[w[2] for w in W],[h[0] for h in H],autojunk=False).get_matching_blocks():
    for k in range(n):tm[a+k]=H[b+k][1]
fimF=lambda i:INI[i+1] if i+1<len(INI) else DUR
for i in range(len(LEG)):
    ix=[k for k,w in enumerate(W) if w[0]==i];a,z=INI[i],fimF(i)-.18
    for k in ix:
        if tm[k] is not None and not(a-.25<=tm[k]<=z+.2):tm[k]=None
    if ix and tm[ix[0]] is None:tm[ix[0]]=a
    ch=[len(W[k][1])+2 for k in ix]
    for j,k in enumerate(ix):
        if tm[k] is None:
            p=max(q for q in range(j) if tm[ix[q]] is not None);n=next((q for q in range(j+1,len(ix)) if tm[ix[q]] is not None),None)
            t1=tm[ix[n]] if n else z;c0=sum(ch[p:j]);c1=sum(ch[p:n if n else len(ix)]);tm[k]=tm[ix[p]]+(t1-tm[ix[p]])*c0/max(1,c1)
    for j in range(1,len(ix)):tm[ix[j]]=max(tm[ix[j]],tm[ix[j-1]]+.04)
PAL={i:[(round(tm[k],2),W[k][1]) for k in range(len(W)) if W[k][0]==i] for i in range(len(LEG))}
def quando(i,pal):
    q=[norm(x) for x in str(pal or '').split()]
    for t,w in PAL[i]:
        if q and (norm(w)==q[0] or norm(w)==q[0]+'s' or norm(w).startswith(q[0]) and len(q[0])>3):return t
    return PAL[i][0][0] if PAL[i] else INI[i]
# legendas: grupos de até 3 palavras, sem partir na pontuação
CAP=[]
for i in PAL:
    g=[]
    for t,w in PAL[i]:
        g.append([t,w])
        if len(g)==3 or re.search(r'[.,:;?!]$',w) or sum(len(x[1])+1 for x in g)>20:CAP.append(g);g=[]
    if g:CAP.append(g)
# ---- países
cache=os.environ.get('MT3_NE') or os.path.join(AQ,'ne50.json')
if not os.path.exists(cache):
    open(cache,'wb').write(urllib.request.urlopen(urllib.request.Request('https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson',headers={'User-Agent':'map-render/1.0'}),timeout=120).read())
NE={}
for f in J(cache)['features']:
    p=f['properties'];g=f['geometry'];an=[q[0] for q in (g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']])]
    ar=lambda a:abs(sum(a[k][0]*a[k-1][1]-a[k-1][0]*a[k][1] for k in range(len(a))))
    m=max(an,key=ar);r=dict(nome=p['ADMIN'],iso=(p.get('ISO_A2_EH') or p.get('ISO_A2') or '').lower(),b=[min(q[0] for q in m),min(q[1] for q in m),max(q[0] for q in m),max(q[1] for q in m)],c=[p.get('LABEL_Y') or 0,p.get('LABEL_X') or 0])
    for k in('ADMIN','NAME','NAME_LONG','NAME_EN','FORMAL_EN','ISO_A3_EH','ABBREV'):
        if p.get(k):NE.setdefault(norm(p[k]),r)
for a,b in {'us':'United States of America','usa':'United States of America','america':'United States of America','uk':'United Kingdom','britain':'United Kingdom','uae':'United Arab Emirates','emirates':'United Arab Emirates','drc':'Democratic Republic of the Congo','turkey':'Turkiye','turkiye':'Turkey','czechia':'Czech Republic','palestinianterritories':'Palestine'}.items():
    if norm(b) in NE:NE.setdefault(a,NE[norm(b)])
pais=lambda n:NE.get(norm(n or ''))
ADJ={'american':'usa','us':'usa','israeli':'israel','iranian':'iran','russian':'russia','ukrainian':'ukraine','chinese':'china','british':'uk','french':'france','german':'germany','turkish':'turkey','saudi':'saudiarabia','iraqi':'iraq','syrian':'syria','lebanese':'lebanon','indian':'india','pakistani':'pakistan','japanese':'japan','taiwanese':'taiwan','venezuelan':'venezuela','cuban':'cuba','mexican':'mexico','canadian':'canada','egyptian':'egypt','korean':'southkorea','yemeni':'yemen'}
def credito(s):
    m=re.match(r'This is a file from the (.+?) website.*?,\s*(CC.*|Public.*)$',s);s=f'{m[1]} website, {m[2]}' if m else s
    return s if len(s)<64 else 'Wikimedia Commons, '+s.rsplit(', ',1)[-1]
# ---- acontecimentos
EV=[];MAPA=('voo','patrulha','impacto','peca','rotulo','pino','medida','parede')
V3={'aviao':'jacto','n3d_aviao':'jacto','missil':'missil','ogiva':'missil','drone':'drone','navio':'fragata','petroleiro':'petroleiro','cargueiro':'petroleiro','drone_naval':'fragata','transporte':'carga','n3d_transporte':'carga'}
def v3(n):
    n=str(n or 'aviao').lower()
    if n in V3:return V3[n]
    for a,b in(('petrol','petroleiro'),('tanker','petroleiro'),('carg','petroleiro'),('granel','petroleiro'),('transp','carga'),('bomb','carga'),('navio','fragata'),('contra','fragata'),('corv','fragata'),('fragata','fragata'),('port','fragata'),('subm','fragata'),('miss','missil'),('ogiva','missil'),('foguet','missil'),('drone','drone'),('shahed','drone'),('avi','jacto'),('caca','jacto')):
        if a in n:return b
    return None
N=len(EP['frases'])
for e in EP['encenacao']:
    i=e['frase']
    if i>=N:continue
    fim=fimF(i);ilu=any('ILLUSTRATIVE' in str(a.get('txt','')) for a in e['accoes'])
    tag=next((a['txt'] for a in e['accoes'] if a['tipo']=='etiqueta' and a['txt'].split()[0] in('CLAIMED','CONFIRMED','UNVERIFIED')),None)
    for a in e['accoes']:
        t=quando(i,a.get('palavra'));k=a['tipo'];fm=fimF(min(N-1,a['ate_frase'])) if isinstance(a.get('ate_frase'),int) and i<=a['ate_frase']<=i+2 and k in('pais','peca','rotulo','pino','patrulha') else fim;b=dict(t=round(t,2),fim=round(fm,2),i=i,papel=a.get('papel') or 'neutro')
        if k=='pais':
            q=pais(a.get('pais'))
            if q:EV.append(dict(b,k='pais',n=q['nome'],iso=q['iso'],txt=(a.get('etiqueta') or '').upper(),pos=a.get('pos'),zoom=bool(a.get('zoom'))))
            else:AV.append(f"país desconhecido: {a.get('pais')}")
        elif k in('voo','patrulha'):
            v=v3(a.get('veiculo') or a.get('miniatura')) or 'jacto';d=max(.7,a.get('dur') or 1.6) if k=='voo' else max(1.5,fim-t)
            EV.append(dict(b,k=k,v=v,de=a['de'],ate=a['ate'],dur=d,zoom=bool(a.get('zoom'))))
            if a.get('abatido'):EV[-1]['abatido']=1;EV.append(dict(b,k='impacto',t=round(t+d,2),pos=a['ate'],fogo=True,t1='',t2='',zoom=True))
        elif k=='impacto':EV.append(dict(b,k='impacto',pos=a['pos'],fogo=a.get('fogo',True) is not False,t1=(a.get('t1') or '').upper(),t2=(a.get('t2') or '').upper(),zoom=True))
        elif k in('rotulo','pino','peca'):
            v=v3(a.get('miniatura') or a.get('img')) if k=='peca' else None;tx=(a.get('txt') or a.get('t1') or a.get('etiqueta') or '').upper()
            EV.append(dict(b,k='obj' if k=='peca' else 'pino',v=v or 'edificio',pos=a['pos'],t1=tx,t2=(a.get('sub') or a.get('t2') or '').upper(),zoom=bool(a.get('zoom')),mar=bool(re.search(r'SEA|GULF|STRAIT|OCEAN|BAY|CHANNEL',tx))))
        elif k=='medida':EV.append(dict(b,k='medida',de=a['de'],ate=a['ate'],t1=a.get('txt') or ''))
        elif k=='parede':
            pts=a.get('pts') or a.get('linha') or ([a['de'],a['ate']] if a.get('de') and a.get('ate') else None)
            if pts:EV.append(dict(b,k='parede',pts=pts,t1=(a.get('txt') or '').upper()))
        elif k=='foto':
            c=re.sub(r'[^a-z0-9]+','_',a['pessoa'].lower()).strip('_');c=c if c in FOT else next((q for q,v in FOT.items() if v.get('nome','').lower()==a['pessoa'].lower()),None)
            if c:EV.append(dict(b,k='foto',f=c,t1=a['pessoa'].upper(),t2=FOT[c].get('cargo') or a.get('cargo') or '',cred=credito(FOT[c].get('cred',''))))
            else:AV.append('sem foto livre de '+a['pessoa']);EV.append(dict(b,k='chip',t1=a['pessoa'].upper(),t2=a.get('cargo') or ''))
        elif k=='cartao':EV.append(dict(b,k='cartao',f=a.get('fonte',''),dt=a.get('data',''),t1=a.get('titulo',''),tag=a.get('etiqueta','')))
        elif k=='chip':
            if a.get('estilo')=='fonte':EV.append(dict(b,k='fonte',t1=re.sub(r'^SOURCE:\s*','',a['txt']),tag=tag or 'SOURCE'))
            else:q=re.split(r'\s+[·|]\s+',re.sub(r'^[A-Za-z]+ \((\d+)\)',r'\1',a['txt']),maxsplit=1);EV.append(dict(b,k='numero' if re.search(r'\d',q[0]) else 'chip',t1=q[0],t2=q[1] if len(q)>1 else ''))
    for x in EV:
        if x['i']==i:x['ilu']=ilu
    if tag and not any(x['i']==i and x['k']=='fonte' for x in EV):
        f=next((x.get('fonte') for x in e['accoes'] if x.get('fonte')),'') or 'See sources in description';EV.append(dict(t=PAL[i][0][0],fim=round(fim,2),i=i,k='fonte',t1=f,tag=tag,papel='neutro',ilu=ilu))
# regra 3: país dito sem bandeira na frase -> acrescenta
for i in range(N):
    for t,w in PAL[i]:
        q=norm(w);q=q[:-1] if re.search(r"['’]s",w) else q;a=ADJ.get(q) or (q if q in NE and len(q)>3 else 'usa' if w.strip('.,')=='US' else None);r=NE.get(a) if a else None
        if r and r['iso'] and not any(x['k']=='pais' and x['n']==r['nome'] and abs(x['i']-i)<1 for x in EV):
            EV.append(dict(t=t,fim=round(fimF(i),2),i=i,k='pais',n=r['nome'],iso=r['iso'],txt='',pos=None,papel='neutro',zoom=False,auto=1,ilu=False))
EV.sort(key=lambda x:x['t'])
# ---- mundo: centro e o que cabe no mapa
pts=[p for x in EV if x['k']!='pais' for p in([x['pos']] if x.get('pos') else [])+([x['de'],x['ate']] if 'de' in x else [])+(x.get('pts') or [])]
pts+=[x['pos'] for x in EV if x['k']=='pais' and x['pos']]
if not pts:pts=[NE[norm(x['n'])]['c'] for x in EV if x['k']=='pais'] or [[20,0]]
lo0=sorted(p[1] for p in pts)[len(pts)//2];env=lambda l:(l-lo0+180)%360-180+lo0
la0=sorted(p[0] for p in pts)[len(pts)//2];la0=max(-60,min(68,la0));S=40075.016*math.cos(math.radians(la0))/100
mx=lambda l:(env(l)+180)/360;my=lambda a:(1-math.asinh(math.tan(math.radians(max(-84,min(84,a)))))/math.pi)/2
X0,Y0=mx(lo0),my(la0);PX=lambda p:((mx(p[1])-X0)*S,(my(p[0])-Y0)*S)
for x in EV:
    if x['k']=='pais':
        r=NE[norm(x['n'])];b=r['b'];a,z=PX((b[3],b[0])),PX((b[1],b[2]));
        if z[0]<a[0]:a,z=(min(a[0],z[0]),a[1]),(max(a[0],z[0]),z[1])
        x['cx']=[round(v,2) for v in(a[0],a[1],z[0],z[1])];x['c']=[round(v,2) for v in PX(x['pos'] or r['c'])];x['mapa']=None
LIM=75
for x in EV:
    if x['k']=='pais':x['mapa']=bool(math.hypot(*x['c'])<LIM and (x['pos'] or any(math.hypot(x['c'][0]-PX(p)[0],x['c'][1]-PX(p)[1])<22 for p in pts)))
MAP=[];
for x in EV:
    if x['k']=='pais' and x['mapa'] and x['n'] not in MAP:
        if len(MAP)<9:MAP.append(x['n'])
        else:x['mapa']=False;AV.append('mais de 9 países no mapa: '+x['n'])
# regra 8/9: veículos
TAM={'jacto':.075,'carga':.085,'missil':.05,'drone':.05,'fragata':.05,'petroleiro':.05}
ve=[x for x in EV if x['k'] in('voo','patrulha')]
for n,x in enumerate(ve):
    viv=[y for y in ve[:n] if y.get('k') and y['t']<=x['t']<y['t']+y['dur']+(1.2 if y['v'] in('jacto','carga') else 0)]
    if len(viv)>=4:x['k']='';AV.append(f"veículo a mais aos {x['t']} s retirado")
EV=[x for x in EV if x['k']]
# ---- câmara: planos com motivo
def d_de(x0,z0,x1,z1,mi):
    dx,dz=x1-x0,z1-z0;return max(mi,dx*1.38/.5246,dz*.80/.50)
def alvo(x):
    k=x['k']
    if k=='pais':
        if not x['mapa']:return None
        a=x['cx'];k=min(1,44/d_de(*a,9));cx,cz=(a[0]+a[2])/2,(a[1]+a[3])/2;return (cx+(a[0]-cx)*k,cz+(a[1]-cz)*k,cx+(a[2]-cx)*k,cz+(a[3]-cz)*k,9)
    if k in('voo','patrulha','medida'):
        q=[PX(x['de']),PX(x['ate'])];return (min(p[0] for p in q),min(p[1] for p in q),max(p[0] for p in q),max(p[1] for p in q),5.2)
    if k=='parede':q=[PX(p) for p in x['pts']];return (min(p[0] for p in q),min(p[1] for p in q),max(p[0] for p in q),max(p[1] for p in q),6)
    if k in('impacto','pino','obj'):p=PX(x['pos']);return (p[0],p[1],p[0],p[1],14 if x.get('mar') else 5.0 if k=='impacto' else 6.0)
PL=[];
for x in EV:
    a=alvo(x)
    if not a:continue
    d=d_de(*a);c=((a[0]+a[2])/2,(a[1]+a[3])/2);u=PL[-1] if PL else None
    im=x['k']=='impacto';fq=(.11,.15) if im else (.20,.27);dentro=u and abs(c[0]-u['x'])<fq[0]*u['d'] and abs(c[1]-u['z'])<fq[1]*u['d'] and d<=u['d']*1.02
    fecha=x.get('zoom') and u and u['d']>d*1.7 or u and u['d']>d*3.2
    if u and dentro and not fecha:continue
    if u and x['t']-u['t']<2.3:
        b=u['a'];m=(min(a[0],b[0]),min(a[1],b[1]),max(a[2],b[2]),max(a[3],b[3]),max(a[4],b[4]));dm=d_de(*m);fo=c if im else u.get('fo')
        if not im and (dentro or dm>max(1.6*max(u['d'],d),34) or dm>52):continue
        cx,cz=(m[0]+m[2])/2,(m[1]+m[3])/2
        if fo:
            cx,cz=cx*.25+fo[0]*.75,cz*.25+fo[1]*.75;dm=min(max(d_de(*m),2*abs(cx-m[0])*1.1/.5246,2*abs(cx-m[2])*1.1/.5246),max(9,1.6*min(d,u['d'])))
        u.update(a=m,d=dm,x=cx,z=cz,fo=fo);continue
    if x['k']=='pais' and x.get('auto') and u:continue
    PL.append(dict(t=x['t'],i=x['i'],a=a,d=d,x=c[0],z=c[1],fo=c if im else None))
if not PL:PL=[dict(t=0,i=0,a=(0,0,0,0,20),d=20,x=0,z=0)]
PL[0]['t']=0;FE=INI[N] if len(INI)>N else DUR-3.2
if FE-PL[-1]['t']<2:FE2=FE
else:FE2=FE-.2
u=PL[-1];PL.append(dict(t=FE2,i=N,a=u['a'],d=min(70,max(u['d']*2.1,18)),x=u['x']*.7,z=u['z']*.7,fim=1))
inc=lambda d:50+min(18,max(0,(d-9)*.36))
KE=[];ts=0
for n,p in enumerate(PL):
    px=PL[n+1]['t'] if n+1<len(PL) else DUR
    if n==0:ch=0
    else:
        q=PL[n-1];via=1.0+.35*abs(math.log(p['d']/q['d']))+.10*math.hypot(p['x']-q['x'],p['z']-q['z'])/max(4,min(p['d'],q['d']));via=min(2.0,via)
        ch=max(KE[-1][0]+.25,p['t']-.15);part=max(ts+.6,ch-via);KE[-1][0]=min(KE[-1][0],part) if part>KE[-2][0]+.3 else KE[-1][0]
        ch=max(ch,KE[-1][0]+.8)
    g=(-9,7,-5,10,-7,5)[n%6]
    KE.append([ch,p['x'],p['z'],p['d'],inc(p['d']),g,0]);ts=ch
    fi=max(ch+.5,px);KE.append([fi,p['x'],p['z'],p['d']*(.86 if fi-ch>2 else .93),inc(p['d'])-2,g+(6 if g<0 else -6),0])
KE[-1][0]=DUR+.1;KE=[[round(v,3) for v in k] for k in KE]
def dist(t):
    for a,b in zip(KE,KE[1:]):
        if a[0]<=t<=b[0]:q=(t-a[0])/max(.01,b[0]-a[0]);return a[3]*(b[3]/a[3])**q
    return KE[-1][3]
for x in EV:
    ja=1.9 if x['k'] in('obj','pino','parede') else .9 if x['k']=='impacto' else min(x.get('dur',1.2),2.2);qs=[dist(min(x['t']+.1+ja*j/8,x['fim'])) for j in range(9)];x['d']=round(min(qs) if x['k'] in('obj','pino','impacto','parede') else math.exp(sum(map(math.log,qs))/9),2)
    if x.get('v') in TAM:x['esc']=round(TAM[x['v']]*x['d'],3)
# ---- lugares do ecrã: só uma coisa em cada faixa do topo
topo=sorted([x for x in EV if x['k'] in('numero','chip','cartao')],key=lambda x:x['t'])
for a,b in zip(topo,topo[1:]):
    if a['fim']>b['t']-.15:a['fim']=round(max(a['t']+.5,b['t']-.15),2)
fo=sorted([x for x in EV if x['k']=='fonte'],key=lambda x:x['t'])
for a,b in zip(fo,fo[1:]):a['fim']=min(a['fim'],b['t']-.1)
ft=sorted([x for x in EV if x['k']=='foto'],key=lambda x:x['t'])
for x in ft:x['fim']=round(x['t']+1.35,2)
# bandeiras fora do mapa: cartões de tecido, no máximo 2 de cada vez
visto={};BF=[]
for x in EV:
    if x['k']!='pais':continue
    u=visto.get(x['n']);x['bandeira']=not(u is not None and x['t']-u<12);
    if x['bandeira']:visto[x['n']]=x['t']
# pano no solo: um país de cada vez
pa=[x for x in EV if x['k']=='pais' and x['mapa'] and x['bandeira']]
for n,x in enumerate(pa):x['solo']=round(min(x['t']+3.0,pa[n+1]['t']-.25 if n+1<len(pa) else 1e9,FE),2)
for x in pa:
    if x['solo']-x['t']<.7:x['solo']=0;x['cartao']=1
# ---- caixas do mapa
def geo(X,Z):return (math.degrees(math.atan(math.sinh(math.pi*(1-2*(Z/S+Y0))))),(X/S+X0)*360-180)
ax=[[k[1]-max(7,k[3]*1.0),k[2]-max(9,k[3]*1.75),k[1]+max(7,k[3]*1.0),k[2]+max(6,k[3]*.75)] for k in KE]
L=[min(a[0] for a in ax),min(a[1] for a in ax),max(a[2] for a in ax),max(a[3] for a in ax)];L[1]=max(L[1],(my(80)-Y0)*S);L[3]=min(L[3],(my(-66)-Y0)*S);L[0]=max(L[0],-.49*S);L[2]=min(L[2],.49*S)
def caixa(a,mpx,zm):
    A,B=geo(a[0],a[1]),geo(a[2],a[3]);sp=max((a[2]-a[0]),(a[3]-a[1])*.9)/S;z=int(min(zm,math.floor(math.log2(mpx/256/sp))));return dict(b=[round(v,4) for v in(A[1],B[0],B[1],A[0])],z=z,zt=min(z,max(3,z-1),10))
FI=[]
for p in sorted(PL[:-1],key=lambda p:p['d']):
    if p['d']>17:continue
    d=p['d'];q=[p['x']-max(2.6,.62*d),p['z']-max(3.2,1.0*d),p['x']+max(2.6,.62*d),p['z']+max(2.2,.55*d)]
    for f in FI:
        u=[min(f[0],q[0]),min(f[1],q[1]),max(f[2],q[2]),max(f[3],q[3])]
        if (u[2]-u[0])*(u[3]-u[1])<1.5*((f[2]-f[0])*(f[3]-f[1])+(q[2]-q[0])*(q[3]-q[1])) and max(u[2]-u[0],u[3]-u[1])<9:f[:]=u;break
    else:
        if len(FI)<8:FI.append(q)
cam=dict(S=S,lat=la0,lon=lo0,X0=X0,Y0=Y0,EX=8.0)
rev=EP.get('revelacao');rp=INI[rev]/DUR if isinstance(rev,int) and rev<len(INI) else None
if rp and not .5<=rp<=.78:AV.append(f'revelação aos {rp:.0%} (o alvo é 55 a 75 %)')
fp={norm(w):t for t,w in PAL.get(N,[])}
cp=(EP.get('capa') or ' '.join(re.sub(r'[^\w\s-]','',EP.get('titulo') or 'Breaking').split()[:3])).upper()
imp=next((x for x in EV if x['k']=='impacto'),None);voos=[x for x in EV if x['k']=='voo' and x['v'] in('jacto','carga','petroleiro','fragata')]
tc=(imp['t']+.45) if imp else voos[0]['t']+voos[0]['dur']*.5 if voos else 1.5
sat='Satellite: Sentinel-2 cloudless 2016 by EOX, CC BY 4.0 · Borders: Natural Earth'
json.dump(dict(id=EP.get('id'),dur=DUR,fecho=dict(t=FE,like=fp.get('like',FE+.1),sub=fp.get('subscribe',FE+.6)),cam=cam,largo=caixa(L,5600,8),finos=[caixa(f,3900,11) for f in FI],paises=MAP,ev=EV,cam_k=KE,cap=CAP,capa=dict(txt=cp,pil=(EP.get('capa_pilula') or 'THE MAP TODAY').upper(),t=round(tc,2)),sat=sat,avisos=AV,revela=rp,inicios=INI,frases=N,
 bandeiras=sorted({x['iso'] for x in EV if x['k']=='pais' and x['iso']}),fotos=sorted({x['f'] for x in EV if x['k']=='foto'})),open(OUT,'w',encoding='utf-8'),ensure_ascii=False)
print('plano',round(DUR,1),'s; planos de câmara',len(PL),'; acontecimentos',len(EV),'; caixas',caixa(L,5600,8),len(FI));[print('AVISO',a) for a in AV]
