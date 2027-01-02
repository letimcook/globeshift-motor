// comum a todos os blocos: desenhar um instante, medir colisoes
import {THREE,clamp,seg,ren,cena,sol,post,ctx,U,nuvens,limpa,SH} from './base.js';
export const caixaO=o=>{o.updateWorldMatrix(true,true);const inv=o.matrixWorld.clone().invert(),b=new THREE.Box3(),q=new THREE.Box3();o.traverse(m=>{let v=m;while(v){if(!v.visible)return;if(v===o)break;v=v.parent}if(!m.isMesh||m.material.transparent&&!m.material.map)return;m.geometry.computeBoundingBox();q.copy(m.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld));b.union(q)});if(b.isEmpty())return null;const c=b.getCenter(new THREE.Vector3()).applyMatrix4(o.matrixWorld),h=b.getSize(new THREE.Vector3()).multiplyScalar(.5),e=o.matrixWorld.elements,ax=[0,1,2].map(i=>new THREE.Vector3(e[i*4],e[i*4+1],e[i*4+2]));return{c,a:ax.map((v,i)=>v.multiplyScalar(h.getComponent(i)))}};
export const funde=(A,B)=>{const d=B.c.clone().sub(A.c),L=[...A.a,...B.a];for(const u of A.a)for(const v of B.a)L.push(u.clone().cross(v));let m=1e9;for(const n of L){const l=n.length();if(l<1e-7)continue;const x=n.clone().divideScalar(l),r=[...A.a,...B.a].reduce((s,v)=>s+Math.abs(v.dot(x)),0),p=r-Math.abs(d.dot(x));if(p<=.004)return 0;m=Math.min(m,p)}return m};
const ver=o=>{let v=o;while(v){if(!v.visible)return false;v=v.parent}return true};
export function monta(C,SOL){
 window.cenas=C.map(c=>[c[0],c[1],c[2]]);
 const so=n=>{const c=C.find(c=>c[0]==n);for(const q of C)q[4].visible=q[4]===c[4];return c};
 window.desenha=(nome,t)=>{const c=so(nome);
  U.luz.value=U.claro.value=1;U.cinza.value=0;U.tt.value=t%200;nuvens(0);cena.environmentIntensity=.55;sol.intensity=3.1;sol.color.set(0xfff0d8);SH.v=0;
  const f=c[3](t),a=1;post.vig.uniforms.amt.value=.30;post.vig.uniforms.contrast.value=.10;post.vig.uniforms.fade.value=a;
  post.composer.render();limpa();ctx.globalAlpha=a;f();ctx.globalAlpha=1;return ren.getContext().getError()};
 window.mede=(nome,t)=>{so(nome)[3](t);const L=(SOL[nome]||[]).filter(([,o])=>ver(o)).map(([n,o])=>[n,caixaO(o)]).filter(x=>x[1]),R=[];for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const p=funde(L[i][1],L[j][1]);if(p)R.push([L[i][0],L[j][0],+p.toFixed(3)])}return R};
 window.provaColisao=()=>{const m=()=>new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial()),a=m(),b=m(),q=x=>{b.position.x=x;return funde(caixaO(a),caixaO(b))};return[q(.5)>0,q(1.2)==0]};
 window.pronto=true}
