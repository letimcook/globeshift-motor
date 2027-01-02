// node desenha.mjs PARTE DE  (corre na nuvem)
import http from 'http';import fs from 'fs';import path from 'path';import {chromium} from 'playwright';
const [i,n]=process.argv.slice(2).map(Number),ped=JSON.parse(fs.readFileSync('pedido_cenas.json'));
const MT={'.html':'text/html','.js':'text/javascript','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.gltf':'model/gltf+json','.ttf':'font/ttf'};
const sv=http.createServer((q,r)=>{const f=path.join(process.cwd(),decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':MT[path.extname(f)]||'application/octet-stream'});r.end(e?'':d)})}).listen(8123);
// 2 Jan 2027: Mesa llvmpipe em vez do SwiftShader (~2,5x mais rápido no SC02). Todas as máquinas têm de usar o MESMO desenhador: se não for o pedido, pára.
const GL=process.env.MT3_GL||'llvmpipe',nav=await chromium.launch({args:[...(GL=='swiftshader'?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--use-gl=angle','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface']),'--ignore-gpu-blocklist','--force-color-profile=srgb','--font-render-hinting=none']});
const p=await nav.newPage({viewport:{width:1080,height:1920}});const reg=s=>fs.appendFileSync('registo.txt',s+'\n');
p.on('console',m=>reg(m.type()+' '+m.text()));p.on('pageerror',e=>reg('ERRO '+e.stack));p.setDefaultTimeout(600000);
{const q=await p.evaluate(()=>{const g=document.createElement('canvas').getContext('webgl2'),x=g&&g.getExtension('WEBGL_debug_renderer_info');return g?String(g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER)):'sem webgl'});reg('DESENHADOR '+q);console.log('desenhador',q.slice(0,90));if(!q.toLowerCase().includes(GL)){console.log('ERRO desenhador errado');process.exit(4)}}
const BL=JSON.parse(fs.readFileSync('blocos.json')),usa=ped.blocos||Object.keys(BL);let L=[],k0=0;
if(ped.fotos)L=ped.fotos.map(([c,t],k)=>[c,t,`f${String(k).padStart(3,'0')}_${c}_${t}`]);
else{const C=usa.flatMap(b=>BL[b]).sort((a,b)=>a[1]-b[1]);for(const[c,a,z]of C)for(let q=0;q<Math.round(z*30)-Math.round(a*30);q++,k0++)L.push([c,a+q/30,`q${String(k0).padStart(5,'0')}`]);if(ped.so){const s=new Set(ped.so.flatMap(([a,z])=>Array.from({length:z-a+1},(_,j)=>a+j)));L=L.filter((_,j)=>s.has(j))}}
if(!L.length){reg('ERRO pedido sem quadros');process.exit(3)}
const meu=L.filter((_,k)=>k%n==i);fs.mkdirSync('sai',{recursive:true});const t0=Date.now();let f=0;
// um bloco de cada vez, para caber na memoria; a maquina 0 mede colisoes nos blocos pedidos
for(const b of usa){const cs=new Set(BL[b].map(c=>c[0])),T=meu.filter(x=>cs.has(x[0]));if(!T.length&&(i!=0||ped.so))continue;
 await p.goto('http://localhost:8123/index.html?b='+b);await p.waitForFunction('window.pronto===true',null,{timeout:400000});
 if(i==0){reg(b+' prova do teste (toca, nao toca) '+JSON.stringify(await p.evaluate('window.provaColisao()')));for(const[c,a,z]of BL[b]){const V={};for(let t=a+.3;t<z-.25;t+=.2){for(const[x,y,q]of await p.evaluate(([c,t])=>window.mede(c,t),[c,t])){const k=x+' x '+y;(V[k]??=[t,t,0]);V[k][1]=t;V[k][2]=Math.max(V[k][2],q)}}for(const[k,[a,b,m]]of Object.entries(V))reg(`COLISAO ${c} ${k} ${a.toFixed(1)}-${b.toFixed(1)} fundo ${m}`)}reg(b+' colisoes medidas');reg('LUGARES '+JSON.stringify(await p.evaluate('window.lugares()')))}
 for(const[c,t,nm]of T){const t1=Date.now(),e=await p.evaluate(([c,t])=>window.desenha(c,t),[c,t]);if(e)reg('gl '+e);await p.screenshot({path:`sai/${nm}.jpg`,type:'jpeg',quality:96});f++;if(ped.fotos)console.log('foto',f,Date.now()-t1,'ms');if(f%20==0)console.log('quadros',f,'ms',Math.round((Date.now()-t0)/f))}}
await nav.close();sv.close();console.log('fim',f);process.exit(0);
