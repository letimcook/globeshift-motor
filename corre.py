import json,sys,time,urllib.request
mod=sys.argv[1];out=[]
for p in json.load(open('pedidos.json',encoding='utf8')):
    b=dict(messages=[dict(role='system',content=p['sis']),dict(role='user',content=p['pedido'])],max_tokens=12000,response_format=dict(type='json_object'))
    b.update(dict(temperature=1.0,top_p=.95,top_k=64,chat_template_kwargs=dict(enable_thinking=False)) if mod=='gemma' else dict(temperature=1.0,top_p=.95,top_k=20,chat_template_kwargs=dict(reasoning_effort='low')) if mod in('q4','inkling') else dict(temperature=.7,top_p=.8,top_k=20,chat_template_kwargs=dict(enable_thinking=False)))
    t=time.time();r={}
    try:
        q=urllib.request.Request('http://127.0.0.1:8080/v1/chat/completions',json.dumps(b).encode(),{'Content-Type':'application/json'})
        r=json.load(urllib.request.urlopen(q,timeout=4200));m=r['choices'][0]
        o=dict(id=p['id'],texto=m['message'].get('content'),pensou=len(m['message'].get('reasoning_content') or ''),fim=m.get('finish_reason'),uso=r.get('usage'),tempos=r.get('timings'))
    except Exception as e:o=dict(id=p['id'],erro=repr(e)[:400])
    o['seg']=round(time.time()-t);out.append(o)
    json.dump(out,open('saida.json','w',encoding='utf8'),ensure_ascii=False)
    print(p['id'],o['seg'],'s',o.get('fim'),o.get('uso'),{k:round(v,1) for k,v in (o.get('tempos') or {}).items() if 'per_second' in k and isinstance(v,(int,float))},o.get('erro',''),flush=True)
