"""MT3: The Map Today no modelo Cuba, na nuvem. Nada do conteúdo sai em claro (repositório público).
  python mt3.py prepara   GS_PACOTE -> voz, plano, regras, som -> pacote.enc + plano
  python mt3.py monta     partes/*.enc + pacote.enc -> saida.bin (o mesmo formato do motor NOTICIA)"""
import base64,glob,gzip,json,os,re,shutil,subprocess,sys,tarfile,time
from pathlib import Path
AQ=Path(__file__).resolve().parent;NT=AQ.parent/'NOTICIA';RAIZ=AQ.parents[2];TR=RAIZ/'_mt3';TR.mkdir(exist_ok=True);LOG=TR/'motor.log'
PK=["kokoro-onnx","faster-whisper","soundfile","numpy","scipy","soxr"];ENV={**os.environ,'PYTHONUTF8':'1','UV_CACHE_DIR':os.environ.get('GS_UV_CACHE','')}
def ssl(a,d):
    r=subprocess.run(['openssl','enc',*a,'-aes-256-cbc','-pbkdf2','-iter','200000','-pass','env:GS_CHAVE_NUVEM'],input=d,capture_output=True)
    if r.returncode:sys.exit('openssl falhou')
    return r.stdout
def corre(nome,c,cwd=AQ,uv=False,ok=(0,),vezes=3,**e):
    if uv:c=['uv','run','--no-project']+sum([['--with',p] for p in PK],[])+c
    for k in range(vezes):
        r=subprocess.run(c,cwd=cwd,env={**ENV,**e},capture_output=True,text=True,encoding='utf-8',errors='replace');s=(r.stdout+r.stderr).strip()
        with open(LOG,'a',encoding='utf-8') as f:f.write(f'\n== {nome} {r.returncode}\n{s[-6000:]}\n')
        if r.returncode in ok:break
        if k<vezes-1:time.sleep(6)
    print(nome,r.returncode,flush=True)
    if r.returncode not in ok:raise RuntimeError(f'{nome} saiu com {r.returncode}')
    return s,r.returncode
def guarda_log():(RAIZ/'registo_mt3.enc').write_bytes(ssl(['-e','-salt'],LOG.read_bytes() if LOG.exists() else b'-'))
def prepara():
    b=os.environ.get('GS_PACOTE') or (RAIZ/'prova.pac').read_text();ep=json.loads(gzip.decompress(ssl(['-d'],base64.b64decode(b))));E=TR/'episodio.json';E.write_text(json.dumps(ep,ensure_ascii=False),encoding='utf-8')
    corre('preparar',[sys.executable,'noticia.py',str(E)],NT);vel=1.14;t=None
    for k in range(3):
        corre('voz',['python','narrar.py'],NT,uv=True,GS_APARA='1',VEL=f'{vel:.3f}');t=json.load(open(NT/'tempos.json',encoding='utf-8'));d=t['duracao']
        if d>=60.5 or vel<=1.0:break
        vel=max(1.0,vel*d/61.8)
    _,cod=corre('verificar voz',['python','verificar_voz.py',str(NT/'narracao.wav')],NT,uv=True,ok=(0,3));v=next(json.loads(l) for l in reversed(_.splitlines()) if l.lstrip().startswith('{') and 'concordancia' in l)
    F=AQ.parent/'_FOTOS'
    for x,c in((lambda:corre('plano',[sys.executable,'plano.py',str(E),str(NT/'legendas.json'),str(NT/'tempos.json'),'plano.json',str(F/'fotos.json')]),0),):x()
    a,_=corre('regras',[sys.executable,'verifica.py','antes','plano.json'],vezes=1)
    s,_=corre('som',['python','som3.py','plano.json',str(NT/'narracao.wav'),'som.wav'],uv=True)
    P=json.load(open(AQ/'plano.json',encoding='utf-8'));(AQ/'fotos').mkdir(exist_ok=True)
    for f in P['fotos']:shutil.copy(F/f'{f}.png',AQ/'fotos')
    json.dump({'mt':[['mt',0,P['dur']]]},open(AQ/'blocos.json','w'));ft=os.environ.get('MT3_FOTOS')
    T=[float(x) for x in ft.split(',')] if ft and ft!='auto' else sorted({0.0}|{round(min(P['dur']-.3,x['t']+(.5 if x['k']=='impacto' else .9)),2) for x in P['ev'] if x['k'] in('impacto','voo','foto','cartao','numero','pais','medida')}) if ft else None
    json.dump(dict(nome='MT3',blocos=['mt'],**({'fotos':[['mt',t] for t in T]} if T else {})),open(AQ/'pedido_cenas.json','w'))
    av=[l[6:] for l in (a+'\n'+s).splitlines() if l.startswith('AVISO')];json.dump(dict(id=ep.get('id'),voz=v,avisos=av,dur=P['dur'],ini=time.time()),open(AQ/'rel.json','w',encoding='utf-8'),ensure_ascii=False)
    with tarfile.open(TR/'p.tar','w') as z:
        for f in('plano.json','blocos.json','pedido_cenas.json','som.wav','rel.json','fotos'):z.add(AQ/f,arcname=f)
    (RAIZ/'pacote.enc').write_bytes(ssl(['-e','-salt'],(TR/'p.tar').read_bytes()));print('caixas',1+len(P['finos']),'quadros',len(T) if T else round(P['dur']*30))
