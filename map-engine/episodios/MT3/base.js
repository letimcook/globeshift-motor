// Mundo comum do The Map Today: qualquer lugar do planeta. 1 unidade = 100 km no centro do mapa.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {makePost} from './post.js';
export {THREE,RoundedBoxGeometry};
export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,k)=>a+(b-a)*k,seg=(t,a,b)=>clamp((t-a)/(b-a)),
 eo=k=>1-(1-k)**3,ei=k=>k*k*k,eio=k=>k<.5?4*k*k*k:1-(-2*k+2)**3/2,ss=k=>k*k*(3-2*k),back=k=>{const c=1.6;return 1+(c+1)*(k-1)**3+c*(k-1)**2},
 cai=(t,a,d=.38)=>{const k=seg(t,a-d,a);return k<1?ei(k):1-.07*Math.exp(-(t-a)*9)*Math.abs(Math.sin((t-a)*17))};
const W=1080,H=1920,J=u=>fetch(u).then(r=>r.json()),B=u=>fetch(u).then(r=>r.arrayBuffer());
export const meta=await J('dados/meta.json'),plano=await J('plano.json');
const S=meta.S,L0=plano.cam.lon,mx=l=>((((l-L0+180)%360)+360)%360-180+L0+180)/360,my=a=>(1-Math.asinh(Math.tan(a*Math.PI/180))/Math.PI)/2,X0=meta.X0,Y0=meta.Y0;
export const P=(lat,lon,y=0)=>new THREE.Vector3((mx(lon)-X0)*S,y,(my(lat)-Y0)*S);
export const ren=new THREE.WebGLRenderer({canvas:document.getElementById('g'),antialias:false,preserveDrawingBuffer:true});
ren.setSize(W,H,false);ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;ren.toneMapping=THREE.NeutralToneMapping;
export const cena=new THREE.Scene();cena.background=new THREE.Color(0x05080c);
export const cam=new THREE.PerspectiveCamera(50,W/H,.3,420);
const pm=new THREE.PMREMGenerator(ren);const hdr=async n=>{const t=await new RGBELoader().loadAsync(`dados/x/${n}.hdr`);t.mapping=THREE.EquirectangularReflectionMapping;const e=pm.fromEquirectangular(t).texture;t.dispose();return e};
export const luzAmb={ceu:await hdr('ceu'),estudio:await hdr('estudio')};cena.environment=luzAmb.ceu;cena.environmentIntensity=.55;
export const sol=new THREE.DirectionalLight(0xfff0d8,3.1);sol.castShadow=true;sol.shadow.mapSize.set(2048,2048);sol.shadow.radius=5;sol.shadow.bias=-.0006;sol.shadow.normalBias=.03;cena.add(sol,sol.target);
export const post=makePost(ren,cena,cam,W,H,{ssaa:1});post.bloom.strength=.22;post.bloom.threshold=1.05;post.bloom.radius=.5;
export const ctx=document.getElementById('t').getContext('2d');
const TL=new THREE.TextureLoader();
export const tex=async(u,srgb=true)=>{const t=await TL.loadAsync(u);t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};
// materiais fotografados (CC0): cor opcional por cima da textura, rugosidade e relevo reais
const TXC={};const tx=async(a,c)=>TXC[a+c]??=TL.loadAsync(`dados/x/tex/${a}_${c}.jpg`);
export async function pbr(a,rep=[1,1],{cor=0xffffff,foto=true,metal=0,rug=1,rel=1,...o}={}){const k=async(c,srgb)=>{const t=(await tx(a,c)).clone();t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...rep);t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t};
 return new THREE.MeshPhysicalMaterial({color:cor,map:foto?await k('cor',true):null,roughnessMap:await k('rug'),normalMap:await k('nor'),normalScale:new THREE.Vector2(rel,rel),roughness:rug,metalness:metal,...o})}
