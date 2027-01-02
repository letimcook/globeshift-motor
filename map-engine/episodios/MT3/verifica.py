"""Regras como medida. python verifica.py antes plano.json | depois plano.json video.mp4 registo.txt   (sai 4 se BLOQUEIA)"""
import json,re,subprocess,sys
P=json.load(open(sys.argv[2],encoding='utf-8'));B=[];A=list(P['avisos']) if sys.argv[1]=='antes' else []
if sys.argv[1]=='antes':
    if P['dur']<59.5:B.append(f"regra 1: {P['dur']:.1f} s, menos de 60")
    if P['dur']>100:A.append(f"vídeo longo: {P['dur']:.0f} s")
    w=' '.join(q[1] for c in P['cap'] for q in c);c=w.lower().replace('’',"'")
    if not c.endswith("like and subscribe so you don't miss the next episode."):B.append('regra 17: fecho errado')
    if re.search(r'\b(next time|tomorrow we|coming next|part two)\b',c):B.append('regra 17: anuncia o próximo')
    ts=[q[0] for g in P['cap'] for q in g]
    if any(b<a for a,b in zip(ts,ts[1:])):B.append('regra 11: legendas fora de ordem')
    if len(ts)<60:B.append('regra 11: legendas em falta')
    K=P['cam_k']
    for a,b in zip(K,K[1:]):
        if b[0]-a[0]>1 and abs(b[3]/a[3]-1)<.02 and abs(b[5]-a[5])<1 and abs(b[1]-a[1])+abs(b[2]-a[2])<.02*a[3]:B.append(f'regra 5: câmara parada aos {a[0]:.0f} s')
        if b[0]-a[0]>7.5:A.append(f'plano longo aos {a[0]:.0f} s ({b[0]-a[0]:.1f} s)')
    for f in [x for x in P['ev'] if x['k']=='foto']:
        if f['fim']-f['t']>1.6:B.append('regra 4: retrato demorado')
    v=[x for x in P['ev'] if x['k'] in('voo','patrulha')]
    for x in v:
        if sum(y['t']<=x['t']<y['t']+y['dur'] for y in v)>4:B.append(f"regra 9: veículos a mais aos {x['t']} s")
    n=sum(x['k'] in('voo','impacto','patrulha','medida','parede','obj') for x in P['ev'])
    if n<4:A.append(f'pouca acção no mapa ({n})')
    if not P['bandeiras']:A.append('regra 3: nenhum país com bandeira')
else:
    mp4,reg=sys.argv[3:5];R=open(reg,encoding='utf-8',errors='replace').read()
    for l in sorted(set(re.findall(r'AVISO .*|COLISAO .*',R))):A.append(l[:160])
    er=sorted(set(re.findall(r'ERRO .*|gl \d+',R)))
    if er:B.append('desenho com erro: '+er[0][:200])
    L=re.search(r'LUGARES (.*)',R)
    if L and json.loads(L[1])['mas']:A.append('etiquetas apertadas: '+', '.join(json.loads(L[1])['mas'])[:120])
    s=subprocess.run(['ffmpeg','-hide_banner','-i',mp4,'-vf','scale=270:-2,freezedetect=n=0.0008:d=0.9,blackdetect=d=0.1:pix_th=0.06','-an','-f','null','-'],capture_output=True,text=True,errors='replace').stderr
    for t in re.findall(r'freeze_start: ([\d.]+)',s):B.append(f'regra 5: imagem parada aos {float(t):.1f} s')
    for t in re.findall(r'black_start:([\d.]+)',s):B.append(f'ecrã preto aos {float(t):.1f} s')
    d=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',mp4],capture_output=True,text=True).stdout)
    if abs(d-P['dur'])>.4:B.append(f"duração {d:.1f} em vez de {P['dur']:.1f}")
for a in A:print('AVISO',a if not a.startswith('AVISO ') else a[6:])
for b in B:print('BLOQUEIA',b)
print('regras:',len(B),'bloqueios,',len(A),'avisos');sys.exit(4 if B else 0)