def monta():
    with tarfile.open(fileobj=__import__('io').BytesIO(ssl(['-d'],(RAIZ/'pacote.enc').read_bytes()))) as z:z.extractall(AQ,filter='data')
    for f in glob.glob(str(RAIZ/'p'/'*.enc')):
        with tarfile.open(fileobj=__import__('io').BytesIO(ssl(['-d'],Path(f).read_bytes()))) as z:z.extractall(AQ,filter='data')
    R=json.load(open(AQ/'rel.json',encoding='utf-8'));reg='\n'.join(Path(f).read_text(encoding='utf-8',errors='replace') for f in glob.glob(str(AQ/'sai/registo_*.txt')));(TR/'reg.txt').write_text(reg,encoding='utf-8')
    with open(LOG,'a',encoding='utf-8') as f:f.write(reg[-9000:])
    O=TR/'saida';O.mkdir(exist_ok=True);q=sorted(glob.glob(str(AQ/'sai/q*.jpg')));cod=0;eid=re.sub(r'[^\w-]+','_',R['id'] or 'MT')
    if not q:
        for f in glob.glob(str(AQ/'sai/f*.jpg')):shutil.copy(f,O)
    else:
        if len(q)!=round(R['dur']*30) or [int(re.search(r'q(\d+)',f)[1]) for f in q]!=list(range(len(q))):raise RuntimeError(f'faltam quadros: {len(q)}')
        m=O/f'{eid}.mp4';shutil.copy(q[0],TR/'c.jpg');corre('capa',['ffmpeg','-v','error','-y','-i',str(TR/'c.jpg'),str(O/f'{eid}_capa.png')])
        corre('juntar',['ffmpeg','-v','error','-y','-framerate','30','-i','sai/q%05d.jpg','-i','som.wav','-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',str(m)])
        a,c=corre('regras no video',[sys.executable,'verifica.py','depois','plano.json',str(m),str(TR/'reg.txt')],ok=(0,4),vezes=1)
        R['avisos']+=[l[6:] for l in a.splitlines() if l.startswith('AVISO')];bl=[l for l in a.splitlines() if l.startswith('BLOQUEIA')]
        if bl and not os.environ.get('MT3_MOSTRA'):raise RuntimeError('; '.join(bl)[:300])
        R['avisos']+=bl;s,_=corre('lufs',['ffmpeg','-hide_banner','-nostats','-i',str(m),'-af','ebur128=peak=true','-f','null','-']);L=re.findall(r'I:\s+(-?[\d.]+) LUFS',s);cod=0 if R['voz']['concordancia']>=.9 else 3
        for crf in(27,31,35):
            corre('previa',['ffmpeg','-v','error','-y','-i',str(m),'-vf','scale=720:-2','-c:v','libx264','-crf',str(crf),'-preset','veryfast','-c:a','aac','-b:a','128k','-movflags','+faststart',str(O/'previa_telegram.mp4')])
            if (O/'previa_telegram.mp4').stat().st_size<48e6:break
        json.dump(dict(id=eid,motor='MT3 (modelo Cuba)',duracao=round(R['dur'],2),lufs=float(L[-1]) if L else None,concordancia_voz=R['voz']['concordancia'],palavras_trocadas=R['voz']['trocas'][:20],avisos=R['avisos']),open(O/'relatorio.json','w',encoding='utf-8'),ensure_ascii=False)
    json.dump(dict(codigo=cod,segundos=round(time.time()-R['ini']),trabalho=os.environ.get('GS_TRABALHO','')),open(O/'nuvem.json','w'));shutil.copy(LOG,O/'motor.log')
    with tarfile.open(TR/'s.tar','w') as z:
        for f in O.iterdir():z.add(f,arcname=f.name)
    (RAIZ/'saida.bin').write_bytes(ssl(['-e','-salt'],(TR/'s.tar').read_bytes()));print('montado')
try:dict(prepara=prepara,monta=monta)[sys.argv[1]]()
except Exception as e:
    with open(LOG,'a',encoding='utf-8') as f:f.write(f'\nFALHA {e!r}\n')
    print('falhou',type(e).__name__);guarda_log();sys.exit(1)
guarda_log()