// objecto digitalizado, centrado e normalizado: altura 1, base em y=0
export async function digital(n){const g=(await new GLTFLoader().loadAsync(`dados/x/mod/${n}/m.gltf`)).scene,b=new THREE.Box3().setFromObject(g),c=b.getCenter(new THREE.Vector3()),h=b.max.y-b.min.y,o=new THREE.Group();g.position.set(-c.x/h,-b.min.y/h,-c.z/h);g.scale.multiplyScalar(1/h);o.add(g);g.traverse(q=>{if(q.isMesh){q.castShadow=q.receiveShadow=true}});o.userData.larg=(b.max.x-b.min.x)/h;return o}
// bandeira de tecido: mastro metalico, pano com ondas, relevo de trama e luz a atravessar
const trama=await TL.loadAsync('dados/x/tex/fabric_pattern_07_nor.jpg');trama.wrapS=trama.wrapT=THREE.RepeatWrapping;trama.repeat.set(14,9);
export const band={};for(const k of plano.bandeiras)try{const t=await TL.loadAsync(`dados/x/b_${k}.png`);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;band[k]=t}catch(e){console.log('AVISO bandeira em falta '+k)}
export function pano(w,h,img,nx=72,ny=36){const g=new THREE.PlaneGeometry(1,1,nx,ny),m=new THREE.MeshPhysicalMaterial({map:img,emissiveMap:img,emissive:0xffffff,emissiveIntensity:.22,roughness:.82,sheen:.35,sheenRoughness:.6,side:2,normalMap:trama,normalScale:new THREE.Vector2(.22,.22)}),o=new THREE.Mesh(g,m),p=g.attributes.position,uv=g.attributes.uv;o.castShadow=o.receiveShadow=true;o.frustumCulled=false;
 o.onda=(t,v=1,f=1)=>{for(let i=0;i<p.count;i++){const u=uv.getX(i),b=uv.getY(i),s=u*w,a=.085*w*Math.pow(u,.75)*(.25+.75*v)*f,q=1-v;
   const z=a*Math.sin(u*7.5-t*5.2+b*1.1)+.38*a*Math.sin(u*15-t*8.3-b*2.3)+.16*a*Math.sin(u*27-t*12+b*5)+q*.07*w*Math.sin(u*16+b)*u;
   p.setXYZ(i,s*(1-.05*v)*(1-.62*q),(b-.5)*h-q*u*w*.62-.02*w*u*Math.sin(t*2.1)*v,z)}p.needsUpdate=true;g.computeVertexNormals()};return o}
const aco0=new THREE.MeshPhysicalMaterial({color:0xaeb4b8,metalness:.9,roughness:.32}),ouro0=new THREE.MeshPhysicalMaterial({color:0xc79a45,metalness:1,roughness:.22});
export function bandeira(k,H,asp,pai){const g=new THREE.Group(),h=H*.44,w=h*asp,m=new THREE.Mesh(new THREE.CylinderGeometry(H*.010,H*.015,H,20),aco0),b=new THREE.Mesh(new THREE.SphereGeometry(H*.026,24,16),ouro0),c=new THREE.Mesh(new THREE.CylinderGeometry(H*.05,H*.062,H*.03,32),aco0),p=pano(w,h,band[k]);m.castShadow=b.castShadow=true;g.add(m,b,c,p);p.position.x=H*.012;(pai||cena).add(g);
 // nasce: mastro sobe, pano e icado
 g.poe=(pos,t,a,z=1e9,v=1)=>{const e=eo(seg(t,a-.35,a+.1)),f=1-eio(seg(t,z,z+.45)),k=e*f;g.visible=k>.003;if(!g.visible)return;g.position.copy(pos);m.scale.y=k;m.position.y=H*k/2;b.position.y=H*k;const i=eo(seg(t,a-.12,a+.5));p.position.y=(H*.96-h/2)*k-(1-i)*H*.36;p.scale.setScalar(Math.max(.001,Math.min(1,i*1.15)*f));p.onda(t,v)};
 g.troca=k=>{if(p.material.map!==band[k]){p.material.map=p.material.emissiveMap=band[k]}};g.pano=p;return g}
const vazio=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);vazio.needsUpdate=true;
// por pais: p = tinta no solo, c = fronteira acesa, cor; bandeira projectada so no solo do pais escolhido (gi)
export const U={tt:{value:0},claro:{value:1},luz:{value:1},cinza:{value:0},tin:{value:Array(9).fill(0)},con:{value:Array(9).fill(0)},cor:{value:Array.from({length:9},()=>new THREE.Color(1,1,1))},gb:{value:vazio},gk:{value:0},gi:{value:-1},gr:{value:new THREE.Vector4(0,0,1,1)},fro:{value:.34}};
const RELEVO=[];export const altura=(x,z,r=.12)=>{let y=0;const fs=RELEVO.filter(d=>d.fino),L=fs.some(D=>{const u=(x/S+X0-D.m.x0)/(D.m.x1-D.m.x0),v=(z/S+Y0-D.m.y0)/(D.m.y1-D.m.y0);return u>.1&&u<.9&&v>.1&&v<.9})?fs:RELEVO;for(const D of L)for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const u=((x+i/2*r)/S+X0-D.m.x0)/(D.m.x1-D.m.x0),v=((z+j/2*r)/S+Y0-D.m.y0)/(D.m.y1-D.m.y0);if(u>0&&u<1&&v>0&&v<1)y=Math.max(y,D.z[Math.round(v*(D.m.GH-1))*D.m.GW+Math.round(u*(D.m.GW-1))]/1000*meta.EX/100)}return y+.006};
async function terreno(tag,fino,ordem=0){
 const m=fino||meta[tag],[a,k0,k1,k2,h,bin]=await Promise.all([tex(`dados/${tag}.jpg`),...[0,1,2].map(j=>tex(`dados/${tag}_m${j}.png`,false)),tex(`dados/${tag}_f.png`,false),B(`dados/${tag}.bin`)]),z=new Float32Array(bin);RELEVO.push({m,z,fino});
 const g=new THREE.PlaneGeometry(1,1,m.GW-1,m.GH-1),p=g.attributes.position,q=new Float32Array(p.count);
 for(let i=0;i<p.count;i++){const u=(i%m.GW)/(m.GW-1),v=Math.floor(i/m.GW)/(m.GH-1),X=lerp(m.x0,m.x1,u),Y=lerp(m.y0,m.y1,v);
  let y=z[i]/1000*meta.EX/100;
  if(fino)q[i]=ss(clamp(Math.min(u,1-u,v,1-v)/.1));else{for(const f of meta.finos){const fu=(X-f.x0)/(f.x1-f.x0),fv=(Y-f.y0)/(f.y1-f.y0),d=Math.min(fu,1-fu,fv,1-fv);if(d>.1)y-=.9*clamp((d-.1)/.04)}y=Math.max(y,-.9);q[i]=1}
  p.setXYZ(i,(X-X0)*S,y+(fino?.004+.0035*ordem:0),(Y-Y0)*S)}
 g.setAttribute('q',new THREE.BufferAttribute(q,1));
 const s=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:!!fino,uniforms:{...U,a:{value:a},k0:{value:k0},k1:{value:k1},k2:{value:k2},h:{value:h}},
  vertexShader:`attribute float q;varying vec2 v;varying float w;varying vec3 wp;void main(){v=uv;w=q;wp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;varying float w;varying vec3 wp;uniform sampler2D a,k0,k1,k2,h,gb;uniform float tt,claro,luz,cinza,gk,fro;uniform int gi;uniform vec4 gr;uniform float tin[9];uniform float con[9];uniform vec3 cor[9];
  float hh(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}float nn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
  void main(){vec3 c=texture2D(a,v).rgb,A=texture2D(k0,v).rgb,B=texture2D(k1,v).rgb,C=texture2D(k2,v).rgb;c=pow(c,vec3(.86))*1.20*claro;
  float ag=smoothstep(.004,.03,c.b-c.r*1.5),px=clamp(1.-fwidth(wp.x)*16.,0.,1.);if(ag*px>0.){vec2 q=wp.xz*vec2(13.,24.);float n=nn(q+vec2(tt*.5,tt*.22))*nn(q*1.9-vec2(tt*.35,-tt*.4))+.35*nn(q*4.3+tt*.6);c*=1.+ag*px*(n-.42)*.30;c+=ag*px*vec3(.42,.62,.70)*n*n*.016;}
  float l=dot(c,vec3(.2126,.7152,.0722));c=mix(c,vec3(l)*vec3(.95,1.,1.05),.22+cinza)*luz;
  float m[9];m[0]=A.r;m[1]=A.g;m[2]=A.b;m[3]=B.r;m[4]=B.g;m[5]=B.b;m[6]=C.r;m[7]=C.g;m[8]=C.b;
  c=mix(c,vec3(.90,.93,.96),texture2D(h,v).r*fro*.75);
  for(int i=0;i<9;i++){float q=m[i];if(tin[i]>0.)c=mix(c,cor[i]*(l*1.5+.03),q*tin[i]);if(con[i]>0.){float e=max(fwidth(q),.10),b=1.-smoothstep(0.,1.,abs(q-.5)/max(.42,e*1.1));c=mix(c,cor[i]*1.25,clamp(b,0.,1.)*con[i]);}
   if(gk>0.&&i==gi&&q>.02){vec2 g=vec2((wp.x-gr.x)/gr.z,(wp.z-gr.y)/gr.w);g.x+=.010*sin(g.y*7.+tt*3.4)*g.x;g.y+=.022*g.x*sin(g.x*8.-tt*4.2);vec3 f=texture2D(gb,vec2(clamp(g.x,.004,.996),1.-clamp(g.y,.004,.996))).rgb;float o=.86+.14*sin(g.x*13.-tt*4.2+g.y*2.);c=mix(c,f*(.16+.50*smoothstep(0.,.34,l))*o,gk*smoothstep(.35,.65,q)*.90);}}
  gl_FragColor=vec4(c,w);}`}));
 s.renderOrder=fino?1+ordem*.01:0;s.frustumCulled=false;cena.add(s);return s}
export const terra=[await terreno('largo',false)];for(let i=0;i<meta.finos.length;i++)terra.push(await terreno(meta.finos[i].tag,meta.finos[i],i));
// plano que so recebe sombra
export const sombra=new THREE.Mesh(new THREE.PlaneGeometry(700,700).rotateX(-Math.PI/2),new THREE.ShadowMaterial({opacity:.5}));sombra.position.y=.02;sombra.receiveShadow=true;sombra.renderOrder=2;cena.add(sombra);
const nuv=new THREE.Mesh(new THREE.PlaneGeometry(150,110).rotateX(-Math.PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:U.tt,o:{value:0}},vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 p;uniform float t,o;float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 float fb(vec2 q){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n(q);q=q*2.03+7.1;a*=.5;}return s;}
 void main(){vec2 q=p.xz*.13+vec2(t*.006,0.);float d=fb(q*vec2(1.,1.5)+fb(q*1.7)*.8);float a=smoothstep(.52,.80,d)*smoothstep(5.,13.,length(p.xz*vec2(.72,1.25)));float s=fb(q*vec2(1.,1.5)+fb(q*1.7)*.8+vec2(-.035,-.05));gl_FragColor=vec4(mix(vec3(.50,.58,.66),vec3(.96,.97,.98),smoothstep(-.06,.06,d-s)),a*o);}`}));nuv.position.y=1.5;nuv.renderOrder=4;cena.add(nuv);
export const nuvens=(k)=>{nuv.visible=k>0;nuv.material.uniforms.o.value=k};
export const mat=(c,r=.5,m=0,o={})=>new THREE.MeshPhysicalMaterial({color:c,roughness:r,metalness:m,...o});
export const msh=(g,m,x=0,y=0,z=0,pai)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;pai&&pai.add(o);return o};
export const caixa=(w,h,d,m,x,y,z,pai,r=.02)=>msh(new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2.1,h/2.1,d/2.1)),m,x,y,z,pai);
// petroleiro: casco, conves, tubagem, castelo (comprimento 2, proa em +x)
const chapa=(c,rep,o={})=>pbr('green_metal_rust',rep,{cor:c,foto:false,metal:.35,rug:1,rel:.7,...o});
const PT={fundo:await chapa(0x6e261e,[1.4,1.4]),conves:await pbr('metal_plate',[7,7],{cor:0x7a3d2c,foto:false,metal:.2,rel:.5}),branco:await chapa(0xd9dbd6,[1,1],{metal:.05}),tubo:await chapa(0x9aa2a6,[3,1],{metal:.6})},vid=new THREE.MeshPhysicalMaterial({color:0x0a1118,roughness:.06,metalness:.2,clearcoat:1});
const CASCO={};for(const c of[0x26313d,0x24503f,0x1c2a44])CASCO[c]=await chapa(c,[1.6,1.6]);
export function petroleiro(casco=0x26313d){
 const g=new THREE.Group(),f=new THREE.Shape();f.moveTo(-1,-.15);f.lineTo(.62,-.165);f.bezierCurveTo(.86,-.15,.97,-.07,1,0);f.bezierCurveTo(.97,.07,.86,.15,.62,.165);f.lineTo(-1,.15);f.closePath();
 const ex=(d,o)=>new THREE.ExtrudeGeometry(f,{depth:d,bevelEnabled:true,bevelThickness:.015,bevelSize:.012,bevelSegments:2,curveSegments:20,...o}).rotateX(-Math.PI/2);
 const mc=CASCO[casco].clone(),mv=PT.fundo.clone(),mb=PT.branco.clone(),mt=PT.tubo.clone(),my=mat(0xb78428,.5,.3);
 msh(ex(.05),mv,0,.0,0,g);msh(ex(.13),mc,0,.06,0,g);const dk=msh(ex(.012),PT.conves.clone(),0,.205,0,g);dk.scale.set(.965,1,.9);
 for(const z of[-.045,0,.045]){const t=msh(new THREE.CylinderGeometry(.011,.011,1.32,8).rotateZ(Math.PI/2),mt,.12,.25,z,g)}
 for(let i=0;i<7;i++){caixa(.03,.03,.24,mt,-.42+i*.19,.235,0,g,.005);for(const z of[-.1,.1])msh(new THREE.CylinderGeometry(.022,.022,.03,12),my,-.33+i*.19,.24,z,g)}
 caixa(.05,.16,.02,my,.14,.3,.09,g,.006);caixa(.05,.16,.02,my,.14,.3,-.09,g,.006);
 caixa(.24,.15,.27,mb,-.79,.29,0,g,.015);caixa(.18,.12,.24,mb,-.79,.42,0,g,.015);caixa(.11,.05,.34,mb,-.76,.5,0,g,.012);caixa(.006,.03,.3,vid,-.703,.503,0,g,.002);
 caixa(.08,.17,.1,mat(0x33506e,.5),-.93,.33,0,g,.012);msh(new THREE.CylinderGeometry(.008,.008,.2,8),mt,-.79,.6,0,g);msh(new THREE.CylinderGeometry(.006,.006,.14,8),mt,.84,.29,0,g);
 // amurada, balaustres, janelas do castelo, baleeiras, guinchos
 for(const z of[-.146,.146]){caixa(1.5,.005,.005,mb,-.12,.262,z,g,.001);caixa(1.5,.004,.004,mb,-.12,.243,z,g,.001)}
 const ps=new THREE.InstancedMesh(new THREE.BoxGeometry(.005,.045,.005),mb,62),M4=new THREE.Matrix4();for(let i=0;i<62;i++)ps.setMatrixAt(i,M4.makeTranslation(-.87+(i>>1)*.05,.24,i%2?.146:-.146));g.add(ps);
 for(const y of[.27,.325,.41,.45])caixa(.004,.014,.2,vid,y<.38?-.668:-.698,y,0,g,.001);
 for(const z of[-.15,.15]){caixa(.12,.035,.035,mat(0xc4561c,.5),-.8,.37,z,g,.015)}
 for(const z of[-.05,.05])msh(new THREE.CylinderGeometry(.02,.02,.06,16).rotateX(Math.PI/2),my,.74,.235,z,g);
 return g}
// esteira: desaparece com a velocidade
export function esteira(){const m=new THREE.Mesh(new THREE.PlaneGeometry(3.4,.95,1,1).rotateX(-Math.PI/2).translate(-1.05,0,0),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{f:{value:1},t:{value:0}},
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;uniform float f,t;void main(){float s=1.-v.x,y=abs(v.y-.5)*2.;float ab=.18+s*.62;float b=exp(-pow((y-ab)/.07,2.))*.8+exp(-pow(y/(.14+s*.1),2.))*.55;
 b*=smoothstep(1.,.25,s)*smoothstep(.0,.16,s)*(.75+.25*sin(s*46.+t*9.));gl_FragColor=vec4(vec3(.82,.93,.97),b*f*.8);}`}));m.renderOrder=3;m.position.y=.015;return m}
// fita sobre o mar que se desenha (k 0..1) e corre
export function fita(pts,cor,larg=.09,y=.03){const c=new THREE.CatmullRomCurve3(pts.map(([a,o])=>P(a,o,y)),false,'centripetal'),N=260,p=[],u=[],ix=[];
 for(let i=0;i<=N;i++){const q=c.getPointAt(i/N),d=c.getTangentAt(i/N),n=new THREE.Vector3(-d.z,0,d.x).normalize();for(const s of[-1,1]){p.push(q.x+n.x*s*larg,y,q.z+n.z*s*larg);u.push(i/N,s)}if(i<N){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);
 const L=c.getLength(),m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:2,uniforms:{k0:{value:0},k:{value:0},o:{value:1},t:{value:0},L:{value:L},c:{value:new THREE.Color(cor)}},
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;uniform float k,k0,o,t,L;uniform vec3 c;void main(){if(v.x>k||v.x<k0)discard;float y=abs(v.y),e=1.-smoothstep(.20,.36,y),h=exp(-y*y*5.)*.20*(1.-y);float p=.60+.40*smoothstep(.45,1.,fract(v.x*L/2.6-t));gl_FragColor=vec4(c*(.80+.35*p),(e*.92+h)*o*p);}`}));
 m.renderOrder=3;m.curva=c;cena.add(m);return m}
export function noCurva(o,c,k,esc=1){const a=clamp(k,.0005,.9995),q=c.getPointAt(a),d=c.getTangentAt(a);o.position.set(q.x,0,q.z);o.rotation.y=Math.atan2(-d.z,d.x);o.scale.setScalar(esc)}
export const SH={v:0};export let solDir=[-1.5,1.9,-.9];export const defSol=(...a)=>{solDir=a};
export function camara(t,ks){let i=0;while(i<ks.length-2&&t>=ks[i+1][0])i++;const a=ks[i],b=ks[i+1],k=eio(seg(t,a[0],b[0]))*.86+ss(seg(t,a[0],b[0]))*.14,v=j=>lerp(a[j],b[j],k),d=Math.exp(lerp(Math.log(a[3]),Math.log(b[3]),k))*(1-.004*(t-ks[0][0])%1);
 const th=v(4)*Math.PI/180,ya=(v(5)+Math.sin(t*.22)*1.4)*Math.PI/180,T=new THREE.Vector3(v(1),v(6)||0,v(2));
 cam.position.set(T.x+d*Math.cos(th)*Math.sin(ya),T.y+d*Math.sin(th),T.z+d*Math.cos(th)*Math.cos(ya));cam.lookAt(T);cam.setViewOffset(W,H,0,SH.v,W,H);cam.near=d*.04;cam.far=d*7+60;cam.updateProjectionMatrix();cam.updateMatrixWorld();
 post.dof.focus=d;post.dof.aper=d*5;post.dof.maxCoc=7;
 const r=clamp(d*.75,7,80);sol.target.position.copy(T);sol.position.set(T.x+r*solDir[0],T.y+r*solDir[1],T.z+r*solDir[2]);const s=sol.shadow.camera;s.left=s.bottom=-r;s.right=s.top=r;s.near=.1;s.far=r*6;s.updateProjectionMatrix();sol.target.updateMatrixWorld();return d}
export const ecra=v=>{const q=v.clone().project(cam);return[(q.x+1)*W/2,(1-q.y)*H/2]};
export function txt(s,x,y,f,c='#fff',al='left',o=1,esp=0){ctx.save();ctx.globalAlpha*=clamp(o);ctx.font=f;ctx.letterSpacing=esp+'px';ctx.textAlign=al;ctx.textBaseline='alphabetic';ctx.fillStyle=c;ctx.shadowColor='rgba(0,0,0,.75)';ctx.shadowBlur=9;ctx.fillText(s,x,y);ctx.restore()}
// etiqueta presa ao chao por uma linha fina
export function etq(v,s,sub,k,{dx=0,dy=-90,cor='#fff',tam=34,lado=0}={}){if(k<=0)return;const[x,y]=ecra(v),e=eo(clamp(k));ctx.save();ctx.globalAlpha=clamp(k*2);ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx*e,y+dy*e);ctx.stroke();ctx.fillStyle=cor;ctx.beginPath();ctx.arc(x,y,5,0,7);ctx.fill();ctx.restore();
 if(lado){txt(s,x+dx+14,y+dy+tam*.34,`600 ${tam}px Cond`,cor,'left',(k-.35)*2.5,1.5);sub&&txt(sub,x+dx+14,y+dy+tam*.34+30,'24px Sans','rgba(255,255,255,.9)','left',(k-.5)*2.5);return}
 txt(s,x+dx,y+dy-12-(sub?30:0),`600 ${tam}px Cond`,cor,'center',(k-.35)*2.5,1.5);sub&&txt(sub,x+dx,y+dy-14,'24px Sans','rgba(255,255,255,.85)','center',(k-.5)*2.5)}
export function leg(t,L,forte=0){const q=L.find((l,i)=>t>=l[0]&&t<(L[i+1]?L[i+1][0]:1e9));if(!q||!q[1])return;ctx.save();ctx.font='42px Sans';ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.fillStyle='#fff';ctx.shadowColor='rgba(0,0,0,.62)';ctx.shadowBlur=26;ctx.fillText(q[1],960,986);if(forte){ctx.shadowColor='rgba(30,18,4,.8)';ctx.shadowBlur=18;ctx.fillText(q[1],960,986);ctx.fillText(q[1],960,986)}ctx.shadowColor='rgba(0,0,0,.85)';ctx.shadowBlur=7;ctx.shadowOffsetY=2;ctx.fillText(q[1],960,986);ctx.restore()}
export const cred=(s,y=1700)=>{ctx.save();ctx.font='20px Sans';ctx.letterSpacing='0px';ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.lineJoin='round';ctx.lineWidth=4;ctx.strokeStyle='rgba(4,8,13,.72)';ctx.fillStyle='rgba(255,255,255,.86)';while(ctx.measureText(s).width>965)s=s.slice(0,-2);ctx.strokeText(s,60,y);ctx.fillText(s,60,y);ctx.restore()};
export const limpa=()=>{ctx.clearRect(0,0,W,H)};
