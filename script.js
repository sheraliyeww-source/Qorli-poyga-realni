if(!window.THREE){document.getElementById("msg").textContent="3D kutubxonasi yuklanmadi. Internetni tekshirib, sahifani qayta oching.";document.getElementById("go").hidden=true}
else{
const $=id=>document.getElementById(id);
const CARS=[
 {n:"Shamol",c:"#0d2a4f",max:82,acc:23,turn:13.5,d:"Giperkar",s:0},
 {n:"Yashin",c:"#241447",max:80,acc:23,turn:15,d:"Formula",s:6},
 {n:"Chaqmoq",c:"#5e0b12",max:77,acc:21,turn:12,d:"Superkar",s:0},
 {n:"Arslon",c:"#3d0a1c",max:75,acc:20,turn:13,d:"GT poyga",s:2},
 {n:"Tungi soya",c:"#0b0c10",max:73,acc:19,turn:12.5,d:"GT kupe",s:2},
 {n:"Lochin",c:"#073d44",max:71,acc:18,turn:13,d:"Retro sport",s:7},
 {n:"Burgut",c:"#14233f",max:69,acc:22,turn:11,d:"Muskul-kar",s:1},
 {n:"Qoplon",c:"#7a5410",max:68,acc:17,turn:15,d:"Ralli",s:3},
 {n:"Tulpor",c:"#2c4a57",max:66,acc:18,turn:13,d:"Kupe",s:1},
 {n:"Bo'ri",c:"#0c2f22",max:64,acc:19,turn:12,d:"Pikap",s:4},
 {n:"Ayiq",c:"#5d5a52",max:61,acc:19,turn:13.5,d:"Jip",s:5},
 {n:"Kiyik",c:"#6b3013",max:59,acc:17,turn:14,d:"Krossover",s:5},
 {n:"Toshbaqa",c:"#6f6648",max:57,acc:14,turn:12,d:"Klassik",s:7},
 {n:"Karvon",c:"#35241a",max:54,acc:15,turn:10.5,d:"Yuk pikapi",s:4}];
const RC=['#163d2e','#2a1d4a','#5c2a10','#7d838c','#47102a','#10333f','#2e0d12'];
const LEN=3000,HW=6,END=LEN+320;
let sel=0,state='menu',back='race',P,R,time=0,count=0,last=0;

/* ---------- noise ---------- */
const rnd=n=>{const v=Math.sin(n*91.7)*43758.5;return v-Math.floor(v)};
let seed=Math.random()*999;
const noise=x=>{const i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return rnd(i+seed)*(1-u)+rnd(i+1+seed)*u};
const fbm=x=>(noise(x)+noise(x*2.1+17)*.5+noise(x*4.3+41)*.25)/1.75;
const curve=s=>{if(s<120||s>LEN-100)return 0;const a=(fbm(s/170)-.5)*2;return Math.abs(a)<.12?0:Math.max(-.006,Math.min(.006,a*.011))};

/* ---------- renderer and scene ---------- */
const renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,alpha:true,powerPreference:'high-performance'});
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.82;
const lin=c=>new THREE.Color(c).convertSRGBToLinear();
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(60,1,.5,1500);
scene.fog=new THREE.FogExp2(0x776a7a,.0074);
let W,H;
function size(){W=$('g').clientWidth;H=$('g').clientHeight;renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(W,H,false);camera.aspect=W/H;camera.fov=H>W?72:58;camera.updateProjectionMatrix()}
addEventListener('resize',size);
const hemi=new THREE.HemisphereLight(lin(0xc7b0e0),lin(0x6a5468),.75);
const moonLight=new THREE.DirectionalLight(lin(0xff9a4d),.75);moonLight.position.set(-6,8,3);
scene.add(hemi,moonLight,moonLight.target);
// shadow map: the light's box follows the player
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
moonLight.castShadow=true;{const q=moonLight.shadow,c=q.camera,res=Math.min(screen.width,screen.height)<600?1024:2048;
 q.mapSize.set(res,res);c.left=c.bottom=-38;c.right=c.top=38;c.near=1;c.far=140;q.bias=-.0004;q.normalBias=.06;q.radius=res>1500?5:3}
const lam=o=>new THREE.MeshLambertMaterial(o),std=o=>new THREE.MeshStandardMaterial(o),V=(x,y,z)=>new THREE.Vector3(x,y,z);

function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=16;t.encoding=THREE.sRGBEncoding;return t}
const glowTex=(a,b)=>canvasTex(64,64,g=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,a);r.addColorStop(1,b);g.fillStyle=r;g.fillRect(0,0,64,64)});
const soft=glowTex('rgba(255,255,255,1)','rgba(255,255,255,0)');
const blob=new THREE.MeshBasicMaterial({map:glowTex('rgba(8,14,32,.75)','rgba(8,14,32,0)'),transparent:true,depthWrite:false});

/* ---------- textures: tileable height noise -> normal map ---------- */
function normalTex(strength){
 const N=256,h=new Float32Array(N*N);
 for(const[cells,amp]of[[4,1],[8,.5],[16,.25],[64,.07]]){
  const v=Array.from({length:cells*cells},Math.random),at=(i,j)=>v[(j%cells)*cells+i%cells];
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const fx=x*cells/N,fy=y*cells/N,i=fx|0,j=fy|0;let u=fx-i,q=fy-j;u=u*u*(3-2*u);q=q*q*(3-2*q);
   h[y*N+x]+=amp*((at(i,j)*(1-u)+at(i+1,j)*u)*(1-q)+(at(i,j+1)*(1-u)+at(i+1,j+1)*u)*q)}}
 const at=(x,y)=>h[((y+N)%N)*N+(x+N)%N];
 const t=canvasTex(N,N,g=>{const im=g.createImageData(N,N);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const nx=(at(x-1,y)-at(x+1,y))*strength,ny=(at(x,y+1)-at(x,y-1))*strength,l=Math.hypot(nx,ny,1),o=(y*N+x)*4;
   im.data.set([(nx/l+1)*127.5,(ny/l+1)*127.5,(1/l+1)*127.5,255],o)}
  g.putImageData(im,0,0)});
 t.encoding=THREE.LinearEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}
const roadTex=canvasTex(512,512,(g,w,h)=>{const X=m=>(m+6.8)/13.6*w;
 g.fillStyle='#3b404c';g.fillRect(0,0,w,h);
 for(let i=0;i<9000;i++){const v=40+Math.random()*60|0;g.fillStyle=`rgb(${v},${v+4},${v+12})`;g.fillRect(Math.random()*w,Math.random()*h,2,2)}
 for(let i=0;i<1400;i++){const e=i&1?1:-1,x=X(e*(6-Math.abs(Math.random()-Math.random())*1.6));g.fillStyle='rgba(225,235,250,.55)';g.fillRect(x,Math.random()*h,2+Math.random()*7,2+Math.random()*4)}
 g.fillStyle='#e8edf5';for(const e of[-5.7,5.55])g.fillRect(X(e),0,6,h);
 for(const e of[-2,2])g.fillRect(X(e)-3,0,6,h/2);
 for(let i=0;i<4;i++){g.fillStyle=i&1?'#e8eef8':'#b3261f';g.fillRect(0,i*h/4,X(-6),h/4);g.fillRect(X(6),i*h/4,w,h/4)}
});
roadTex.wrapT=THREE.RepeatWrapping;
// roughness maps (green channel): dark = smooth and reflective, light = matte
function roughTex(size,base,draw){
 const t=canvasTex(size,size,(g,w,h)=>{g.fillStyle=`rgb(0,${base},0)`;g.fillRect(0,0,w,h);draw(g,w,h)});
 t.encoding=THREE.LinearEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}
function patch(g,x,y,r,v,a,h){for(const dy of[-h,0,h]){const q=g.createRadialGradient(x,y+dy,0,x,y+dy,r);q.addColorStop(0,`rgba(0,${v},0,${a})`);q.addColorStop(1,`rgba(0,${v},0,0)`);g.fillStyle=q;g.fillRect(x-r,y+dy-r,2*r,2*r)}}
const iceTex=roughTex(512,215,(g,w,h)=>{
 for(let i=0;i<6000;i++){g.fillStyle=`rgb(0,${170+Math.random()*85|0},0)`;g.fillRect(Math.random()*w,Math.random()*h,2,2)}
 for(let i=0;i<80;i++)patch(g,Math.random()*w,Math.random()*h,14+Math.random()*55,28,.95,h);
});
const sparkleTex=roughTex(256,225,(g,w,h)=>{
 for(let i=0;i<40;i++)patch(g,Math.random()*w,Math.random()*h,10+Math.random()*30,150,.7,h);
 for(let i=0;i<700;i++){g.fillStyle='rgb(0,40,0)';g.fillRect(Math.random()*w,Math.random()*h,2,2)}
});
const frostTex=roughTex(256,70,(g,w,h)=>{
 for(let i=0;i<60;i++)patch(g,Math.random()*w,Math.random()*h,6+Math.random()*22,200,.8,h);
 for(let i=0;i<900;i++){g.fillStyle='rgb(0,235,0)';g.fillRect(Math.random()*w,Math.random()*h,2,2)}
});
const roadMat=std({map:roadTex,roughness:1,roughnessMap:iceTex,metalness:0,envMapIntensity:.75,side:THREE.DoubleSide});
const snowMat=std({color:lin(0xe6eefb),envMapIntensity:.6,normalMap:normalTex(12),roughness:1,roughnessMap:sparkleTex,metalness:0,side:THREE.DoubleSide});

/* ---------- trees ---------- */
const branchTex=canvasTex(512,512,g=>{g.lineCap='round';
 const line=(a,b,c,d,w,col)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()},R=Math.random;
 for(let x=0;x<44;x+=3)line(x,0,x+(R()-.5)*5,44,3,`hsl(24,${22+R()*14}%,${11+R()*16}%)`);
 line(0,256,470,256,11,'#2e2116');const snow=[];
 for(let x=8;x<460;x+=17)for(const e of[-1,1]){const a=e*(.65+R()*.4),L=(1-x/500)*(150+R()*70)*Math.min(1,.35+x/130),x0=x+R()*9,X=x0+Math.cos(a)*L,Y=256+Math.sin(a)*L;
  line(x0,256,X,Y,3.5,'#35261a');
  for(let t=0;t<1;t+=4.5/L){const px=x0+(X-x0)*t,py=256+(Y-256)*t;for(const k of[-1,1]){const b=a+k*(.75+R()*.35),n=13+R()*13;
   line(px,py,px+Math.cos(b)*n,py+Math.sin(b)*n,2.6,`hsl(${135+R()*45},${22+R()*24}%,${9+R()*19}%)`)}
   if(R()<.2)snow.push([px,py,a,5+R()*13])}}
 for(const[x,y,a,r]of snow)for(const[dy,col]of[[3,'#9fb0cc'],[-1,'#e9eef9']]){g.fillStyle=col;g.beginPath();g.ellipse(x,y+dy,r,r*.55,a,0,7);g.fill()}
});
function firGeo(v){
 const pos=[],uv=[],nor=[],col=[],idx=[];
 const quad=(pts,uvs,n,sh)=>{const b=pos.length/3;pts.forEach((q,i)=>{pos.push(...q);uv.push(...uvs[i]);nor.push(...n);col.push(sh[i],sh[i],sh[i])});idx.push(b,b+1,b+2,b,b+2,b+3,b,b+2,b+1,b,b+3,b+2)};
 const one=[1,1,1,1];
 for(let i=0;i<7;i++){const a=i*.8976,b=a+.8976,q=(t,r,y)=>[Math.cos(t)*r,y,Math.sin(t)*r];quad([q(a,.27,0),q(b,.27,0),q(b,.04,7.8),q(a,.04,7.8)],[[.005,.92],[.08,.92],[.08,.995],[.005,.995]],[Math.cos(a+.45),0,Math.sin(a+.45)],one)}
 for(let j=0;j<3;j++){const a=j*1.047+v,x=Math.cos(a)*1.35,z=Math.sin(a)*1.35;quad([[-x,1.3,-z],[-x,9,-z],[x,9,z],[x,1.3,z]],[[0,.1],[1,.1],[1,.9],[0,.9]],[0,.8,.6],[.45,1,1,.45])}
 for(let t=0;t<14;t++)for(let i=0;i<6;i++){const f=t/14,k=rnd(t*31+i*7+v),m=rnd(t*5+i*13+v);if(m<.07)continue;
  const a=i*1.047+t*2.4+k*.9,L=(2.7*Math.pow(1-f,.85)+.5)*(.65+k*.6),h=1.2+f*6.7+m*.45,cx=Math.cos(a),cz=Math.sin(a),roll=(m-.5)*1.5,w=L*.46,
  sx=-cz*w*Math.cos(roll),sz=cx*w*Math.cos(roll),sy=w*Math.sin(roll),
  at=(r,y,e)=>[cx*r+e*sx,y+e*sy,cz*r+e*sz],y0=h+L*.14,ym=h-L*.1,y1=h-L*(.34-m*.16),n=[cx*.55,.83,cz*.55];
  quad([at(0,y0,-1),at(L*.55,ym,-1),at(L*.55,ym,1),at(0,y0,1)],[[0,0],[.55,0],[.55,1],[0,1]],n,[.5,.9,.9,.5]);
  quad([at(L*.55,ym,-1),at(L,y1,-1),at(L,y1,1),at(L*.55,ym,1)],[[.55,0],[1,0],[1,1],[.55,1]],n,[.9,1.2,1.2,.9])}
 const geo=new THREE.BufferGeometry();for(const[n,a,z]of[['position',pos,3],['uv',uv,2],['normal',nor,3],['color',col,3]])geo.setAttribute(n,new THREE.Float32BufferAttribute(a,z));geo.setIndex(idx);return geo;
}
const FIRS=[firGeo(1),firGeo(9),firGeo(23)];
const treeMat=std({map:branchTex,vertexColors:true,alphaTest:.32,roughness:.95,metalness:0,envMapIntensity:1.3});
// barg shaffofligi: quyosh orqadan tushsa, ingichka ignalar ichidan nur o‘tadi (qor o‘tkazmaydi)
const windT={value:0};
function translucent(h){h.uniforms.windT=windT;
 h.vertexShader='uniform float windT;\n'+h.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 {float ph=instanceMatrix[3].x*.31+instanceMatrix[3].z*.23,up=max(position.y,0.);
  transformed.x+=(sin(windT*1.3+ph)*.012+sin(windT*3.7+ph+position.y*2.+position.z*3.)*.006)*up;
  transformed.y+=sin(windT*2.9+ph+position.x*4.)*.012*length(position.xz);}`);h.fragmentShader=h.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 {vec3 sunV=normalize((viewMatrix*vec4(.2,.17,-.96,0.)).xyz),toEye=normalize(vViewPosition);
  float back=pow(max(dot(-toEye,sunV),0.),5.),wrap=max(dot(-normal,sunV),0.);
  float leaf=1.-smoothstep(.12,.45,dot(diffuseColor.rgb,vec3(.333))),thin=mix(.35,1.,smoothstep(.2,1.,vUv.x));
  totalEmissiveRadiance+=(diffuseColor.rgb*2.5+vec3(.05,.045,.006))*vec3(1.6,1.05,.45)*(back*1.6+wrap*.35)*leaf*thin;}`)}
treeMat.onBeforeCompile=translucent;
const treeDepth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:branchTex,alphaTest:.32});
const flat=new THREE.PlaneGeometry(1,1),treeBlob=blob.clone();treeBlob.opacity=.8;flat.rotateX(-Math.PI/2);

const railMat=std({color:lin(0xaab4c2),metalness:.85,roughness:.35,side:THREE.DoubleSide}),postGeo=new THREE.BoxGeometry(.1,1.1,.12);
const rockGeo=new THREE.DodecahedronGeometry(1,1);{const q=rockGeo.attributes.position,c=[];
 for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),k=.72+rnd(x*3.1+y*5.7+z*7.3)*.55;q.setXYZ(i,x*k,y*k*.7,z*k)}
 rockGeo.computeVertexNormals();const n=rockGeo.attributes.normal;
 for(let i=0;i<q.count;i++)c.push(...(n.getY(i)>.55?[.82,.86,.94]:[.07,.07,.085]));rockGeo.setAttribute('color',new THREE.Float32BufferAttribute(c,3))}
const rockMat=std({vertexColors:true,roughness:.9,metalness:0,flatShading:true});

/* ---------- hajmli yorug‘lik ---------- */
const beamMat=(color,power)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
 uniforms:{col:{value:new THREE.Color(color)},p:{value:power}},
 vertexShader:'varying vec3 n,v;varying vec2 u;void main(){u=uv;n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);v=m.xyz;gl_Position=projectionMatrix*m;}',
 fragmentShader:'uniform vec3 col;uniform float p;varying vec3 n,v;varying vec2 u;void main(){float e=pow(abs(dot(normalize(n),normalize(-v))),2.2);float a=p*e*pow(u.y,1.6)*smoothstep(1.,7.,-v.z);gl_FragColor=vec4(col,a);}'});
const beamGeo=(r,h)=>{const g=new THREE.ConeGeometry(r,h,28,1,true);g.translate(0,-h/2,0);return g};
const lampBeam=beamGeo(2.6,4.8),lampBeamMat=beamMat(0xffc877,.42),headBeam=beamGeo(1.5,13),headBeamMat=beamMat(0xfff0d0,.2);headBeam.rotateX(Math.PI/2);
const spotMat=new THREE.MeshBasicMaterial({map:glowTex('rgba(255,190,100,.55)','rgba(255,160,60,0)'),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
function addBeams(car,style){if(style===6)return;for(const x of[-.66,.66]){const m=new THREE.Mesh(headBeam,headBeamMat);m.position.set(x,STYLES[style].nose,-2.32);m.rotation.x=-.05;car.add(m)}}

/* ---------- track ---------- */
let route=[],track=new THREE.Group(),chunks=[];
scene.add(track);
function frame(s){const i=Math.max(0,Math.min(route.length-2,Math.floor((s+40)/4))),u=(s+40)/4-i,a=route[i],b=route[i+1];
 return{x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,h:a.h+(b.h-a.h)*u}}
function place3(s,lat,y){const f=frame(s);return V(f.x+Math.cos(f.h)*lat,y,f.z+Math.sin(f.h)*lat)}
function ribbon(s0,s1,cols,mat,vlen){
 const pos=[],uv=[],idx=[],rows=Math.round((s1-s0)/4)+1,n=cols.length;
 for(let r=0;r<rows;r++){const s=s0+r*4;for(const c of cols){const p=place3(s,c[0],c[1](s));pos.push(p.x,p.y,p.z);uv.push(c[2],s/vlen)}}
 for(let r=0;r<rows-1;r++)for(let i=0;i<n-1;i++){const a=r*n+i,b=a+1,c=a+n,d=c+1;idx.push(a,b,c,b,d,c)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.receiveShadow=true;return m;
}
const lampGlow=new THREE.SpriteMaterial({map:glowTex('rgba(255,214,140,1)','rgba(255,170,60,0)'),blending:THREE.AdditiveBlending,depthWrite:false});
const poleGeo=new THREE.CylinderGeometry(.08,.12,5,6),armGeo=new THREE.BoxGeometry(1.2,.1,.1),poleMat=std({color:lin(0x1d2433),metalness:.7,roughness:.4});
// ---------- yo‘l bo‘yi: uychalar, butalar, belgilar, tomoshabinlar, tuman ----------
const tex=(map,o)=>std({map,roughness:.85,metalness:0,side:THREE.DoubleSide,...o});
const logs=canvasTex(128,128,g=>{for(let y=0;y<128;y+=16){g.fillStyle=`hsl(22,38%,${18+Math.random()*9}%)`;g.fillRect(0,y,128,14);g.fillStyle='#160d07';g.fillRect(0,y+14,128,2)}});
const woodM=tex(logs),roofM=std({color:lin(0xe9eef8),roughness:.9}),winM=new THREE.MeshBasicMaterial({color:lin(0xffc56a)});
const gableG=new THREE.ExtrudeGeometry(new THREE.Shape([[-2.3,0],[2.3,0],[0,1.65]].map(q=>new THREE.Vector2(...q))),{depth:6,bevelEnabled:false});gableG.translate(0,0,-3);
const smokeM=new THREE.SpriteMaterial({map:soft,color:0x9a94a0,transparent:true,opacity:.28,depthWrite:false});
const mistM=new THREE.SpriteMaterial({map:soft,color:0xb3a3b4,transparent:true,opacity:.2,depthWrite:false});
const twig=canvasTex(128,128,g=>{g.strokeStyle='#4a3524';const b=(x,y,a,l,w)=>{const X=x+Math.cos(a)*l,Y=y-Math.sin(a)*l;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();if(w>1.2)for(let i=0;i<3;i++)b(X,Y,a+(Math.random()-.5)*1.5,l*.7,w*.65)};for(let i=0;i<4;i++)b(64,128,1+i*.38,34,5)});
const bushM=tex(twig,{alphaTest:.35}),planeG=new THREE.PlaneGeometry(1,1);
bushM.onBeforeCompile=translucent;
const board=(t,bg,fg,size)=>new THREE.MeshBasicMaterial({color:0xcccccc,map:canvasTex(256,128,g=>{g.fillStyle=bg;g.fillRect(0,0,256,128);g.fillStyle=fg;g.font=`700 ${size}px system-ui`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,128,68)})});
const chevR=board('❯❯❯','#b3121a','#fff',96),chevL=board('❮❮❮','#b3121a','#fff',96),signs={};
const bodyG=new THREE.CylinderGeometry(.19,.27,1.15,8),headG=new THREE.SphereGeometry(.17,10,8),manM=std({roughness:.8});
const cabin=s0=>({e:rnd(s0+.7)<.5?-1:1,s:s0+62});
function scenery(g,s0,s1){
 const put=(geo,m,x,y,z,to)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);to.add(o);return o};
 const at=(o,s,lat,y)=>{o.position.copy(place3(s,lat,y));o.rotation.y=-frame(s).h;g.add(o);return o};
 if(TH===0&&Math.round((s0+40)/120)%2){const c=cabin(s0);chalet(g,c.s,c.e)}else if(TH===0){const{e,s:cs}=cabin(s0),h=new THREE.Group(),x=-e*2.32;
  put(new THREE.BoxGeometry(4.6,3,6),woodM,0,1.5,0,h).castShadow=true;put(gableG,woodM,0,3,0,h);
  for(const k of[-1,1])put(new THREE.BoxGeometry(3.1,.28,7),roofM,k*1.2,3.9,0,h).rotation.z=-k*.62;
  for(const z of[-1.8,1.8]){put(new THREE.BoxGeometry(.06,.9,1),winM,x,1.7,z,h);const l=new THREE.Sprite(lampGlow);l.position.set(x*1.1,1.7,z);l.scale.set(2.4,2.4,1);h.add(l)}
  put(new THREE.BoxGeometry(.08,2,1),poleMat,x,1,0,h);put(new THREE.BoxGeometry(.6,1.6,.6),poleMat,1.2,4.6,-1.6,h);
  at(h,cs,e*19,.25)}
 const bush=new THREE.InstancedMesh(planeG,bushM,60),d=new THREE.Object3D();
 for(let i=0;i<60;i++){const k=s0*7+i*13,e=i&2?1:-1,sc=.6+rnd(k)*.9;d.position.copy(place3(s0+(i>>2)*8+rnd(k+1)*6,e*(8.5+rnd(k+2)*2.5),sc*.45+.1));d.rotation.set(0,(i&1)*1.57+rnd(k-(i&1))*3,0);d.scale.setScalar(sc);d.updateMatrix();bush.setMatrixAt(i,d.matrix)}
 bush.frustumCulled=false;if(TH!==1)g.add(bush);

 for(let q=s0;q<s1;q+=16){const c=curve(q+20);if(Math.abs(c)>.0022&&q>0&&q<LEN){const o=new THREE.Mesh(planeG,c>0?chevR:chevL);o.scale.set(1.7,.85,1);at(o,q,c>0?-8.6:8.6,1.7)}}
 for(let q=500;q<LEN;q+=500)if(q>=s0&&q<s1){const o=new THREE.Mesh(planeG,signs[q]||(signs[q]=board(LEN-q+' m','#10233d','#fff',64)));o.scale.set(2.4,1.2,1);at(o,q,8.7,2)}
 const spots=[];for(let q=s0;q<s1;q+=phone?2.6:1.8)if((q>5&&q<60)||(q>LEN-70&&q<LEN+20))for(const e of[-1,1])if(rnd(q*e+.3)>.3)spots.push([q,e*(8.5+rnd(q+e)*1.4),.85+rnd(q*3+e)*.3]);
 const people=spots.map(([q,lat,k])=>({q,lat,k,walk:false,ph:rnd(q*7+lat)*6.28}));
 if(TH===1)for(let i=0;i<(phone?14:24);i++){const k=s0+i*9.7;people.push({q:s0+rnd(k)*120,lat:side(i)*(11.9+rnd(k+1)*1.5),k:.9+rnd(k+2)*.2,walk:true,dir:rnd(k+3)<.5?-1:1,sp:.8+rnd(k+4)*.8,ph:rnd(k+5)*6.28})}
 if(people.length)makePeople(g,people,s0,s1);
 if(TH===0){const snow=roofM;
  for(let i=0;i<3;i++){const e=side(i),q=s0+22+i*37;if(rnd(q)<.35)continue;const man=new THREE.Group(),put=(geo,m,y,z=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(0,y,z);o.castShadow=true;man.add(o);return o};
   put(ball(.55,0,0),snow,.5);put(ball(.38,0,0),snow,1.25);put(ball(.26,0,0),snow,1.82);put(new THREE.ConeGeometry(.05,.3,8),orangeNose,1.82,.34).rotation.x=Math.PI/2;put(cube,poleMat,2.03).scale.set(.34,.26,.34);
   man.position.copy(place3(q,e*9.4,.1));man.rotation.y=-frame(q).h-e*1.5708;g.add(man)}}
 if(TH===0)for(let i=0;i<6;i++){const k=s0+i*3.3,o=new THREE.Sprite(mistM);o.position.copy(place3(s0+i*20,(i&1?1:-1)*(15+rnd(k)*16),1.4));o.scale.set(24,6,1);g.add(o)}
}

// ---------- uch xil trassa: 0 o‘rmon, 1 shahar, 2 cho‘l ----------
let TH=0;try{TH=(+localStorage.getItem('qorliTrassa')||0)%3}catch(e){}
const asphalt=(base,line,edge)=>{const t=canvasTex(512,512,(g,w,h)=>{const X=m=>(m+6.8)/13.6*w;g.fillStyle=base;g.fillRect(0,0,w,h);
 for(let i=0;i<9000;i++){g.fillStyle=`rgba(${Math.random()<.5?'0,0,0':'190,190,190'},.14)`;g.fillRect(Math.random()*w,Math.random()*h,2,2)}
 g.fillStyle=line;for(const e of[-5.7,5.55])g.fillRect(X(e),0,6,h);for(const e of[-2,2])g.fillRect(X(e)-3,0,6,h/2);
 g.fillStyle=edge;g.fillRect(0,0,X(-6),h);g.fillRect(X(6),0,w,h)});t.wrapT=THREE.RepeatWrapping;return t};
const roads=[roadTex,asphalt('#25272e','#e9e9e2','#8a8d93'),asphalt('#4d423a','#e6c35a','#c78d4c')];
// binolar: 1 qavat = 3 m, deraza panjarasi bino o'lchamiga qarab takrorlanadi
const facadeTex=(kind,glow)=>{const t=canvasTex(512,512,g=>{const R=rnd;
 g.fillStyle=glow?'#000':['#31495c','#e9e6df','#cdb48c','#9a5a44'][kind];g.fillRect(0,0,512,512);
 for(let fl=0;fl<4;fl++)for(let col=0;col<4;col++){const x=col*128,y=fl*128,k=fl*4+col+kind*17,lit=R(k*3.3)>.68;
  if(kind===0){if(glow){if(lit){g.fillStyle='#8a7658';g.fillRect(x+4,y+10,120,100)}continue}
   const q=g.createLinearGradient(x,y,x+90,y+128);q.addColorStop(0,`hsl(207,42%,${46+R(k)*16}%)`);q.addColorStop(1,`hsl(214,38%,${22+R(k+1)*10}%)`);g.fillStyle=q;g.fillRect(x+3,y+3,122,108);
   g.fillStyle='#1b242d';g.fillRect(x,y+112,128,16);g.fillStyle='#aab6c0';g.fillRect(x,y,3,128);g.fillRect(x+63,y+3,2,108);continue}
  const wx=x+(kind===1?16:30),ww=kind===1?96:68,wy=y+24,wh=kind===1?82:76;
  if(glow){if(lit){g.fillStyle='#ffd08a';g.fillRect(wx+4,wy+4,ww-8,wh-8)}continue}
  g.fillStyle=kind===3?'#d9d2c4':'#8d8a82';g.beginPath();if(kind===2){g.arc(wx+ww/2,wy+20,ww/2+5,Math.PI,0);g.rect(wx-5,wy+20,ww+10,wh-14)}else g.rect(wx-5,wy-5,ww+10,wh+10);g.fill();
  const q=g.createLinearGradient(wx,wy,wx+ww,wy+wh);q.addColorStop(0,'#8fb0c8');q.addColorStop(.5,'#3c556b');q.addColorStop(1,'#1d2a38');g.fillStyle=q;
  g.beginPath();if(kind===2){g.arc(wx+ww/2,wy+20,ww/2,Math.PI,0);g.rect(wx,wy+20,ww,wh-24)}else g.rect(wx,wy,ww,wh);g.fill();
  g.fillStyle='#e5e2da';g.fillRect(wx+ww/2-2,wy,3,wh);g.fillRect(wx,wy+wh*.38,ww,3);
  if(R(k+5)>.6){g.fillStyle='rgba(236,224,200,.75)';g.fillRect(wx+2,wy+4,ww*.3,wh-8)}
  g.fillStyle='rgba(0,0,0,.28)';g.fillRect(wx-8,wy+wh+5,ww+16,7)}
 if(!glow&&kind){for(let i=0;i<5000;i++){g.fillStyle=R(i)<.5?'rgba(0,0,0,.07)':'rgba(255,255,255,.07)';g.fillRect(R(i+.3)*512,R(i+.7)*512,3,3)}
  if(kind===3)for(let y=0;y<512;y+=12){g.fillStyle='rgba(40,20,10,.18)';g.fillRect(0,y,512,1)}
  if(kind===2){g.fillStyle='#127f8d';for(let x=8;x<512;x+=32){g.beginPath();g.moveTo(x,2);g.lineTo(x+10,11);g.lineTo(x,20);g.lineTo(x-10,11);g.fill()}}}
});t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
const facades=[0,1,2,3].map(k=>std({map:facadeTex(k,false),emissiveMap:facadeTex(k,true),emissive:0xffffff,emissiveIntensity:.55,roughness:k?.82:.1,metalness:k?0:.75,envMapIntensity:k?.7:1.6}));
// [en, balandlik, chuqurlik]
const SIZES=[[8,15,8],[10,24,8],[9,36,9]];
const blockGeo=SIZES.map(([W,H,D])=>{const g=new THREE.BoxGeometry(W,H,D),uv=g.attributes.uv,dim=[[D,H],[D,H],[W,D],[W,D],[W,H],[W,H]];
 for(let i=0;i<uv.count;i++){const f=i/4|0;if(f===2||f===3)uv.setXY(i,.01,.01);else uv.setXY(i,uv.getX(i)*Math.max(1,Math.round(dim[f][0]/2.4))/4,uv.getY(i)*Math.round(dim[f][1]/3)/4)}
 g.translate(0,H/2,0);return g});
const roofEdgeM=std({color:lin(0x6d6a66),roughness:.9}),acM=std({color:lin(0xb9bec4),roughness:.5,metalness:.5}),slabM=std({color:lin(0xd8d5ce),roughness:.8}),railG2=std({color:lin(0x4a5a68),roughness:.15,metalness:.8});
// diqqatga sazovor joylar: Chorsu gumbazi va egri peshtoqli mehmonxona
const land=s0=>{const n=Math.round((s0+40)/120);return n%2?null:{e:n%4?1:-1,s:s0+60,hotel:n%4===0}};
const taken=(s0,e,q)=>{const L=land(s0);return L&&e===L.e&&Math.abs(q-L.s)<24};
const domeM=std({roughness:.35,metalness:.2,map:canvasTex(512,128,g=>{g.fillStyle='#1598a8';g.fillRect(0,0,512,128);for(let x=0;x<512;x+=16){g.fillStyle='#0d6f80';g.fillRect(x,0,4,128)}g.fillStyle='#e9e2cf';g.fillRect(0,110,512,7)})});
const arcM=std({roughness:.8,metalness:0,map:canvasTex(512,128,g=>{g.fillStyle='#e8dfcd';g.fillRect(0,0,512,128);g.fillStyle='#31506e';for(let x=10;x<512;x+=42){g.beginPath();g.arc(x+13,56,13,Math.PI,0);g.rect(x,56,26,72);g.fill()}g.fillStyle='#0f8f9c';g.fillRect(0,8,512,16)})});
const drumG=new THREE.CylinderGeometry(9,9,6,32,1,true),domeG=new THREE.SphereGeometry(9,32,16,0,6.2832,0,1.5708);
const hotelG=new THREE.CylinderGeometry(30,30,30,32,1,true,-.62,1.24);const hotelM=facades[1].clone();hotelM.side=THREE.DoubleSide;
function landmark(g,s0){const L=land(s0);if(!L)return;const o=new THREE.Group(),put=(geo,m,x,y)=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,0);o.add(q);return q};
 if(L.hotel){put(hotelG,hotelM,L.e*30,15).rotation.y=-L.e*1.5708}
 else{put(drumG,arcM,0,3);put(domeG,domeM,0,6).scale.y=.8;put(cube,domeM,0,13).scale.set(.5,2,.5)}
 o.position.copy(place3(L.s,L.e*(L.hotel?18:25),0));o.rotation.y=-frame(L.s).h;g.add(o)}
const cube=new THREE.BoxGeometry(1,1,1);cube.translate(0,.5,0);
function city(g,s0,s1){const list=[];
 for(let row=0;row<2;row++)for(const e of[-1,1])for(let i=0;i<(row?8:11);i++){const k=s0*3.1+i*7.3+row*101+e*13,q=s0+i*(row?15:11)+5;if(!row&&taken(s0,e,q))continue;
  const sz=row?1+(rnd(k)*2|0):rnd(k)*2.4|0,f=row&&rnd(k+1)<.5?0:rnd(k+2)*4|0;list.push({sz,f,q,e,lat:e*(row?31+rnd(k+4)*5:14+SIZES[sz][2]/2),k,row})}
 for(let sz=0;sz<3;sz++)for(let f=0;f<4;f++){const L=list.filter(o=>o.sz===sz&&o.f===f);if(!L.length)continue;
  inst(g,blockGeo[sz],facades[f],L.length,(d,i)=>lay(d,L[i].q,L[i].lat,0))}
 // tom chetlari va ventilyatsiya
 inst(g,cube,roofEdgeM,list.length,(d,i)=>{const o=list[i],[W,H,D]=SIZES[o.sz];lay(d,o.q,o.lat,H);d.scale.set(W+.4,.5,D+.4)});
 inst(g,cube,acM,list.length*2,(d,i)=>{const o=list[i>>1],H=SIZES[o.sz][1];lay(d,o.q+(i&1?2:-2),o.lat+rnd(o.k+i)*3-1.5,H+.5);d.scale.set(1.4,.8+rnd(o.k+i*3),1.4)});
 // balkonlar
 const bal=[];for(const o of list)if(!o.row&&(o.f===1||o.f===3)){const H=SIZES[o.sz][1];for(let y=6;y<Math.min(H-1,22);y+=3)for(const dz of[-2.2,2.2])bal.push({q:o.q+dz,lat:o.e*13.65,y})}
 if(bal.length){inst(g,cube,slabM,bal.length,(d,i)=>{const o=bal[i];lay(d,o.q,o.lat,o.y);d.scale.set(.9,.14,2.6)});
  inst(g,cube,railG2,bal.length,(d,i)=>{const o=bal[i];lay(d,o.q,o.lat-Math.sign(o.lat)*.42,o.y+.14);d.scale.set(.05,.85,2.6)})}
 // piyodalar o'tish joyi va svetofor
 inst(g,cube,whiteM,11,(d,i)=>{lay(d,s0+60,-5.2+i*1.04,.005);d.scale.set(.55,.012,3.4)},false);
 for(const e of[-1,1]){const t=new THREE.Group();const put=(geo,m,x,y,z,sx=1,sy=1,sz=1)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);t.add(o)};
  put(cube,darkM,0,0,0,.14,4.2,.14);put(cube,darkM,0,4.2,0,.45,1.3,.4);[0xff3b30,0xffcc00,0x34c759].forEach((c,i)=>put(ball(.13,0,0),i===2?greenM:offM,0,5.2-i*.4,.22));
  t.position.copy(place3(s0+63,e*8.6,0));t.rotation.y=-frame(s0+63).h;g.add(t)}
}
const greenM=new THREE.MeshBasicMaterial({color:0x2dff77,toneMapped:false}),offM=std({color:lin(0x331c10),roughness:.4});
const cactusM=std({color:lin(0x3f7a3a),roughness:.85,metalness:0});
const ribs=q=>{const p=q.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),k=1+.11*Math.cos(Math.atan2(z,x)*10);p.setX(i,x*k);p.setZ(i,z*k)}q.computeVertexNormals();return q};
const cyl=(r,h,x,y,flat)=>{const q=ribs(new THREE.CylinderGeometry(r,r,h,40));if(flat)q.rotateZ(Math.PI/2);q.translate(x,y,0);return q},ball=(r,x,y)=>{const q=new THREE.SphereGeometry(r,20,10);q.translate(x,y,0);return q};
const cactusG=[cyl(.34,4,0,2),ball(.34,0,4),cyl(.2,.8,.6,1.8,true),cyl(.2,1.3,1,2.45),ball(.2,1,3.1),cyl(.18,.7,-.55,2.5,true),cyl(.18,.9,-.9,2.95),ball(.18,-.9,3.4)];
function cacti(g,s0,s1){const d=new THREE.Object3D();cactusG.forEach(geo=>{const m=new THREE.InstancedMesh(geo,cactusM,22);
 for(let i=0;i<22;i++){const k=s0*2+i*11.3,e=i&1?1:-1,q=s0+i*5.5;d.position.copy(place3(q,e*(10.5+rnd(k)**2*22),-.05));d.rotation.set(0,rnd(k+1)*6.28,0);d.scale.setScalar(.55+rnd(k+2)*.8);d.updateMatrix();m.setMatrixAt(i,d.matrix)}
 m.frustumCulled=false;m.castShadow=true;g.add(m)})}
const skyTex=stops=>{const t=canvasTex(16,256,g=>{const q=g.createLinearGradient(0,0,0,256);for(const[a,c]of stops)q.addColorStop(a,c);g.fillStyle=q;g.fillRect(0,0,16,256)});t.mapping=THREE.EquirectangularReflectionMapping;return t};
let base;const skies=[];
// ---------- qo‘shimcha detallar ----------
const inst=(g,geo,mat,n,fn,shadow)=>{const m=new THREE.InstancedMesh(geo,mat,n),d=new THREE.Object3D(),c=new THREE.Color();
 for(let i=0;i<n;i++){d.rotation.set(0,0,0);d.scale.setScalar(1);const col=fn(d,i);d.updateMatrix();m.setMatrixAt(i,d.matrix);if(col!==undefined)m.setColorAt(i,c.copy(lin(col)))}
 m.frustumCulled=false;m.castShadow=!!shadow;g.add(m);return m};
const lay=(d,q,lat,y,ry=0)=>{d.position.copy(place3(q,lat,y));d.rotation.y=ry-frame(q).h};
const side=i=>i&1?1:-1,flatM=(c,r=.7,m=0)=>std({color:lin(c),roughness:r,metalness:m});
const moved=(geo,x,y,z)=>{geo.translate(x,y,z);return geo};
const paveM=std({map:canvasTex(256,256,g=>{g.fillStyle='#777a80';g.fillRect(0,0,256,256);for(let y=0;y<256;y+=32)for(let x=0;x<256;x+=32){g.fillStyle=`hsl(220,5%,${38+Math.random()*18}%)`;g.fillRect(x+1,y+1,30,30)}}),roughness:.55,metalness:0,side:THREE.DoubleSide});
paveM.map.wrapS=paveM.map.wrapT=THREE.RepeatWrapping;
const shopM=new THREE.MeshBasicMaterial({color:0xc8c8c8,side:THREE.DoubleSide,map:canvasTex(512,256,g=>{g.fillStyle='#22242a';g.fillRect(0,0,512,256);
 ['NON','DORIXONA','CHOYXONA','KITOBLAR'].forEach((t,i)=>{const x=i*128;g.fillStyle=['#9c2f22','#1e6b45','#8a5a12','#27477d'][i];g.fillRect(x+4,20,120,54);g.fillStyle='#fff';g.font='700 21px system-ui';g.textAlign='center';g.fillText(t,x+64,55);
  const q=g.createLinearGradient(0,90,0,250);q.addColorStop(0,'#ffe3ac');q.addColorStop(1,'#7a5530');g.fillStyle=q;g.fillRect(x+10,92,108,156);g.fillStyle='#2a2b30';for(const k of[10,46,82,116])g.fillRect(x+k,92,3,156);g.fillRect(x+10,190,108,4)})})});
const carShape=new THREE.Shape([[-2.1,.35],[2.1,.35],[2.15,.85],[1.3,.97],[.7,1.45],[-.8,1.45],[-1.45,1],[-2.1,.85]].map(q=>new THREE.Vector2(...q)));
const parkG=new THREE.ExtrudeGeometry(carShape,{depth:1.6,bevelEnabled:true,bevelSize:.08,bevelThickness:.1,bevelSegments:2});parkG.rotateY(Math.PI/2);parkG.translate(-.8,0,0);
const parkGlass=moved(new THREE.BoxGeometry(1.86,.34,1.25),0,1.2,0),parkM=flatM(0xffffff,.22,.6),darkM=flatM(0x0c0e12,.2,.5);
const wheels4=[[-.85,-1.35],[.85,-1.35],[-.85,1.35],[.85,1.35]].map(([x,z])=>{const q=new THREE.CylinderGeometry(.36,.36,.24,16);q.rotateZ(Math.PI/2);return moved(q,x,.36,z)});
const leafTex=canvasTex(256,256,g=>{for(let i=0;i<340;i++){const a=Math.random()*7,r=Math.sqrt(Math.random())*115;g.fillStyle=`hsl(${75+Math.random()*50},${35+Math.random()*25}%,${16+Math.random()*25}%)`;g.beginPath();g.ellipse(128+Math.cos(a)*r,128+Math.sin(a)*r,11,6,Math.random()*3,0,7);g.fill()}});
const crownG=(()=>{const pos=[],uv=[],nor=[],idx=[];for(let i=0;i<70;i++){const a=rnd(i+.1)*6.28,y=rnd(i+.2)*2-1,r=Math.sqrt(1-y*y),n=[r*Math.cos(a),y,r*Math.sin(a)],c=[n[0]*1.7,4+y*1.5,n[2]*1.7],t=a+1.57+rnd(i)*1.5,u=[Math.cos(t)*.75,(rnd(i+.3)-.5),Math.sin(t)*.75],b=pos.length/3;
 for(const[p,q]of[[-1,-1],[1,-1],[1,1],[-1,1]]){pos.push(c[0]+u[0]*p,c[1]+u[1]*p+q*.7,c[2]+u[2]*p);uv.push((p+1)/2,(q+1)/2);nor.push(...n)}idx.push(b,b+1,b+2,b,b+2,b+3,b,b+2,b+1,b,b+3,b+2)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setIndex(idx);return g})();
const crownM=std({map:leafTex,alphaTest:.4,roughness:.85,metalness:0});crownM.onBeforeCompile=translucent;
const trunkG=moved(new THREE.CylinderGeometry(.13,.2,3.2,8),0,1.6,0);
const grassM=std({alphaTest:.35,roughness:1,metalness:0,side:THREE.DoubleSide,map:canvasTex(128,128,g=>{for(let i=0;i<90;i++){const x=34+Math.random()*60;g.strokeStyle=`hsl(${34+Math.random()*16},${35+Math.random()*25}%,${30+Math.random()*30}%)`;g.lineWidth=2;g.beginPath();g.moveTo(x,128);g.quadraticCurveTo(x+(x-64)*.3,70,x+(x-64)*(.6+Math.random()),18+Math.random()*60);g.stroke()}})});
const logG=new THREE.CylinderGeometry(.3,.34,3.4,10);logG.rotateZ(Math.PI/2);
const stumpG=moved(new THREE.CylinderGeometry(.36,.45,.8,10),0,.4,0),capG=moved(new THREE.CylinderGeometry(.34,.38,.16,10),0,.86,0),capM=flatM(0xe9eef8,.9);
const ads=[board('QORLI CUP','#8c1020','#fff',40),board('ISSIQ CHOY','#0f5136','#ffe9a8',38),board('NITRO +','#10233d','#7fe3ff',48)];
const poleG=moved(new THREE.BoxGeometry(.2,7,.2),0,3.5,0),barG=moved(new THREE.BoxGeometry(1.6,.12,.12),0,6.6,0),wireG=new THREE.BoxGeometry(.025,.025,1),woodPole=flatM(0x5a4130,.9);
const flagM=new THREE.MeshBasicMaterial({color:0xd0d0d0,side:THREE.DoubleSide,map:canvasTex(256,128,g=>{for(const[c,y,h]of[['#0099b5',0,41],['#ce1126',41,3],['#fff',44,40],['#ce1126',84,3],['#1eb53a',87,41]]){g.fillStyle=c;g.fillRect(0,y,256,h)}
 g.fillStyle='#fff';g.beginPath();g.arc(28,20,13,0,7);g.fill();g.fillStyle='#0099b5';g.beginPath();g.arc(34,20,12,0,7);g.fill();g.fillStyle='#fff';[3,4,5].forEach((n,r)=>{for(let i=0;i<n;i++){g.beginPath();g.arc(98-i*11,9+r*11,2.6,0,7);g.fill()}})})});
flagM.onBeforeCompile=h=>{h.uniforms.windT=windT;h.vertexShader='uniform float windT;\n'+h.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{float a=position.x+.5;transformed.z+=sin(a*7.-windT*7.)*.14*a;transformed.y+=sin(a*5.-windT*5.)*.05*a;}')};
const streets=['Amir Temur shoh ko‘chasi','Navoiy ko‘chasi','Chorsu maydoni','Yunusobod','Chilonzor','Shota Rustaveli ko‘chasi'].map(t=>board(t,'#0d4f9e','#fff',t.length>16?19:28));
const waterM=std({color:lin(0x1c5566),roughness:.08,metalness:.5,side:THREE.DoubleSide}),curbM=flatM(0xd5d2c8,.8),whiteM=flatM(0xf2f0e8,.9);
const limeG=moved(new THREE.CylinderGeometry(.19,.22,1.2,8),0,.6,0);
const vanG=new THREE.ExtrudeGeometry(new THREE.Shape([[-1.9,.4],[1.9,.4],[1.9,1.1],[1.5,1.9],[-1.85,1.9],[-1.9,1.1]].map(q=>new THREE.Vector2(...q))),{depth:1.55,bevelEnabled:true,bevelSize:.08,bevelThickness:.1,bevelSegments:2});vanG.rotateY(Math.PI/2);vanG.translate(-.775,0,0);
const vanGlass=moved(new THREE.BoxGeometry(1.84,.42,2.5),0,1.45,.2);
function tashkent(g,s0,s1){
 for(const e of[-1,1])for(const[a,b,y,mat]of[[10.2,10.36,.24,curbM],[10.36,10.84,.19,waterM],[10.84,11,.24,curbM]]){const cols=[[e*a,()=>y,0],[e*b,()=>y,1]];if(e<0)cols.reverse();const m=ribbon(s0,s1,cols,mat,4);m.userData.own=1;g.add(m)}
 const n=Math.round((s0+40)/120);
 const sign=new THREE.Mesh(planeG,streets[n%streets.length]);sign.position.copy(place3(s0+30,8.4,3.1));sign.rotation.y=-frame(s0+30).h;sign.scale.set(3.6,1.1,1);g.add(sign);
 inst(g,trunkG,poleMat,1,d=>lay(d,s0+30,8.4,0));
 inst(g,poleG,whiteM,6,(d,i)=>lay(d,s0+100+(i>>1)*4,side(i)*8.5,0));
 inst(g,flagG,flagM,6,(d,i)=>{lay(d,s0+100+(i>>1)*4,side(i)*8.5+1.05,6.3);d.scale.set(2,1.1,1)});
 landmark(g,s0);
}
function extras(g,s0,s1){
 const k=(i,n=0)=>rnd(s0*1.7+i*13.1+n);
 {const o=new THREE.Mesh(planeG,ads[Math.abs(s0/120|0)%3]),e=side(s0/120|0);o.position.copy(place3(s0+70,e*9.6,3.6));o.rotation.y=-frame(s0+70).h-e*.35;o.scale.set(4.4,2.2,1);g.add(o);
  const l=new THREE.Mesh(trunkG,poleMat);l.position.copy(place3(s0+70,e*9.6,0));l.scale.set(1,.8,1);g.add(l)}
 if(TH===1){
  for(const e of[-1,1]){const cols=[[e*10.4,()=>.17,0],[e*14,()=>.17,1]];if(e<0)cols.reverse();const m=ribbon(s0,s1,cols,paveM,4);m.userData.own=1;g.add(m)}
  inst(g,planeG,shopM,60,(d,n)=>{const e=side(n),q=s0+(n>>2)*8+rnd(s0+n*5.7)*4;if(n%4>1||taken(s0,e,q)){d.scale.setScalar(0);return}lay(d,q,e*13.9,1.8,-e*1.571);d.scale.set(7,3.6,1)});
  const cars=(d,i)=>{const e=side(i);lay(d,s0+(i>>1)*15+k(i)*6,e*9.2,0,e<0?3.1416:0);if(k(i,2)<.3)d.scale.setScalar(0)};
  tashkent(g,s0,s1);
  for(const[body,pane,van]of[[parkG,parkGlass,0],[vanG,vanGlass,1]]){const only=(d,i)=>{cars(d,i);if((i%3===0?1:0)!==van)d.scale.setScalar(0)};
   inst(g,body,parkM,16,(d,i)=>{only(d,i);return[0xf4f5f7,0xf4f5f7,0xc9cdd3,0x15171c,0xf4f5f7][k(i,3)*5|0]},true);inst(g,pane,darkM,16,only)}for(const w of wheels4)inst(g,w,darkM,16,cars);
  const tree=(d,i)=>{lay(d,s0+(i>>1)*15+9,side(i)*11.3,.1,k(i)*6);d.scale.setScalar(.8+k(i,4)*.4)};
  inst(g,trunkG,woodPole,16,tree,true);inst(g,crownG,crownM,16,(d,i)=>{tree(d,i);d.scale.multiplyScalar(1.3)},true);inst(g,limeG,whiteM,16,tree);
  inst(g,cube,darkM,14,(d,i)=>{const e=side(i);lay(d,s0+i*8,e*(35+k(i)*3),9+rnd(s0+i*9)*20);d.scale.set(2,1.5+k(i,5)*3,2)})}
 else{
  inst(g,planeG,grassM,160,(d,i)=>{const n=i>>1,sc=.35+k(n)*.6;lay(d,s0+n*1.5+k(n,1)*2,side(n)*(8.3+k(n,2)**2*9),sc*.45+(TH?0:.1),(i&1)*1.571+k(n,3)*3);d.scale.set(sc*1.2,sc,1)});
  if(TH===0){const log=(d,i)=>lay(d,s0+i*30+k(i)*9,side(i)*(9.6+k(i,1)*2),.35,k(i,2)*6);inst(g,logG,woodM,4,log,true);
   const st=(d,i)=>{lay(d,s0+i*13+k(i,6)*5,side(i+1)*(9+k(i,7)*3),0);d.scale.setScalar(.6+k(i,8)*.6)};inst(g,stumpG,woodM,9,st,true);inst(g,capG,capM,9,st)}
  else{inst(g,rockGeo,rockMat,7,(d,i)=>{lay(d,s0+i*17+k(i)*8,side(i)*(26+k(i,1)*24),.5,k(i,2)*6);d.scale.set(3+k(i,3)*5,3+k(i,4)*9,3+k(i,5)*5)},true);
   const at=i=>place3(s0+i*30,-10,0),pole=(d,i)=>lay(d,s0+i*30,-10,0);inst(g,poleG,woodPole,4,pole,true);inst(g,barG,woodPole,4,pole);
   inst(g,wireG,darkM,8,(d,i)=>{const a=at(i>>1),b=at((i>>1)+1),h=frame(s0+(i>>1)*30).h,x=side(i)*.7;a.y=b.y=6.65;a.x+=Math.cos(h)*x;b.x+=Math.cos(h)*x;a.z+=Math.sin(h)*x;b.z+=Math.sin(h)*x;d.position.copy(a).add(b).multiplyScalar(.5);d.lookAt(b);d.scale.z=a.distanceTo(b)})}
 }
}

// ---------- qimirlaydigan odamlar ----------
const orangeNose=std({color:lin(0xff7a1a),roughness:.7});
const limb=(r1,r2,h)=>moved(new THREE.CylinderGeometry(r1,r2,h,8),0,-h/2,0);
const torsoG=moved(new THREE.CylinderGeometry(.23,.18,.66,10),0,1.18,0);torsoG.scale(1,1,.68);
const skullG=moved(new THREE.SphereGeometry(.145,14,10),0,1.68,0),hatG=moved(new THREE.SphereGeometry(.158,14,8,0,6.2832,0,1.7),0,1.7,0),
 legG=limb(.1,.065,.86),armG2=limb(.075,.05,.66),cloth=std({roughness:.9}),skinM=std({roughness:.65});
const COATS=[0x8c1c22,0x1b3f7a,0x2e5d43,0x1c1f26,0xc58a12,0x6b3f73,0xd7d9de,0x34606e],PANTS=[0x1a1d24,0x2b3446,0x3d352c],SKINS=[0xc99373,0xe0b296,0x8d5f45];
// [geometriya, material, rang to'plami]
const PARTS=[[torsoG,cloth,COATS],[skullG,skinM,SKINS],[hatG,cloth,PANTS],[legG,cloth,PANTS],[legG,cloth,PANTS],[armG2,cloth,COATS],[armG2,cloth,COATS]];
const PM=new THREE.Matrix4(),LM=new THREE.Matrix4(),PQ=new THREE.Quaternion(),LQ=new THREE.Quaternion(),PE=new THREE.Euler(),PV=new THREE.Vector3(),PS=new THREE.Vector3(),ONE=new THREE.Vector3(1,1,1),LV=new THREE.Vector3();
function makePeople(g,list,s0,s1){const meshes=PARTS.map(([geo,mat,pal],k)=>{const m=new THREE.InstancedMesh(geo,mat,list.length);list.forEach((p,i)=>m.setColorAt(i,lin(pal[((i*7+(k>4?0:k>2?3:k))+(p.q|0))%pal.length])));m.frustumCulled=false;m.castShadow=!phone;g.add(m);return m});
 g.userData.people={list,meshes,s0};posePeople(g.userData.people,0)}
function posePeople(c,t){const{list,meshes,s0}=c;
 for(let i=0;i<list.length;i++){const p=list[i];let q=p.q,yaw,y=TH===1&&p.walk?.17:.1,swing=0,aL=0,aR=0,lean=0;
  if(p.walk){q=s0+((((p.q-s0+p.dir*p.sp*t)%120)+120)%120);swing=Math.sin(t*p.sp*5+p.ph)*.55;aL=-swing*.8;aR=swing*.8;y+=Math.abs(Math.cos(t*p.sp*5+p.ph))*.04;yaw=-frame(q).h+(p.dir>0?Math.PI:0)}
  else{const w=Math.sin(t*6+p.ph),cheer=Math.sin(t*.7+p.ph*2)>-.3;yaw=-frame(q).h+(p.lat>0?Math.PI/2:-Math.PI/2);lean=Math.sin(t*1.7+p.ph)*.05;
   aL=cheer?2.75+w*.3:Math.sin(t+p.ph)*.1;aR=cheer&&p.ph>2?2.75-w*.3:-aL*.1;if(cheer&&p.ph>4)y+=Math.max(0,w)*.14}
  PV.copy(place3(q,p.lat,y));PQ.setFromEuler(PE.set(0,yaw,lean));PS.setScalar(p.k);PM.compose(PV,PQ,PS);
  meshes.forEach((m,k)=>{let x=0,yy=0,rx=0,rz=0;if(k===3||k===4){x=k===3?-.11:.11;yy=.88;rx=k===3?swing:-swing}if(k>4){x=k===5?-.29:.29;yy=1.46;const a=k===5?aL:aR;if(p.walk)rx=a;else rz=(k===5?-1:1)*(a+.08)}
   LM.compose(LV.set(x,yy,0),LQ.setFromEuler(PE.set(rx,0,rz)),ONE);LM.premultiply(PM);m.setMatrixAt(i,LM)})}
 for(const m of meshes)m.instanceMatrix.needsUpdate=true}
// qushlar va vertolyot
const birds=[],wingG=new THREE.BufferGeometry();wingG.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-.28,1.3,0,.05,0,0,.22],3));
const birdM=new THREE.MeshBasicMaterial({color:0x10141c,side:THREE.DoubleSide});
for(let i=0;i<14;i++){const b=new THREE.Group(),l=new THREE.Mesh(wingG,birdM),r=new THREE.Mesh(wingG,birdM);r.scale.x=-1;b.add(l,r);b.scale.setScalar(.55+rnd(i)*.3);scene.add(b);birds.push({b,l,r,i})}
const heli=new THREE.Group(),rotor=new THREE.Group();{const hm=std({color:lin(0xc9cfd8),roughness:.3,metalness:.7}),put=(g,m,x,y,z,sx=1,sy=1,sz=1,to=heli)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);to.add(o)};
 put(new THREE.SphereGeometry(1,16,12),hm,0,0,0,1,1,1.8);put(cube,hm,0,-.1,3,.25,.3,3);put(cube,hm,0,.1,4.3,.1,1.1,.5);put(cube,poleMat,0,.9,0,.15,.4,.15);
 put(cube,poleMat,0,0,0,9,.04,.3,rotor);put(cube,poleMat,0,0,0,.3,.04,9,rotor);rotor.position.y=1.35;heli.add(rotor)}heli.scale.setScalar(1.3);scene.add(heli);
function life(t){
 for(const c of chunks){const p=c.g.userData.people;if(p&&c.g.visible&&c.s0<P.z+(phone?110:190))posePeople(p,t)}
 const f=frame(P.z+95),fx=Math.sin(f.h),fz=-Math.cos(f.h);
 for(const{b,l,r,i}of birds){const a=t*.18+i*.09,rad=26+(i%5)*3;b.position.set(f.x+Math.cos(a)*rad+(i%4)*2,19+(i%7)*1.3+Math.sin(t+i)*1.2,f.z+Math.sin(a)*rad);b.rotation.y=-a+Math.PI;const w=Math.sin(t*7+i*1.7)*.6;l.rotation.z=w;r.rotation.z=-w}
 heli.visible=TH===1;const a=t*.12;heli.position.set(f.x+fx*30+Math.cos(a)*40,42+Math.sin(t*.6),f.z+fz*30+Math.sin(a)*40);heli.rotation.y=-a;rotor.rotation.y=t*25}
// bayroqlar shamolda hilpiraydi
const flagG=new THREE.PlaneGeometry(1,1,16,4);

// ---------- zamonaviy zonalar va tabiat ----------
const spinners=(g,o,fn)=>(g.userData.anim||(g.userData.anim=[])).push({o,fn});
const part=(to,geo,mat,x,y,z,sx=1,sy=1,sz=1)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);to.add(o);return o};
const stand=(g,s,lat,y=0,ry=0)=>{const o=new THREE.Group();o.position.copy(place3(s,lat,y));o.rotation.y=ry-frame(s).h;g.add(o);return o};
const steelM=std({color:lin(0xcfd5dc),metalness:.8,roughness:.3}),turbM=std({color:lin(0xf1f3f5),roughness:.45}),
 panelGlass=std({color:lin(0x14325c),roughness:.08,metalness:.85,envMapIntensity:1.6}),warmM=new THREE.MeshBasicMaterial({color:lin(0xffc574)}),
 ledM=new THREE.MeshBasicMaterial({color:0xdff3ff,toneMapped:false}),woodDark=std({color:lin(0x3a2a20),roughness:.8}),
 redM=std({color:lin(0xc81e2b),roughness:.35,metalness:.4}),concreteM=std({color:lin(0x9a9c9e),roughness:.85});
const bladeG=(()=>{const g=new THREE.ExtrudeGeometry(new THREE.Shape([[-.35,0],[.75,3],[.12,13],[-.12,13],[-.35,2]].map(q=>new THREE.Vector2(...q))),{depth:.14,bevelEnabled:false});return g})();
function turbine(g,s,lat,sc){const o=stand(g,s,lat,0);o.scale.setScalar(sc);part(o,new THREE.CylinderGeometry(.28,.75,24,12),turbM,0,12,0);part(o,cube,turbM,0,23.5,-.3,.9,.9,2.4);
 const r=new THREE.Group();r.position.set(0,24,1.1);for(let i=0;i<3;i++){const b=new THREE.Mesh(bladeG,turbM);b.rotation.z=i*2.094;r.add(b)}part(r,ball(.5,0,0),turbM,0,0,.1);o.add(r);
 const p=rnd(s+lat)*6;spinners(g,r,t=>r.rotation.z=t*1.1+p)}
// shisha devorli zamonaviy tog' uyi
function chalet(g,s,e){const o=stand(g,s,e*19,.15,-e*Math.PI/2);
 const tri=new THREE.Shape([[-3.6,0],[3.6,0],[0,5.6]].map(q=>new THREE.Vector2(...q))),body=new THREE.ExtrudeGeometry(tri,{depth:6,bevelEnabled:false});body.translate(0,0,-3.4);
 part(o,body,woodDark,0,0,0);for(const k of[-1,1]){part(o,cube,darkM,k*1.83,2.75,-.4,.28,6.9,7).rotation.z=k*.572;const sn=part(o,cube,roofM,k*2.0,2.87,-.4,.2,6.5,6.8);sn.rotation.z=k*.572}
 const glass=new THREE.ShapeGeometry(new THREE.Shape([[-2.7,.35],[2.7,.35],[0,4.6]].map(q=>new THREE.Vector2(...q))));part(o,glass,warmM,0,0,2.63);
 for(const x of[-1.35,0,1.35])part(o,cube,darkM,x,.35,2.66,.07,x?2.1:4.3,.05);part(o,cube,darkM,0,2.05,2.66,3.4,.08,.05);
 part(o,cube,woodDark,0,0,3.5,8,.3,2);part(o,cube,panelGlass,0,.3,4.4,8,.9,.06)}
// harakatlanuvchi kanat yo'li
function skiLift(g,s0,e){const lat=e*19.5,H=14.5;
 for(const q of[s0+10,s0+70]){const o=stand(g,q,lat);part(o,new THREE.CylinderGeometry(.22,.34,H,8),steelM,0,H/2,0);part(o,cube,steelM,0,H,0,2.6,.22,.4)}
 for(const dx of[-1.1,1.1]){const p=[];for(let q=s0;q<=s0+120;q+=8)p.push(place3(q,lat+dx,H+.2));g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(p),new THREE.LineBasicMaterial({color:0x11151c})))}
 for(let i=0;i<4;i++){const car=new THREE.Group(),dx=i&1?1.1:-1.1,dir=i&1?-1:1;part(car,cube,darkM,0,-1.3,0,.08,1.5,.08);part(car,cube,redM,0,-2.9,0,1.3,1.6,1.8);part(car,cube,panelGlass,0,-2.35,0,1.34,.75,1.84);g.add(car);
  spinners(g,car,t=>{const q=s0+((((i*31+dir*t*5)%120)+120)%120);car.position.copy(place3(q,lat+dx,H+.2));car.rotation.set(0,-frame(q).h,Math.sin(t*1.4+i*2)*.05)})}}
// yo'l ustidagi elektron ko'rsatkich
const gantryTex=[['QORLI TRASSA  ▲  120','#06331f'],['TOSHKENT MARKAZI  ▲','#082a55'],['CHO‘L YO‘LI  ▲  TEZLIK','#4a2606']].map(([t,bg])=>new THREE.MeshBasicMaterial({toneMapped:false,map:canvasTex(1024,128,c=>{c.fillStyle=bg;c.fillRect(0,0,1024,128);c.strokeStyle='#e8f2ff';c.lineWidth=5;c.strokeRect(8,8,1008,112);c.fillStyle='#eaf6ff';c.font='700 62px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(t,512,68)})}));
function gantry(g,s){const o=stand(g,s,0);for(const x of[-8.4,8.4])part(o,new THREE.CylinderGeometry(.16,.22,6.8,8),steelM,x,3.4,0);
 for(const y of[6.2,6.8])part(o,cube,steelM,0,y,0,17,.12,.25);part(o,new THREE.PlaneGeometry(9,1.15),gantryTex[TH],0,5.85,.18);part(o,cube,ledM,0,5.18,.1,9,.06,.06)}
const birchTex=canvasTex(64,256,c=>{c.fillStyle='#e6e4de';c.fillRect(0,0,64,256);for(let i=0;i<90;i++){c.fillStyle='rgba(35,30,28,.8)';c.fillRect(Math.random()*64,Math.random()*256,6+Math.random()*18,1+Math.random()*4)}}),
 birchM=std({map:birchTex,roughness:.8}),birchG=moved(new THREE.CylinderGeometry(.06,.19,7,8),0,3.5,0);
const frondM=std({alphaTest:.35,roughness:.8,side:THREE.DoubleSide,map:canvasTex(256,64,c=>{c.strokeStyle='#5b6b25';c.lineWidth=4;c.beginPath();c.moveTo(0,32);c.lineTo(250,32);c.stroke();for(let x=8;x<245;x+=7)for(const e of[-1,1]){c.strokeStyle=`hsl(${80+Math.random()*30},45%,${22+Math.random()*18}%)`;c.lineWidth=3.5;c.beginPath();c.moveTo(x,32);c.lineTo(x+20,32+e*(30*(1-x/300)));c.stroke()}})});
frondM.onBeforeCompile=translucent;
const frondG=(()=>{const g=new THREE.PlaneGeometry(3.6,1.1,10,1);g.translate(1.8,0,0);g.rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setY(i,x*.55-x*x*.2)}g.computeVertexNormals();return g})();
const palmG=moved(new THREE.CylinderGeometry(.16,.3,6,8),0,3,0);
const adCanvas=document.createElement('canvas');adCanvas.width=512;adCanvas.height=256;const adTex=new THREE.CanvasTexture(adCanvas);adTex.encoding=THREE.sRGBEncoding;
const screenM=new THREE.MeshBasicMaterial({map:adTex,toneMapped:false});let adStep=-1;
function drawAd(t){const n=(t/3|0)%3;if(n===adStep)return;adStep=n;const c=adCanvas.getContext('2d'),q=c.createLinearGradient(0,0,512,256),[a,b,txt,sub]=[['#0b3d91','#19c3e6','QORLI CUP','7 RAQIB · 3 KM'],['#6a0f49','#ff6a3d','TOSHKENT','ZAMONAVIY SHAHAR'],['#0c4a34','#8fe36b','TURBO +','TEZLIKNI OSHIR']][n];
 q.addColorStop(0,a);q.addColorStop(1,b);c.fillStyle=q;c.fillRect(0,0,512,256);c.fillStyle='#fff';c.textAlign='center';c.font='italic 700 72px system-ui';c.fillText(txt,256,130);c.font='600 30px system-ui';c.fillText(sub,256,190);adTex.needsUpdate=true}
function modern(g,s0,s1){const n=Math.round((s0+40)/120),R=(i,k=0)=>rnd(s0*2.3+i*19.7+k);
 if(n%3===1)gantry(g,s0+90);
 if(TH!==1&&n%2===0)turbine(g,s0+40,side(n>>1)*(TH?48:44),TH?1.15:1);
 if(TH===0){
  if(n%3!==0)skiLift(g,s0,n%6<3?1:-1);
  const bl=(d,i)=>{lay(d,s0+i*7.5+R(i)*4,side(i)*(9+R(i,1)*2.5),0,R(i,2)*6);d.scale.setScalar(.65+R(i,3)*.5)};
  inst(g,birchG,birchM,14,bl,true);for(let k=0;k<3;k++)inst(g,planeG,bushM,14,(d,i)=>{bl(d,i);const sc=d.scale.x;d.position.y+=5.6*sc;d.rotation.y+=k*1.05;d.scale.set(3*sc,3.4*sc,1)});
  inst(g,rockGeo,roofM,26,(d,i)=>{lay(d,s0+i*4.6+R(i,4)*3,side(i)*(8.6+R(i,5)*13),-.1,R(i,6)*6);d.scale.set(.5+R(i,7)*1.4,.25+R(i,8)*.5,.5+R(i,9)*1.2)})}
 if(TH===1){
  for(const e of[-1,1]){const o=stand(g,s0+(e>0?84:26),e*12.9,.17,-e*Math.PI/2);
   part(o,cube,steelM,0,2.5,0,4.6,.14,1.9);part(o,cube,ledM,0,2.45,.9,4.4,.05,.06);for(const x of[-2.1,2.1])part(o,cube,steelM,x,0,-.75,.1,2.5,.1);part(o,cube,panelGlass,0,.5,-.8,4.2,1.8,.05);part(o,cube,woodDark,0,.45,-.35,3,.12,.5)}
  inst(g,cube,concreteM,16,(d,i)=>{lay(d,s0+(i>>1)*15+2,side(i)*11.35,.17);d.scale.set(.8,.55,2.2)},true);
  inst(g,ball(.42,0,0),grassM.userData.leaf||(grassM.userData.leaf=std({color:lin(0x2f6b2a),roughness:.9,flatShading:true})),48,(d,i)=>{const k=i/3|0;lay(d,s0+(k>>1)*15+2+(i%3-1)*.65,side(k)*11.35,.9);d.scale.setScalar(.8+R(i)*.4)});
  inst(g,poleG,steelM,6,(d,i)=>lay(d,s0+(i>>1)*40+4,side(i)*10.1,0),true);
  inst(g,cube,ledM,6,(d,i)=>{lay(d,s0+(i>>1)*40+4,side(i)*9.4,6.92);d.scale.set(1.5,.08,.35)});
  if(n%2){const e=side(n>>1),o=stand(g,s0+100,e*12,0,-e*.6);part(o,cube,darkM,0,0,0,.3,4,.3);part(o,cube,darkM,0,3.9,0,5.4,2.8,.25);part(o,new THREE.PlaneGeometry(5.1,2.55),screenM,0,5.3,.14)}}
 if(TH===2){
  const palm=(d,i)=>{lay(d,s0+50+(i%5)*5+R(i)*3,side(n)*(11+R(i,1)*9),0,R(i,2)*6);d.scale.setScalar(.8+R(i,3)*.45)};
  if(n%2){inst(g,palmG,woodPole,5,palm,true);inst(g,frondG,frondM,40,(d,i)=>{palm(d,i>>3);const sc=d.scale.x;d.position.y+=5.9*sc;d.rotation.y+=(i%8)*.785},true)}
  else{inst(g,cube,panelGlass,18,(d,i)=>{lay(d,s0+20+(i/3|0)*7,side(n>>1)*(14+(i%3)*4),1.1);d.rotation.z=-side(n>>1)*.55;d.scale.set(2.8,.08,5.5)},true);
   inst(g,cube,steelM,18,(d,i)=>{lay(d,s0+20+(i/3|0)*7,side(n>>1)*(14+(i%3)*4),0);d.scale.set(.14,1.1,.14)})}
  if(n%4===3){const e=side(n>>2),o=stand(g,s0+30,e*16,0,-e*Math.PI/2);part(o,cube,concreteM,0,0,-3,11,3.4,4);part(o,cube,warmM,0,.5,-.98,9.5,2.3,.05);for(const x of[-3,0,3])part(o,cube,darkM,x,.5,-.94,.1,2.3,.05);
   part(o,cube,turbM,0,4.3,2.5,13,.45,6);part(o,cube,redM,0,4.3,5.5,13.1,.45,.08);part(o,cube,ledM,0,4.22,5.45,12.6,.06,.06);for(const x of[-4,4]){part(o,cube,steelM,x,0,3,.25,4.3,.25);part(o,cube,redM,x,0,1.6,.8,1.7,.5)}}
  inst(g,rockGeo,rockMat,34,(d,i)=>{lay(d,s0+i*3.5+R(i,4)*3,side(i)*(8.6+R(i,5)*14),0,R(i,6)*6);d.scale.setScalar(.12+R(i,7)**2*.7)},true)}
}
// suzuvchi bulutlar
const cloudTex=canvasTex(512,256,c=>{for(let i=0;i<70;i++){const x=256+(Math.random()-.5)*330,y=140+(Math.random()-.5)*70*(1-Math.abs(x-256)/260),r=22+Math.random()*48,q=c.createRadialGradient(x,y-r*.2,0,x,y,r);q.addColorStop(0,'rgba(255,255,255,.34)');q.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=q;c.fillRect(x-r,y-r,2*r,2*r)}});
const cloudG=new THREE.Group();scene.add(cloudG);
const clouds=Array.from({length:14},(_,i)=>{const o=new THREE.Sprite(new THREE.SpriteMaterial({map:cloudTex,transparent:true,depthWrite:false,fog:false,toneMapped:false,opacity:.75}));o.scale.set(150+rnd(i)*120,50+rnd(i+1)*35,1);cloudG.add(o);return o});
function environment(t){
 cloudG.position.set(camera.position.x,0,camera.position.z);
 clouds.forEach((o,i)=>{const a=i*.449+t*.006*(1+(i%3)*.3),r=278+(i%4)*4;o.position.set(Math.cos(a)*r,75+rnd(i+2)*95,Math.sin(a)*r);o.material.color.set([0xffc9b0,0xffffff,0xffe6c8][TH]);o.material.opacity=TH===1&&rainOn?.25:TH===2?.4:.75});
 if(TH===1)drawAd(t);
 for(const c of chunks)if(c.g.visible&&c.g.userData.anim)for(const a of c.g.userData.anim)a.fn(t)}
// ---------- yomg‘ir: chiziq-tomchilar, sachrash, bulutli osmon ----------
let rainOn=true,rainSky,rainEnv,clear,rainSnd;try{rainOn=localStorage.getItem('qorliYomgir')!=='0'}catch(e){}
function weather(){
 if(!clear)return;const wetNow=rainOn&&TH===1;
 if(wetNow&&!rainSky){rainSky=daySky({top:[.09,.11,.15],hor:[.24,.27,.32],gnd:[.07,.07,.08],sun:[.2,.3,-.93],tint:[.16,.17,.2],cover:.9});rainEnv=pm.fromEquirectangular(rainSky).texture}
 scene.background=wetNow?rainSky:clear.bg;scene.environment=wetNow?rainEnv:clear.env;
 scene.fog.color.set(wetNow?0x6d7683:clear.fog);scene.fog.density=wetNow?clear.density*1.25+.0012:clear.density;
 cas.forEach((l,n)=>l.intensity=clear.sun*(wetNow?.45:1));hemi.intensity=clear.hemi*(wetNow?1.4:1);
 rays.visible=!wetNow&&TH!==1;for(const f of flakes)f.visible=!TH&&!wetNow;rainLines.visible=wetNow}
function setTheme(i){TH=i;railNeon.color.set([0x29b6ff,0xff3fa4,0xff8a1f][i]);railNeon.visible=i===1;try{localStorage.setItem('qorliTrassa',i)}catch(e){}
 base=base||{sun:moonLight.color.clone(),hemi:hemi.color.clone()};
 skies[i]=skies[i]||(i?daySky(DAY[i]):hdri);envs[i]=envs[i]||(i?pm.fromEquirectangular(skies[i]).texture:env);
 scene.background=skies[i];scene.environment=envs[i];
 const fog=[0x776a7a,0xc4d6e6,0xd9ab7c][i];scene.fog.color.set(fog);scene.fog.density=[.0048,.0022,.0028][i];
 for(const l of cas){l.color.copy(base.sun);if(i)l.color.set([0,0xfff2da,0xfff0d0][i]);l.intensity=[2.4,2.2,2.4][i]}
 hemi.color.copy(base.hemi);if(i)hemi.color.set([0,0xcfe2ff,0xbfd8ff][i]);hemi.intensity=[.32,.3,.25][i];
 snowMat.color.copy(lin([0xe6eefb,0x6a6d76,0xd99a55][i]));snowMat.roughnessMap=i?null:sparkleTex;snowMat.needsUpdate=true;
 roadMat.map=roads[i];roadMat.roughnessMap=i?null:iceTex;headBeamMat.uniforms.p.value=i===1?0:.2;roadMat.needsUpdate=true;
 rockMat.color.copy(lin(i===2?0xd99060:0xffffff));
 rays.visible=i!==1;tower.visible=i===1;mnt.material.uniforms.hz.value.set(...(i===1?[.74,.81,.88]:i?[.85,.67,.49]:[.45,.40,.47]));mnt.material.uniforms.des.value=i===2?1:0;
 farGround.material.color.set([0x6b4054,0x55584f,0xb9774a][i]);
 for(const f of flakes)f.visible=!i;
 powder.mat.uniforms.col.value.set([0xdfe8f6,0x777a85,0xd9a266][i]);drift.mat.uniforms.col.value.set(i===2?0xe0ac70:0xdde4f4);
 for(const b of $('maps').children)b.setAttribute('aria-pressed',+b.dataset.m===i);
 clear={bg:scene.background,env:scene.environment,fog:scene.fog.color.getHex(),density:scene.fog.density,sun:cas[0].intensity,hemi:hemi.intensity};weather();setGrade();
 buildTrack();reset(false)}

function buildTrack(){
 track.traverse(o=>{if(o.geometry&&o.userData.own)o.geometry.dispose()});scene.remove(track);track=new THREE.Group();scene.add(track);chunks=[];
 route=[];let h=0,x=0,z=0;
 for(let s=-40;s<=END;s+=4){route.push({x,z,h});h+=curve(s)*4*.8;x+=Math.sin(h)*4;z-=Math.cos(h)*4}
 const d=new THREE.Object3D();
 for(let s0=-40;s0<END-40;s0+=120){
  const g=new THREE.Group(),s1=s0+120,own=m=>{m.userData.own=1;g.add(m);return m};
  own(ribbon(s0,s1,[[-6.8,()=>0,0],[0,()=>0,.5],[6.8,()=>0,1]],roadMat,12));
  for(const e of[-1,1]){
   const lat=[6.8,8,10,14,22,36,70],cols=lat.map((l,i)=>[e*l,s=>i===0?-.02:TH===1?(i<3?.14:.05):i===1?.25+noise(s/7+e*5)*.6:i===2?.15+noise(s/11+e*9)*.3:i<4?0:(i-3)*(i-3)*(.4+noise(s/45+i*7+e*3)*1.5),l/9]);
   if(e<0)cols.reverse();
   own(ribbon(s0,s1,cols,snowMat,9));
   if(TH===0){const bank=[[6.45,0,0],[6.75,.3,1],[7.15,.52,1],[7.55,.34,1],[7.75,.06,0]].map(([l,y,n],i)=>[e*l,q=>y*(n?.55+noise(q/3.1+e*7+i)*.9:1)+.012,l/3]);if(e<0)bank.reverse();own(ribbon(s0,s1,bank,snowMat,5))}
   own(ribbon(s0,s1,[[e*7.8,()=>.7,0],[e*7.8,()=>1.02,1]],railMat,4));
   const posts=new THREE.InstancedMesh(postGeo,railMat,30),rocks=new THREE.InstancedMesh(rockGeo,rockMat,9);
   for(let i=0;i<30;i++){const q=s0+i*4;d.position.copy(place3(q,e*7.87,.55));d.rotation.set(0,-frame(q).h,0);d.scale.setScalar(1);d.updateMatrix();posts.setMatrixAt(i,d.matrix)}
   for(let i=0;i<9;i++){const k=s0*3+i*17+e*5,q=s0+i*13+rnd(k)*9;d.position.copy(place3(q,e*(9+rnd(k+1)*3.5),.3));d.rotation.set(0,rnd(k+2)*6.28,0);d.scale.setScalar(.3+rnd(k+3)**2*1.1);d.updateMatrix();rocks.setMatrixAt(i,d.matrix)}
   posts.frustumCulled=rocks.frustumCulled=false;rocks.castShadow=rocks.receiveShadow=true;g.add(posts);if(TH!==1)g.add(rocks);
  }
  const lists=[[],[],[]],shadows=[];
  if(TH===0)for(let s=s0;s<s1;s+=5.5)for(const e of[-1,1])for(let row=0;row<3;row++){
   const n=Math.round(s*3)+row*7919+(e>0?3571:0);
   if(rnd(n+.4)<(row?.18:.3)||(row&&e===cabin(s0).e&&Math.abs(s-cabin(s0).s)<9))continue;
   const lat=e*([10.5,16,25][row]+rnd(n+.1)*[3,6,9][row]),sc=.6+fbm(n*.013)*.55+rnd(n+.2)*.3;
   const y=row===2?.6+noise(s/45+28+e*3):0,p=place3(s+rnd(n+.3)*4,lat,y-.15);
   lists[Math.abs(n)%3].push({p,sc,r:rnd(n+.5)*6.28});shadows.push({p,sc});
  }
  lists.forEach((l,k)=>{if(!l.length)return;const m=new THREE.InstancedMesh(FIRS[k],treeMat,l.length);m.frustumCulled=false;
   l.forEach((t,i)=>{d.position.copy(t.p);d.rotation.set(0,t.r,0);d.scale.set(t.sc,t.sc*(.82+rnd(t.r*7.3)*.45),t.sc);d.updateMatrix();m.setMatrixAt(i,d.matrix)});m.castShadow=true;m.customDepthMaterial=treeDepth;
   const tint=new THREE.Color();for(let n=0;n<m.count;n++){const k=.75+rnd(s0+n*3.7)*.55,w=rnd(s0+n*9.1);m.setColorAt(n,tint.setRGB(k*(.88+w*.28),k,k*(1.12-w*.3)))}
   g.add(m)});
  const sh=new THREE.InstancedMesh(flat,treeBlob,shadows.length);sh.frustumCulled=false;
  shadows.forEach((t,i)=>{d.position.set(t.p.x,Math.max(.06,t.p.y+.25),t.p.z);d.rotation.set(0,0,0);d.scale.setScalar(5.5*t.sc);d.updateMatrix();sh.setMatrixAt(i,d.matrix)});g.add(sh);
  for(let s=s0+10;TH!==2&&s<s1&&s>-20;s+=40){const e=(Math.round(s/40)&1)?1:-1,f=frame(s),l=new THREE.Group();
   const pole=new THREE.Mesh(poleGeo,poleMat);pole.position.y=2.5;const arm=new THREE.Mesh(armGeo,poleMat);arm.position.set(-e*.55,5,0);
   const sp=new THREE.Sprite(lampGlow);sp.position.set(-e*1.1,4.85,0);sp.scale.set(3,3,1);
   pole.castShadow=arm.castShadow=true;const beam=new THREE.Mesh(lampBeam,lampBeamMat);beam.position.copy(sp.position);
   const lit=new THREE.Mesh(flat,spotMat);lit.position.set(-e*1.4,.12,0);lit.scale.set(5.5,1,7);l.add(pole,arm);if(TH!==1)l.add(sp,beam,lit);l.position.copy(place3(s,e*7.7,0));l.rotation.y=-f.h;g.add(l)}
  scenery(g,s0,s1);if(TH===1)city(g,s0,s1);if(TH===2)cacti(g,s0,s1);extras(g,s0,s1);neonTrack(g,s0,s1);modern(g,s0,s1);
  track.add(g);chunks.push({g,s0,s1});
 }
 // finish gate
 const gate=new THREE.Group(),check=canvasTex(512,64,(g,w,h)=>{for(let i=0;i<32;i++)for(let j=0;j<4;j++){g.fillStyle=(i+j)&1?'#111':'#fff';g.fillRect(i*16,j*16,16,16)}g.fillStyle='#c8102e';g.fillRect(176,0,160,64);g.fillStyle='#fff';g.font='700 40px system-ui';g.textAlign='center';g.fillText('MARRA',256,46)});
 for(const e of[-7.2,7.2]){const m=new THREE.Mesh(new THREE.BoxGeometry(.5,6,.5),poleMat);m.position.set(e,3,0);gate.add(m)}
 const ban=new THREE.Mesh(new THREE.PlaneGeometry(14.9,1.8),new THREE.MeshBasicMaterial({map:check,side:THREE.DoubleSide}));ban.position.y=5.6;gate.add(ban);
 gate.position.copy(place3(LEN,0,0));gate.rotation.y=-frame(LEN).h;track.add(gate);
 buildMap();
}

/* ---------- sky and mountains (follow the camera) ---------- */
// procedural HDR sky (equirectangular, half float): background and light source at once
function makeHDRI(){
 const w=1024,h=512,data=new Uint16Array(w*h*4),half=THREE.DataUtils.toHalfFloat.bind(THREE.DataUtils);
 const hash=(x,y)=>{const v=Math.sin(x*127.1+y*311.7)*43758.5;return v-Math.floor(v)};
 const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,q=y-j;u=u*u*(3-2*u);q=q*q*(3-2*q);return(hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-q)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*q};
 const stops=[[-1.6,.2,.2,.27],[0,.36,.27,.29],[.07,.78,.38,.17],[.17,.43,.24,.23],[.3,.17,.15,.24],[.6,.05,.07,.17],[1.6,.01,.02,.065]];
 const ml=Math.hypot(.2,.17,.96),mx=.2/ml,my=.17/ml,mz=-.96/ml;
 for(let y=0;y<h;y++){const el=((y+.5)/h-.5)*Math.PI,cy=Math.cos(el),dy=Math.sin(el);
  let k=0;while(k<stops.length-2&&el>stops[k+1][0])k++;
  const A=stops[k],B=stops[k+1],f=Math.max(0,Math.min(1,(el-A[0])/(B[0]-A[0])));
  for(let x=0;x<w;x++){const az=((x+.5)/w-.5)*Math.PI*2,dx=Math.cos(az)*cy,dz=Math.sin(az)*cy;
   let r=A[1]+(B[1]-A[1])*f,g=A[2]+(B[2]-A[2])*f,b=A[3]+(B[3]-A[3])*f;
   const ang=Math.acos(Math.min(1,dx*mx+dy*my+dz*mz)),halo=Math.exp(-ang*11)*1.3+Math.exp(-ang*3)*.4;
   let cloud=0;
   if(dy>.02){const px=dx/(dy+.18)*1.6,pz=dz/(dy+.18)*1.6,n=vn(px,pz*2)*.55+vn(px*2.3,pz*4.6)*.3+vn(px*5.1,pz*10)*.15;
    cloud=Math.max(0,Math.min(1,(n-.48)*3.2))*Math.min(1,dy*7)}
   if(dy>.45&&hash(x,y)>.999){const v=(hash(y,x)**3*3+.25)*(1-cloud);r+=v;g+=v;b+=v*1.15}
   const rim=Math.exp(-ang*1.6)*1.5,low=Math.max(0,1-dy*2.2);
   r+=(.22+low*.75+rim-r)*cloud*.85;g+=(.10+low*.16+rim*.45-g)*cloud*.85;b+=(.24+low*.08+rim*.15-b)*cloud*.85;
   r+=halo;g+=halo*.52;b+=halo*.18;
   if(ang<.045){const v=11*(1-cloud*.5)*Math.min(1,(.045-ang)/.005);r+=v;g+=v*.6;b+=v*.22}
   const o=(y*w+x)*4;data[o]=half(r);data[o+1]=half(g);data[o+2]=half(b);data[o+3]=half(1);
  }}
 const t=new THREE.DataTexture(data,w,h,THREE.RGBAFormat,THREE.HalfFloatType);
 t.mapping=THREE.EquirectangularReflectionMapping;t.magFilter=t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;return t;
}
// kunduzgi HDR osmon: gradient, qatlamli bulutlar va juda yorqin quyosh diski
function daySky({top,hor,gnd,sun,tint,cover}){
 const w=1024,h=512,data=new Uint16Array(w*h*4),half=THREE.DataUtils.toHalfFloat.bind(THREE.DataUtils),L=Math.hypot(...sun),S=sun.map(v=>v/L);
 const hash=(x,y)=>{const v=Math.sin(x*127.1+y*311.7)*43758.5;return v-Math.floor(v)};
 const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,q=y-j;u=u*u*(3-2*u);q=q*q*(3-2*q);return(hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-q)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*q};
 const fbm5=(x,y)=>{let v=0,a=.5;for(let o=0;o<5;o++){v+=vn(x,y)*a;x=x*2.03+7;y=y*2.03+3;a*=.5}return v};
 const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
 for(let y=0;y<h;y++){const el=((y+.5)/h-.5)*Math.PI,cy=Math.cos(el),dy=Math.sin(el),up=Math.pow(Math.max(0,dy),.45),down=smooth(0,-.12,dy);
  for(let x=0;x<w;x++){const az=((x+.5)/w-.5)*Math.PI*2,dx=Math.cos(az)*cy,dz=Math.sin(az)*cy;
   const c=[0,1,2].map(i=>hor[i]+(top[i]-hor[i])*up),dot=dx*S[0]+dy*S[1]+dz*S[2],ang=Math.acos(Math.min(1,dot));
   if(dy>0){const u=dx/(dy+.14)*1.6,v=dz/(dy+.14)*1.6,n=fbm5(u+11,v+5),m=smooth(1-cover,1.12-cover*.55,n)*smooth(0,.09,dy),
     lit=.6+Math.max(0,n-fbm5(u+11+S[0]*.25,v+5+S[2]*.25))*2.2+Math.pow(Math.max(0,dot),6)*.5;
     for(let i=0;i<3;i++)c[i]+=(lit*tint[i]-c[i])*m*.92}
   const glow=Math.exp(-ang*9)*.9+Math.exp(-ang*2.5)*.18+(ang<.03?25:0),o=(y*w+x)*4;
   for(let i=0;i<3;i++){const v=c[i]+glow*tint[i];data[o+i]=half(v+(gnd[i]-v)*down)}
   data[o+3]=half(1)}}
 const t=new THREE.DataTexture(data,w,h,THREE.RGBAFormat,THREE.HalfFloatType);
 t.mapping=THREE.EquirectangularReflectionMapping;t.magFilter=t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;return t}
const DAY=[null,{top:[.05,.2,.62],hor:[.55,.68,.85],gnd:[.16,.15,.13],sun:[.35,.5,-.79],tint:[1,.95,.86],cover:.52},
 {top:[.08,.24,.56],hor:[.85,.6,.36],gnd:[.34,.19,.08],sun:[.2,.17,-.96],tint:[1,.78,.5],cover:.4}],envs=[];
const hdri=makeHDRI();scene.background=hdri;
const sky=new THREE.Group();scene.add(sky);
let mnt,farGround;
// Toshkent teleminorasi
const tower=new THREE.Group();{const m=new THREE.MeshBasicMaterial({color:0x8298ad,fog:false,toneMapped:false});
 const part=(r1,r2,h,y,x=0,z=0)=>{const q=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,12),m);q.position.set(x,y,z);tower.add(q);return q};
 for(let i=0;i<3;i++){const a=i*2.094;const q=part(1,1.7,62,29,Math.cos(a)*9,Math.sin(a)*9);q.rotation.z=Math.cos(a)*.27;q.rotation.x=-Math.sin(a)*.27}
 part(2,3,96,48);part(7,5,7,66);part(4.5,4.5,3,73);part(4,3,6,98);part(.5,1.5,34,118);tower.position.set(-70,-3,-270);tower.visible=false;sky.add(tower)}
// quyosh atrofidan taralayotgan nurlar
const rays=new THREE.Sprite(new THREE.SpriteMaterial({map:canvasTex(512,512,g=>{g.translate(256,256);
 for(let i=0;i<46;i++){const a=Math.random()*6.283,w=.015+Math.random()*.06,q=g.createRadialGradient(0,0,8,0,0,120+Math.random()*135);
  q.addColorStop(0,'rgba(255,190,110,.4)');q.addColorStop(1,'rgba(255,130,60,0)');g.fillStyle=q;g.beginPath();g.moveTo(0,0);g.arc(0,0,256,a,a+w*2);g.fill()}}),
 transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,toneMapped:false}));
rays.position.set(.2,.17,-.96).normalize().multiplyScalar(270);rays.scale.set(270,270,1);sky.add(rays);
// tog‘ halqasi: yemirilgan tizmalar; qor, qoya va o‘rmon har bir pikselda hisoblanadi
{const h2=(x,y)=>{const v=Math.sin(x*127.1+y*311.7)*43758.5;return v-Math.floor(v)};
 const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,q=y-j;u=u*u*(3-2*u);q=q*q*(3-2*q);return(h2(i,j)*(1-u)+h2(i+1,j)*u)*(1-q)+(h2(i,j+1)*(1-u)+h2(i+1,j+1)*u)*q};
 const ridged=(x,y)=>{let sum=0,amp=.55,w=1;for(let o=0;o<6;o++){let n=1-Math.abs(vn(x,y)*2-1);n*=n*w;sum+=n*amp;w=Math.min(1,n*2);x=x*2.1+13;y=y*2.1+7;amp*=.5}return sum};
 const AN=640,RN=80,R0=300,R1=820;
 const height=(x,z,r)=>{const t=(r-R0)/(R1-R0),env=Math.pow(Math.sin(Math.PI*Math.min(1,t*.95)),1.3),wx=vn(x/95,z/95)*.6,wz=vn(x/95+31,z/95+9)*.6;
  return env*(Math.pow(ridged(x/165+40+wx,z/165+40+wz),1.65)*185+vn(x/21,z/21)*5)-4};
 const pos=[],idx=[];
 for(let j=0;j<=RN;j++){const r=R0+(R1-R0)*j/RN;for(let i=0;i<=AN;i++){const a=(i%AN)/AN*6.283185,x=Math.cos(a)*r,z=Math.sin(a)*r;pos.push(x,height(x,z,r),z)}}
 for(let j=0;j<RN;j++)for(let i=0;i<AN;i++){const a=j*(AN+1)+i,b=a+1,c=a+AN+1,d=c+1;idx.push(a,b,c,b,d,c)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
 const mat=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{des:{value:0},hz:{value:new THREE.Vector3(.45,.4,.47)}},
 vertexShader:'varying vec3 P,N;void main(){P=position;N=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float des;uniform vec3 hz;varying vec3 P,N;
 float h(vec3 p){p=fract(p*.3183099+.1)*17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
 float fbm(vec3 p){return vn(p)*.55+vn(p*2.3)*.3+vn(p*5.3)*.15;}
 void main(){
  vec3 n=normalize(N);if(n.y<0.)n=-n;
  vec3 q=P/9.;float d=fbm(q);
  n=normalize(n+(vec3(fbm(q+vec3(.35,0,0)),d,fbm(q+vec3(0,0,.35)))-d)*vec3(2.6,0,2.6));
  float big=fbm(P/38.),band=vn(vec3(P.y/4.+big*5.,P.x/130.,P.z/130.));
  vec3 rock=mix(vec3(.10,.10,.14),vec3(.33,.28,.30),band*.7+d*.3);
  float gully=vn(vec3(P.x/6.,P.y/45.,P.z/6.));
  float snow=smoothstep(.5,.66,n.y+(big-.5)*.5+(gully-.5)*.35+P.y/520.);
  vec3 c=mix(rock,vec3(.86,.89,.97)*(.92+d*.16),snow);
  float wood=(1.-smoothstep(18.,46.,P.y+(big-.5)*34.))*smoothstep(.42,.7,n.y);
  c=mix(c,mix(vec3(.025,.07,.075),vec3(.2,.27,.31),pow(vn(P/2.2),3.)),wood*smoothstep(.25,.55,fbm(P/13.)));
  vec3 sun=normalize(vec3(-.75,.38,-.3));float lit=max(0.,dot(n,sun));
  c*=vec3(.40,.39,.62)*(.75+.25*n.y)+vec3(1.25,.64,.36)*lit;
  c+=vec3(.20,.06,.05)*smoothstep(55.,150.,P.y)*snow*lit;
  if(des>.5)c=mix(vec3(.45,.19,.10),vec3(.78,.46,.22),band)*(.55+lit*.75)*(.85+d*.3);
  float haze=min(.86,smoothstep(310.,820.,length(P.xz))*.6+(1.-smoothstep(0.,42.,P.y))*.45);
  gl_FragColor=vec4(mix(min(c,1.),hz,haze),1.);}`});
 mnt=new THREE.Mesh(g,mat);sky.add(mnt);
 const ground=new THREE.Mesh(new THREE.CircleGeometry(R0+30,64),new THREE.MeshBasicMaterial({color:new THREE.Color(.42,.25,.32),fog:false,toneMapped:false}));ground.rotation.x=-Math.PI/2;ground.position.y=-3.5;sky.add(ground);farGround=ground;
}

/* ---------- cars ---------- */
const pm=new THREE.PMREMGenerator(renderer);
const env=pm.fromEquirectangular(hdri).texture;
scene.environment=env;hemi.intensity=.32;moonLight.intensity=2.4;
// ---------- kaskadli soyalar: yaqinda aniq, uzoqda keng ----------
THREE.ShaderChunk.lights_fragment_begin=THREE.ShaderChunk.lights_fragment_begin.replace('vDirectionalShadowCoord[ i ] ) : 1.0;\n\t\t#endif',`$&
 #if NUM_DIR_LIGHT_SHADOWS == 3 && UNROLLED_LOOP_INDEX < 3
  #if UNROLLED_LOOP_INDEX == 0
   directLight.color *= 1.-smoothstep(11.,15.,vViewPosition.z);
  #elif UNROLLED_LOOP_INDEX == 1
   directLight.color *= smoothstep(11.,15.,vViewPosition.z)-smoothstep(32.,40.,vViewPosition.z);
  #else
   directLight.color *= smoothstep(32.,40.,vViewPosition.z);
  #endif
 #endif`);
const phone=Math.min(screen.width,screen.height)<600;
// [markaz P.z dan oldinda, yarim kenglik, xarita o‘lchami, normalBias]
const CASC=[[0,14,phone?1024:2048,.03],[18,30,phone?1024:1536,.07],[62,75,phone?512:1024,.2]];
const cas=CASC.map(([,half,res,nb],i)=>{const l=i?moonLight.clone():moonLight,q=l.shadow,c=q.camera;
 q.mapSize.set(res,res);c.left=c.bottom=-half;c.right=c.top=half;c.near=1;c.far=260;c.updateProjectionMatrix();q.normalBias=nb;q.bias=-.0003;q.radius=i?2:3;
 if(i)scene.add(l,l.target);return l});
cas[2].shadow.autoUpdate=false;
let frameNo=0;
function placeCascades(){const h=frame(P.z+18).h,far=frameNo++%4===0;
 cas.forEach((l,i)=>{if(i===2&&!far)return;const at=place3(P.z+CASC[i][0],0,0),k=[1.5,2,4][i];l.target.position.copy(at);
  l.position.set(at.x+(-Math.cos(h)*30-Math.sin(h)*12)*k,at.y+16*k,at.z+(-Math.sin(h)*30+Math.cos(h)*12)*k);
  if(i===2)l.shadow.needsUpdate=true})}
const phys=o=>new THREE.MeshPhysicalMaterial(o);
const dark=std({color:lin(0x14171f),roughness:.35,metalness:.6}),rubber=std({color:lin(0x17181c),roughness:.92,metalness:0}),
 chrome=std({color:lin(0xd5dae3),metalness:1,roughness:.18}),glass=phys({color:lin(0x0a0f18),metalness:.9,roughness:.04,clearcoat:1,envMapIntensity:1.5}),
 white=new THREE.MeshBasicMaterial({color:lin(0xfff4d0)});
// yuqori poligonli kuzov: mayda bo‘laklash, haykaltaroshlik shakli va silliq normallar
function extrude(shape,width,taper){
 const low=phone,E=low?.45:.24,hw=width/2;
 const raw=new THREE.ExtrudeGeometry(shape,{depth:width-.3,bevelEnabled:true,bevelThickness:.15,bevelSize:.1,bevelSegments:low?4:8,curveSegments:low?14:28});
 raw.translate(0,0,-(width-.3)/2);raw.rotateY(Math.PI/2);
 const src=raw.attributes.position.array,out=[],d2=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;
 // eng uzun qirra o‘rtasidan bo‘linadi, shuning uchun uchburchaklar orasida tirqish qolmaydi
 const split=(a,b,c)=>{const x=d2(a,b),y=d2(b,c),z=d2(c,a),m=Math.max(x,y,z);
  if(m<=E*E){out.push(a,b,c);return}
  if(y===m)[a,b,c]=[b,c,a];else if(z===m)[a,b,c]=[c,a,b];
  const q=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2];split(a,q,c);split(q,b,c)};
 for(let i=0;i<src.length;i+=9)split([src[i],src[i+1],src[i+2]],[src[i+3],src[i+4],src[i+5]],[src[i+6],src[i+7],src[i+8]]);
 const bump=(v,c,w)=>Math.exp(-(((v-c)/w)**2));
 const P3=new Float32Array(out.length*3);
 out.forEach(([x,y,z],i)=>{
  let k=(1-Math.max(0,y-.75)*taper)*(1-Math.pow(Math.max(0,Math.abs(z)-1.3),2)*.14);
  k*=1+.055*(bump(z,-1.43,.4)+bump(z,1.38,.4))*bump(y,.74,.2)-.022*bump(y,.6,.1)*bump(z,0,.7); // qanot bo‘rtig‘i va yon o‘yiq
  const u=Math.min(1,Math.abs(x)/hw),crown=y>.7?.05*(1-u*u)*Math.min(1,(y-.7)/.2):0; // kapot va tom gumbazi
  P3[i*3]=x*k;P3[i*3+1]=y+crown;P3[i*3+2]=z});
 // silliq normallar: 50 gradusdan o‘tkir qirralar saqlanadi
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P3,3));g.computeVertexNormals();
 const face=g.attributes.normal.array.slice(),nor=g.attributes.normal.array,groups=new Map();
 for(let i=0;i<out.length;i++){const key=Math.round(P3[i*3]*500)+','+Math.round(P3[i*3+1]*500)+','+Math.round(P3[i*3+2]*500),l=groups.get(key);l?l.push(i*3):groups.set(key,[i*3])}
 for(const l of groups.values())for(const i of l){let x=0,y=0,z=0;for(const j of l)if(face[i]*face[j]+face[i+1]*face[j+1]+face[i+2]*face[j+2]>.64){x+=face[j];y+=face[j+1];z+=face[j+2]}
  const n=Math.hypot(x,y,z)||1;nor[i]=x/n;nor[i+1]=y/n;nor[i+2]=z/n}
 raw.dispose();return g;
}
// four original body styles. Side profiles; +x is the nose of the car
function profile(cmds){const s=new THREE.Shape();for(const[f,...v]of cmds)s[f](...v);return s}
// every body shares the floor line and wheel arches, then has its own upper outline
const lower=nose=>[['moveTo',-2.15,.45],['lineTo',-1.93,.32],['absarc',-1.38,.38,.47,Math.PI,0,true],['lineTo',.9,.32],['absarc',1.43,.38,.47,Math.PI,0,true],['lineTo',2.2,.34],['quadraticCurveTo',2.38,.5,2.14,nose]];
const STYLES=[
 { // supercar: low nose, engine deck, big wing
  body:[...lower(.64),['quadraticCurveTo',1.4,.86,.75,.93],['lineTo',-1.45,1.04],['quadraticCurveTo',-2.05,1.1,-2.2,.97],['quadraticCurveTo',-2.28,.7,-2.15,.45]],
  cab:[['moveTo',-1.35,.98],['quadraticCurveTo',-.8,1.38,-.2,1.42],['quadraticCurveTo',.3,1.43,1.15,.9],['lineTo',-1.35,.98]],
  roof:[['moveTo',-.7,1.33],['quadraticCurveTo',-.1,1.52,.42,1.3],['quadraticCurveTo',-.1,1.41,-.7,1.33]],width:2.14,taper:.34,tail:.86,nose:.6},
 { // muscle car: long flat hood with scoop, upright cabin, ducktail
  body:[...lower(.96),['lineTo',.55,1.09],['lineTo',-1.55,1.11],['lineTo',-2.02,1.14],['lineTo',-2.22,1.27],['quadraticCurveTo',-2.27,.8,-2.15,.45]],
  cab:[['moveTo',-1.45,1.06],['lineTo',-.95,1.6],['quadraticCurveTo',-.4,1.66,.15,1.58],['lineTo',.6,1.05],['lineTo',-1.45,1.06]],
  roof:[['moveTo',-.98,1.56],['quadraticCurveTo',-.4,1.74,.2,1.54],['quadraticCurveTo',-.4,1.65,-.98,1.56]],width:2.12,taper:.16,tail:.96,nose:.8},
 { // grand tourer: long bonnet and one smooth fastback line
  body:[...lower(.74),['quadraticCurveTo',1.6,1.02,.45,1.03],['lineTo',-1.4,1.04],['quadraticCurveTo',-2.15,1.04,-2.23,.86],['quadraticCurveTo',-2.28,.65,-2.15,.45]],
  cab:[['moveTo',-1.9,1.0],['quadraticCurveTo',-.9,1.54,-.25,1.54],['quadraticCurveTo',.2,1.53,.65,1.0],['lineTo',-1.9,1.0]],
  roof:[['moveTo',-.9,1.45],['quadraticCurveTo',-.3,1.64,.2,1.43],['quadraticCurveTo',-.3,1.53,-.9,1.45]],width:2.04,taper:.36,tail:.84,nose:.68},
 { // rally hatchback: tall tail, roof wing, roof lamps, mud flaps
  body:[...lower(.9),['quadraticCurveTo',1.6,1.1,.85,1.14],['lineTo',-2.18,1.2],['quadraticCurveTo',-2.28,.8,-2.15,.45]],
  cab:[['moveTo',-2.1,1.12],['lineTo',-1.92,1.76],['quadraticCurveTo',-.8,1.88,.12,1.74],['lineTo',.92,1.1],['lineTo',-2.1,1.12]],
  roof:[['moveTo',-1.9,1.73],['quadraticCurveTo',-.8,2.02,.14,1.71],['quadraticCurveTo',-.8,1.76,-1.9,1.66]],width:2.08,taper:.1,tail:.98,nose:.8},
 { // 4: pickup: cab in front, open bed with side rails
  body:[...lower(1.0),['quadraticCurveTo',1.8,1.16,1.1,1.18],['lineTo',-2.2,1.16],['lineTo',-2.2,.55],['lineTo',-2.15,.45]],
  cab:[['moveTo',-.55,1.14],['lineTo',-.45,1.86],['quadraticCurveTo',.1,1.94,.6,1.84],['lineTo',1.15,1.15],['lineTo',-.55,1.14]],
  roof:[['moveTo',-.48,1.83],['quadraticCurveTo',.1,2.08,.62,1.82],['quadraticCurveTo',.1,1.9,-.48,1.83]],width:2.14,taper:.08,tail:.92,nose:.86},
 { // 5: off-roader: boxy, big tyres, spare wheel and roof rack
  body:[...lower(1.16),['lineTo',1.2,1.3],['lineTo',-2.2,1.32],['lineTo',-2.2,.55],['lineTo',-2.15,.45]],
  cab:[['moveTo',-2.15,1.28],['lineTo',-2.1,2.02],['lineTo',.6,2.02],['lineTo',.95,1.28],['lineTo',-2.15,1.28]],
  roof:[['moveTo',-2.14,1.98],['quadraticCurveTo',-.8,2.18,.66,1.98],['lineTo',-2.14,1.98]],width:2.1,taper:.05,tail:1.1,nose:.98,wheel:1.14},
 { // 6: open-wheel racer
  body:[['moveTo',-2.0,.36],['lineTo',1.0,.3],['lineTo',2.45,.34],['quadraticCurveTo',2.6,.45,2.35,.52],['quadraticCurveTo',1.3,.7,.55,.82],['lineTo',-.3,.84],['quadraticCurveTo',-.9,1.3,-1.3,1.12],['lineTo',-2.05,.74],['lineTo',-2.0,.36]],
  cab:[['moveTo',-.35,.82],['quadraticCurveTo',.05,1.2,.5,.82],['lineTo',-.35,.82]],
  roof:[['moveTo',-1.25,1.1],['quadraticCurveTo',-.95,1.32,-.55,1.02],['lineTo',-1.25,1.1]],width:.95,taper:.3,tail:.62,nose:.45,track:1.2},
 { // 7: retro classic: rounded body and chrome bumpers
  body:[...lower(.8),['quadraticCurveTo',2.05,1.12,1.0,1.08],['lineTo',-1.0,1.06],['quadraticCurveTo',-2.3,1.12,-2.28,.62],['lineTo',-2.15,.45]],
  cab:[['moveTo',-1.45,1.04],['bezierCurveTo',-1.1,1.95,.35,1.95,.75,1.06],['lineTo',-1.45,1.04]],
  roof:[['moveTo',-.95,1.65],['quadraticCurveTo',-.35,1.94,.3,1.66],['quadraticCurveTo',-.35,1.78,-.95,1.65]],width:1.98,taper:.3,tail:.84,nose:.72}];
function occlude(g){const p=g.attributes.position,c=[];for(let i=0;i<p.count;i++){const t=Math.max(0,Math.min(1,(p.getY(i)-.3)/.55)),
 arch=Math.min(...[-1.38,1.43].map(z=>Math.hypot(-p.getZ(i)-z,p.getY(i)-.38))),v=(.3+.7*t)*(.25+.75*Math.max(0,Math.min(1,(arch-.45)/.28)));c.push(v,v,v)}
 g.setAttribute('color',new THREE.Float32BufferAttribute(c,3))}
for(const t of STYLES){const w=Math.max(.6,t.width-.42);t.bg=extrude(profile(t.body),t.width,t.taper);occlude(t.bg);t.cg=extrude(profile(t.cab),w,t.taper+.18);t.rg=extrude(profile(t.roof),Math.max(.45,t.width-.66),t.taper+.12)}
const tyreG=new THREE.LatheGeometry([[.29,-.17],[.36,-.195],[.405,-.165],[.423,-.09],[.423,.09],[.405,.165],[.36,.195],[.29,.17]].map(q=>new THREE.Vector2(...q)),96),rimG=new THREE.CylinderGeometry(.29,.29,.36,72),spokeG=new THREE.BoxGeometry(.4,.07,.54),hubG=new THREE.CylinderGeometry(.09,.09,.43,10),lipG=new THREE.TorusGeometry(.29,.025,12,72),exhG=new THREE.CylinderGeometry(.1,.1,.14,14,1,true);
for(const g of[tyreG,rimG,hubG])g.rotateZ(Math.PI/2);lipG.rotateY(Math.PI/2);
// poyga bezagi: kapotdagi qo‘sh chiziq, yon chiziq va pastki karbon
function livery(m,acc){m.onBeforeCompile=h=>{h.uniforms.acc={value:acc};
 h.vertexShader='varying vec3 lp;\n'+h.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlp=position;');
 h.fragmentShader='varying vec3 lp;uniform vec3 acc;\n'+h.fragmentShader.replace('#include <color_fragment>',
 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.008),step(lp.y,.43));\n#include <color_fragment>').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{float f=abs(dot(normal,normalize(vViewPosition)));diffuseColor.rgb*=mix(.42,1.3,f*f);}')}}
const NUM=[7,11,23,44,5,88,1,72];
const decal=(w,h,draw)=>new THREE.MeshStandardMaterial({map:canvasTex(w,h,draw),transparent:true,roughness:.35,metalness:0,polygonOffset:true,polygonOffsetFactor:-2});
const sponsorM=decal(512,64,g=>{g.fillStyle='#fff';g.font='italic 700 44px Saira,system-ui';g.textAlign='center';g.fillText('QORLI RACING',256,48)});
const carbon=std({color:lin(0x0b0c0f),roughness:.38,metalness:.45}),gun=std({color:lin(0x4a505a),roughness:.3,metalness:1}),
 ringG=new THREE.TorusGeometry(.345,.008,6,48),ringM=new THREE.MeshBasicMaterial({color:lin(0xe0b400)});
ringG.rotateY(Math.PI/2);

// ---------- zamonaviy kuzov: kesimlar bo‘ylab silliq sirt ----------
const curveAt=pts=>z=>{const n=pts.length;if(z<=pts[0][0])return pts[0][1];if(z>=pts[n-1][0])return pts[n-1][1];let i=0;while(z>pts[i+1][0])i++;
 const[a,p]=pts[i],[b,q]=pts[i+1],m=k=>{const l=pts[Math.max(0,k-1)],r=pts[Math.min(n-1,k+1)];return(r[1]-l[1])/(r[0]-l[0])},u=(z-a)/(b-a),u2=u*u,u3=u2*u,h=b-a;
 return(2*u3-3*u2+1)*p+(u3-2*u2+u)*h*m(i)+(-2*u3+3*u2)*q+(u3-u2)*h*m(i+1)};
// sh: yon yelka balandligi, top: kapot/bagaj o‘rtasi, w: yarim kenglik, cab: [old oyna pasti, tom boshi, tom oxiri, orqa oyna pasti, tom balandligi]
const MODERN=[
 {sh:[[-2.34,.55],[-1.9,.8],[-1.43,1.02],[-.7,.9],[0,.88],[.8,.98],[1.38,1.1],[2.34,.93]],top:[[-2.34,.55],[-1.6,.8],[-.8,.93],[1.4,1.02],[2.34,.93]],w:[[-2.34,.82],[-1.9,1.03],[-1.43,1.09],[-.4,.96],[.6,1],[1.38,1.12],[2.34,.98]],cab:[-1,-.1,.55,1.7,1.36],aero:2},
 {sh:[[-2.34,.82],[-1.43,1.04],[0,1.03],[1.38,1.11],[2.34,1.05]],top:[[-2.34,.84],[-1.5,1.04],[-.6,1.1],[1.4,1.1],[2.34,1.1]],w:[[-2.34,.94],[-1.43,1.09],[0,1.03],[1.38,1.09],[2.34,.99]],cab:[-.55,.12,1,1.75,1.55],aero:1},
 {sh:[[-2.34,.62],[-1.43,1.01],[0,.96],[1.38,1.08],[2.34,.94]],top:[[-2.34,.63],[-1.4,.93],[-.5,1.04],[1.5,1.06],[2.34,.95]],w:[[-2.34,.86],[-1.43,1.06],[0,.98],[1.38,1.07],[2.34,.92]],cab:[-.75,.1,.75,1.95,1.48],aero:0},
 {sh:[[-2.34,.72],[-1.43,1.05],[0,1.06],[1.38,1.14],[2.34,1.1]],top:[[-2.34,.74],[-1.4,1.02],[0,1.1],[2.34,1.14]],w:[[-2.34,.88],[-1.43,1.05],[0,.98],[1.38,1.05],[2.34,.94]],cab:[-1,-.25,1.5,2.28,1.74],aero:1},
 {sh:[[-2.34,.95],[-1.43,1.12],[0,1.08],[1.38,1.15],[2.34,1.12]],top:[[-2.34,.98],[-1.4,1.17],[0,1.15],[.62,1.12],[.8,.9],[2.34,.9]],w:[[-2.34,.95],[-1.43,1.09],[0,1.03],[1.38,1.09],[2.34,1.02]],cab:[-.95,-.4,.45,.68,1.95],aero:0},
 {sh:[[-2.34,.98],[-1.43,1.2],[0,1.2],[1.38,1.24],[2.34,1.22]],top:[[-2.34,1],[-1.4,1.24],[0,1.28],[2.34,1.26]],w:[[-2.34,.94],[-1.43,1.08],[0,1.02],[1.38,1.08],[2.34,1]],cab:[-1,-.55,2.05,2.3,2.02],aero:0},
 null,
 {sh:[[-2.34,.6],[-1.43,1.02],[-.2,.92],[1.38,1.04],[2.34,.68]],top:[[-2.34,.62],[-1.4,.98],[0,1.04],[1.4,1.04],[2.34,.7]],w:[[-2.34,.74],[-1.43,1],[0,.94],[1.38,1],[2.34,.78]],cab:[-.75,-.1,.6,1.5,1.62],aero:0}];
function loftGeo(rows){const pos=[],idx=[],n=rows[0].length;for(const r of rows)for(const p of r)pos.push(...p);
 for(let r=0;r<rows.length-1;r++)for(let k=0;k<n-1;k++){const a=r*n+k,b=a+1,c=a+n,d=c+1;idx.push(a,b,c,b,d,c)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g}
const smoothLine=(pts,sub)=>{const c=new THREE.SplineCurve(pts.map(p=>new THREE.Vector2(...p)));return c.getPoints((pts.length-1)*sub).map(p=>[p.x,p.y])};
const mirrorRing=(half,z)=>[...half.map(([x,y])=>[x,y,z]),...half.slice(0,-1).reverse().map(([x,y])=>[-x,y,z])];
function modernShape(S){
 const sh=curveAt(S.sh),top=curveAt(S.top),w=curveAt(S.w),[a,b,c,d,hr]=S.cab;
 const floor=z=>{let y=.27;for(const zw of[-1.43,1.38]){const q=.54*.54-(z-zw)**2;if(q>0)y=Math.max(y,.45+Math.sqrt(q))}return Math.min(y,sh(z)-.07)};
 const zs=[];for(let i=0;i<=90;i++)zs.push(-2.34+4.68*i/90);
 const sec=z=>{const e=Math.min(1,(2.34-Math.abs(z))/.22),k=.9+.1*Math.sin(e*Math.PI/2),W=w(z)*k,y0=floor(z),S0=sh(z),T=top(z);
  return smoothLine([[0,y0],[W*.8,y0],[W*.96,y0+.07],[W,y0+(S0-y0)*.45],[W*.975,S0-.1],[W*.89,S0],[W*.62,T-.005],[0,T+.025]],3)};
 const rows=zs.map(z=>mirrorRing(sec(z),z));
 const cap=(z,flip)=>{const r=mirrorRing(sec(z),z),cy=(floor(z)+top(z))/2,g=new THREE.BufferGeometry(),p=[];
  for(let i=0;i<r.length-1;i++){const t=[[0,cy,z],r[i+1],r[i]];if(flip)t.reverse();for(const v of t)p.push(...v)}
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.computeVertexNormals();return g};
 const merge=list=>{const p=[],n=[];for(const g of list){const q=g.index?g.toNonIndexed():g;p.push(...q.attributes.position.array);n.push(...q.attributes.normal.array)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));return g};
 const bg=merge([loftGeo(rows),cap(-2.34,false),cap(2.34,true)]);
 // salon oynalari va tom
 const rise=z=>z<b?Math.max(0,(z-a)/(b-a)):z>c?Math.max(0,(d-z)/(d-c)):1,
  base=z=>Math.min(sh(z),top(z))-.05,roofY=z=>base(z)+(hr-base(z))*Math.sin(rise(z)*Math.PI/2)+(z>=b&&z<=c?.035*Math.sin(Math.PI*(z-b)/(c-b)):0),
  wb=z=>w(z)*.83,wr=z=>w(z)*(.83-.22*rise(z));
 const csec=(z,o=0)=>{const y0=base(z),y1=roofY(z),H=y1-y0;return smoothLine([[wb(z)+o,y0],[(wb(z)+wr(z))/2+.02+o,y0+H*.55],[wr(z),y1-H*.1+o],[wr(z)*.72,y1+o],[0,y1+.03+o]],4)};
 const span=(z0,z1,n,fn)=>Array.from({length:n+1},(_,i)=>fn(z0+(z1-z0)*i/n));
 const cg=loftGeo(span(a,d,48,z=>mirrorRing(csec(z),z)));
 const rg=loftGeo(span(b-.06,c+.06,20,z=>mirrorRing(csec(z,.014).slice(9),z)));
 const tube=(pts,r,n=40)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),n,r,6,false);
 return{sh,top,w,floor,roofY,wr,wb,base,span,tube,bg,cg,rg}
}
const SHAPES=MODERN.map(S=>S&&modernShape(S));
for(const m of SHAPES)if(m){const n=m.bg.attributes.position.count,q=m.bg.attributes.position,col=[];for(let i=0;i<n;i++){const t=Math.max(0,Math.min(1,(q.getY(i)-.27)/.4)),v=.4+.6*t;col.push(v,v,v)}m.bg.setAttribute('color',new THREE.Float32BufferAttribute(col,3))}
const drlM=new THREE.MeshBasicMaterial({color:0xf4f9ff,toneMapped:false}),tailM=new THREE.MeshBasicMaterial({color:0xff1a12,toneMapped:false}),
 blackM=std({color:lin(0x07080a),roughness:.55,metalness:.3}),lampM=std({color:lin(0x10141b),roughness:.04,metalness:.9,envMapIntensity:1.8});
function modernTrim(car,style,paint){
 const S=MODERN[style],m=SHAPES[style],{sh,top,w,tube}=m,[a,b,c,d]=S.cab;
 const add=(g,mat,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,mat);o.position.set(x,y,z);o.userData.body=1;car.add(o);return o},box=(x0,y0,z0,mat,x,y,z)=>add(new THREE.BoxGeometry(x0,y0,z0),mat,x,y,z);
 const fw=w(-2.34)*.9,rw=w(2.34)*.9,fy=sh(-2.34),ry=sh(2.34),F=-2.352,B=2.352;
 for(const e of[-1,1]){
  // old faralar: qora linza va LED chiziq
  add(tube([[e*fw*.38,fy-.1,F],[e*fw*.68,fy-.07,F],[e*fw*.93,fy-.03,F+.02]],.045,12),lampM);
  add(tube([[e*fw*.36,fy-.075,F-.035],[e*fw*.68,fy-.035,F-.035],[e*fw*.94,fy+.005,F]],.012,12),drlM);
  add(tube([[e*fw*.78,fy-.2,F],[e*fw*.9,.42,F]],.028,4),blackM);
  // derazalar ramkasi va ustunlar
  add(tube(m.span(a,d,30,z=>[e*(m.wr(z)+.005),m.roofY(z)-(m.roofY(z)-m.base(z))*.09,z]),.028,48),paint);
  add(tube(m.span(a,d,20,z=>[e*(m.wb(z)+.012),m.base(z)+.06,z]),.012),chrome);
  const mz=Math.max(b+.25,Math.min(.3,c));
  add(tube([[e*(m.wb(mz)+.014),m.base(mz),mz],[e*(m.wr(mz)+.012),m.roofY(mz)-.07,mz+.05]],.035,4),blackM);
  // eshik chiziqlari, tutqich, ostona, ko‘zgu
  for(const z of[a+.12,mz+.05,Math.min(.82,mz+1)])add(tube([[e*w(z)*.985,.36,z],[e*w(z)*1.003,(.36+sh(z))/2,z],[e*w(z)*.975,sh(z)-.09,z]],.006,8),blackM);
  for(const z of[mz-.18,mz+.68])if(z<.95)box(.02,.03,.17,chrome,e*(w(z)+.004),sh(z)-.17,z);
  box(.09,.09,1.72,blackM,e*(w(0)-.03),.31,-.02);
  add(tube([[e*w(a)*.84,m.base(a)+.08,a+.14],[e*(w(a)+.09),m.base(a)+.16,a+.18]],.025,3),blackM);
  const mr=add(new THREE.SphereGeometry(.11,16,10),paint,e*(w(a)+.15),m.base(a)+.18,a+.2);mr.scale.set(1.15,.72,.8);
  // g‘ildirak arkasi qoplamasi
  for(const z of[-1.43,1.38]){const thick=style===3||style===4||style===5;
   add(tube(Array.from({length:13},(_,i)=>{const t=i/12*Math.PI,zz=z-Math.cos(t)*.54;return[e*(w(zz)*.995),m.floor(zz),zz]}),thick?.06:.018,32),thick?blackM:paint)}
  box(.26,.035,.02,tailM,e*rw*.7,.45,B);
  add(new THREE.CylinderGeometry(.085,.085,.1,16),chrome,e*rw*.55,.42,2.31).rotation.x=Math.PI/2;
  add(new THREE.CylinderGeometry(.062,.062,.11,16),blackM,e*rw*.55,.42,2.315).rotation.x=Math.PI/2;
 }
 // radiator panjarasi, splitter, diffuzor
 const gh=Math.max(.14,fy-.52);box(fw*.62,gh,.02,blackM,0,.36+gh/2,F);
 for(let i=0;i<4;i++)box(fw*.58,.01,.02,gun,0,.39+i*gh/4,F-.012);
 box(fw*1.9,.045,.22,carbon,0,.27,-2.29);box(rw*1.7,.17,.14,carbon,0,.35,2.29);
 for(const x of[-.3,0,.3])box(.025,.15,.2,blackM,x,.32,2.33);
 box(rw*1.84,.11,.02,lampM,0,ry-.12,B);box(rw*1.76,.028,.02,tailM,0,ry-.1,B+.014);
 for(const e of[-1,1])box(.3,.07,.02,tailM,e*rw*.72,ry-.13,B+.012);
 const plate=decal(256,64,g=>{g.fillStyle='#f5f6f8';g.fillRect(0,0,256,64);g.strokeStyle='#111';g.lineWidth=4;g.strokeRect(2,2,252,60);g.fillStyle='#111';g.font='700 34px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('01 A '+(100+NUM[style]*7)+' QP',118,34);g.fillStyle='#0099b5';g.fillRect(226,10,22,9);g.fillStyle='#1eb53a';g.fillRect(226,28,22,9)});
 add(new THREE.PlaneGeometry(.6,.15),plate,0,.34,-2.42).rotation.y=Math.PI;add(new THREE.PlaneGeometry(.6,.15),plate,0,.54,B+.02);
 add(new THREE.ConeGeometry(.035,.14,8),blackM,0,m.roofY(c)+.07,c-.1).rotation.x=.5;
 // spoyler
 if(S.aero===2){box(w(2)*1.9,.04,.34,carbon,0,sh(2.1)+.27,2.12).rotation.x=-.08;for(const x of[-.55,.55])box(.05,.28,.14,carbon,x,sh(2)+.12,2.08).rotation.x=.3}
 if(S.aero===1)box(rw*1.7,.035,.22,style===3?blackM:paint,0,style===3?m.roofY(c)+.02:ry+.07,style===3?c+.14:2.24).rotation.x=-.16;
 if(style===4){for(const e of[-1,1]){box(.13,.3,1.6,paint,e*(w(1.5)-.1),1.0,1.52);box(.1,.05,1.6,blackM,e*(w(1.5)-.1),1.17,1.52)}box(rw*2,.3,.1,paint,0,1.0,2.28);box(w(1.5)*1.7,.02,1.5,blackM,0,.93,1.5)}
 if(style===5){for(const e of[-1,1])add(tube([[e*.62,m.roofY(b)+.04,b+.1],[e*.62,m.roofY(.5)+.13,.5],[e*.62,m.roofY(c)+.04,c-.1]],.03,20),blackM)}
}
function makeCar(color,style){
 const t=STYLES[style],car=new THREE.Group(),paint=phys({color:lin(color),metalness:.62,roughness:.3,clearcoat:1,clearcoatRoughness:.03,envMap:env,envMapIntensity:1.6});
 const add=(g,m,x,y,z)=>{const o=new THREE.Mesh(g,m);o.position.set(x||0,y||0,z||0);car.add(o);return o},box=(w,h,d,m,x,y,z)=>add(new THREE.BoxGeometry(w,h,d),m,x,y,z);
 const acc=lin([0,3,7].includes(style)?0xf1f3f6:style===2?0xd3141c:style===5?0x15171d:0xe9edf2);
 const skin=paint.clone();skin.vertexColors=true;livery(paint,acc);livery(skin,acc);const M=SHAPES[style];car.skin=skin;
 if(M){for(const o of[add(M.bg,skin),add(M.cg,glass),add(M.rg,paint)])o.userData.body=1;modernTrim(car,style,paint)}else{add(t.bg,skin);add(t.cg,glass);add(t.rg,paint)}
 const wheels=[],hw=t.width/2;
 const tr=t.track||hw-.17,ws=(t.wheel||1)*1.07,open=style===6;
 for(const x of[-tr,tr])for(const z of[-1.43,1.38]){const w=new THREE.Group();w.position.set(x,.42*ws,z);w.scale.setScalar(ws);
  const lip=new THREE.Mesh(lipG,M?gun:chrome);lip.position.x=Math.sign(x)*.19;
  w.add(new THREE.Mesh(tyreG,rubber),new THREE.Mesh(rimG,dark),new THREE.Mesh(hubG,chrome),lip);
  for(let k=0;k<(style===1?3:style===3?4:5);k++){const m=new THREE.Mesh(spokeG,chrome);m.rotation.x=k*Math.PI/(style===1?3:style===3?4:5);m.scale.set(.96,1,style===3?.16:.1);w.add(m)}
  const ring=new THREE.Mesh(ringG,M?rubber:ringM);ring.position.x=Math.sign(x)*.198;
  w.traverse(o=>{if(o.geometry===spokeG)o.material=gun});
  car.add(w);wheels.push(w)}
 // shared trim: side skirts, mirrors, front splitter, rear diffuser, exhausts, headlights, plate
 if(!M){
 if(!open){for(const x of[-hw,hw])box(.08,.14,1.7,dark,x,.36,.02);
 const mz=style===3?-.75:-.62,my=style===3?1.22:1.1;
 for(const x of[-hw-.04,hw+.04]){box(.24,.14,.2,paint,x,my,mz);box(.2,.1,.02,chrome,x,my,mz+.11);box(.14,.04,.05,dark,x-Math.sign(x)*.12,my-.07,mz)}
 box(t.width-.3,.07,.3,dark,0,.33,-2.22);box(t.width-.35,.24,.22,dark,0,.45,2.23);for(const x of[-.4,0,.4])box(.05,.2,.26,dark,x,.32,2.2);
 }
 const pipes=open?[0]:style===0?[-.66,-.46,.46,.66]:style===1||style===4?[-.7,.7]:style===2||style===7?[-.6,.6]:[.58];
 for(const x of pipes){const e=add(exhG,chrome,x,.47,2.36);e.rotation.x=Math.PI/2;if(style===1)e.scale.set(1.3,1,1.3)}
 for(const x of open?[]:[-.66,.66]){const y=t.nose;if(style===7)add(new THREE.SphereGeometry(.15,14,10),white,x,y,-2.2);else if(style===1){add(new THREE.SphereGeometry(.11,12,8),white,x,y,-2.22);add(new THREE.SphereGeometry(.09,12,8),white,x*.68,y,-2.23)}else if(style===3)box(.34,.16,.1,white,x,y,-2.24);else box(.4,.06,.14,white,x,y,-2.2)}
 if(!open)box(.5,.16,.04,std({color:lin(0xeef2f8),roughness:.4}),0,t.tail-.22,2.37);
 // tail lamps differ per style
 const tail=new THREE.MeshBasicMaterial({color:lin(0xcc1410)}),ty=t.tail,tx=open?0:style===3||style===4||style===5?.82:.62;
 if(style===0){box(1.8,.14,.08,dark,0,ty,2.31);for(const x of[-.6,.6])box(.56,.08,.05,tail,x,ty,2.36);box(.6,.025,.05,tail,0,ty,2.36)}
 else if(style===1){box(1.84,.24,.08,dark,0,ty,2.31);for(const x of[-.78,-.62,-.46,.46,.62,.78])box(.09,.18,.05,tail,x,ty,2.36)}
 else if(style===2){box(1.66,.05,.08,tail,0,ty,2.33);for(const x of[-.66,.66])box(.3,.09,.08,tail,x,ty-.02,2.34)}
 else if(open)box(.22,.16,.08,tail,0,ty,2.2);
 else if(style===7)for(const x of[-.62,.62]){const l=add(new THREE.SphereGeometry(.12,14,10),tail,x,ty,2.33);l.scale.z=.5}
 else for(const x of[-tx,tx]){box(.22,.4,.08,dark,x,ty,2.31);box(.14,.32,.06,tail,x,ty,2.36)}
 if(style===4){for(const x of[-hw+.06,hw-.06]){box(.12,.3,1.75,paint,x,1.3,1.35);box(.09,.09,1.75,chrome,x,1.5,1.35)}box(t.width-.1,.3,.12,paint,0,1.3,2.24);box(t.width-.3,.04,1.65,dark,0,1.2,1.35);
  for(const x of[-.7,.7])box(.1,.5,.1,chrome,x,1.55,.6);box(1.5,.1,.1,chrome,0,1.8,.6);box(t.width,.16,.2,chrome,0,.52,2.33)}
 if(style===5){const w=new THREE.Group();w.add(new THREE.Mesh(tyreG,rubber),new THREE.Mesh(rimG,chrome),new THREE.Mesh(hubG,dark));w.rotation.y=Math.PI/2;w.position.set(.25,1.28,2.52);car.add(w);
  for(const x of[-.75,.75])box(.07,.07,2.2,dark,x,2.22,.7);for(const z of[-.3,.6,1.7])box(1.57,.06,.07,dark,0,2.24,z);box(1.1,.3,.8,std({color:lin(0x6a4a2c),roughness:.9}),0,2.42,1.0);box(t.width,.2,.22,dark,0,.55,2.3)}
 if(open){box(2.3,.06,.5,paint,0,1.28,2.0);box(2.3,.05,.3,dark,0,1.08,2.05);for(const x of[-1.15,1.15])box(.06,.55,.6,paint,x,1.1,2.0);box(.1,.55,.2,dark,0,.9,1.9);
  box(2.4,.05,.45,paint,0,.26,-2.35);for(const x of[-1.2,1.2])box(.06,.24,.55,dark,x,.34,-2.35);for(const x of[-.62,.62])box(.5,.34,1.5,paint,x,.52,.45);
  for(const z of[-1.43,1.38])box(tr*2,.06,.08,dark,0,.45,z);add(new THREE.SphereGeometry(.24,16,12),std({color:lin(0xf4f6fa),roughness:.2,metalness:.2}),0,1.08,.05)}
 if(style===7){box(t.width+.1,.12,.16,chrome,0,.5,2.33);box(t.width+.1,.12,.16,chrome,0,.48,-2.3);box(.9,.2,.08,chrome,0,.66,-2.3);for(const x of[-hw-.01,hw+.01])box(.04,.05,3.2,chrome,x,.84,.05)}
 // poyga aerodinamikasi va raqamlar
 const num=decal(256,256,g=>{g.fillStyle='#f4f6f8';g.beginPath();g.arc(128,128,122,0,7);g.fill();g.fillStyle='#0b0c0f';g.font='italic 700 150px Saira,system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(NUM[style],122,138)});
 if(!open){for(const e of[-1,1]){
   box(.05,.16,.34,carbon,e*(hw+.12),.3,-2.3);
   for(const y of[.46,.6]){const c=box(.26,.025,.2,carbon,e*(hw-.04),y,-2.14);c.rotation.z=e*.3;c.rotation.x=.12}}
  box(t.width+.2,.05,.5,carbon,0,.24,-2.3);
  for(const x of[-.66,-.22,.22,.66])box(.03,.2,.42,carbon,x,.3,2.26);
  if(style===1||style===2||style===7){const y=t.tail+.46;box(t.width+.08,.05,.4,carbon,0,y,2.08).rotation.x=-.1;
   for(const x of[-.55,.55])box(.05,.56,.16,carbon,x,y-.24,1.95).rotation.x=.3;
   for(const e of[-1,1])box(.04,.24,.52,paint,e*(hw+.06),y,2.08)}
 }
 // signature parts
 if(style===0){box(2.08,.07,.42,paint,0,1.36,1.98);for(const x of[-.65,.65])box(.08,.32,.18,dark,x,1.18,1.95);for(const x of[-1.05,1.05])box(.05,.24,.48,dark,x,1.32,1.98);
  for(const x of[-hw+.02,hw-.02])box(.1,.24,.55,dark,x,.72,.55);for(let i=0;i<4;i++)box(.9,.03,.07,dark,0,1.09-i*.012,1.35+i*.18)}
 if(style===1){box(.62,.14,.72,dark,0,1.1,-1.15);box(.5,.08,.02,chrome,0,1.12,-1.52);for(const x of[-.22,.22]){box(.2,.02,1.3,white,x,1.075,-1.25);box(.2,.02,.6,white,x,1.71,.3)}box(1.9,.07,.1,chrome,0,.56,2.33)}
 if(style===2){box(1.7,.06,.22,paint,0,1.09,2.05);for(const x of[-hw+.01,hw-.01])box(.05,.05,.45,chrome,x,.82,-.75)}
 if(style===3){box(1.5,.07,.4,dark,0,1.84,2.0);for(const x of[-.7,.7])box(.06,.2,.3,dark,x,1.76,1.95);for(const x of[-.48,-.16,.16,.48])add(new THREE.SphereGeometry(.11,12,8),white,x,1.94,.1);box(1.3,.08,.14,dark,0,1.87,.14);
  for(const x of[-hw+.12,hw-.12])box(.34,.34,.04,std({color:lin(0x9a1414),roughness:.8}),x,.32,1.98)}
 }
 const gy=M?M.sh(2.34)-.12:t.tail,gx=M?M.w(2.34)*.65:0;
 const glows=[];for(const x of[-gx,gx]){const g=new THREE.Sprite(new THREE.SpriteMaterial({map:soft,color:lin(0xff2015),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));g.position.set(x,gy,2.45);car.add(g);glows.push(g)}
 const flames=[];const flamePos=M?[-M.w(2.34)*.5,M.w(2.34)*.5]:[0];for(const x of flamePos){const f=new THREE.Sprite(new THREE.SpriteMaterial({map:soft,color:lin(0x45b8ff),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));f.position.set(x,.47,2.6);f.visible=false;car.add(f);flames.push(f)}
 const sh=new THREE.Mesh(flat,blob);sh.scale.set(3.6,1,6);sh.position.y=.07;car.add(sh);
 const under=new THREE.Mesh(flat,blob);under.scale.set(2.7,1,5);under.position.y=.08;car.add(under);
 for(const w of wheels){const m=new THREE.Mesh(flat,blob);m.scale.set(.9,1,1.3);m.position.set(w.position.x,.09,w.position.z);if(ws>1)m.scale.multiplyScalar(ws);car.add(m)}
 car.traverse(o=>{if(o.isMesh&&o.material!==blob)o.castShadow=true});
 car.userData={wheels,glows,flames,paint,sh};return car;
}
// close-up details, only on the player's car (also the one shown in the garage)
const caliperM=std({color:lin(0xd4141c),roughness:.4,metalness:.3}),lensM=phys({color:lin(0xdfeaff),metalness:.8,roughness:.05,clearcoat:1}),amber=new THREE.MeshBasicMaterial({color:lin(0xff9a1a)});
const discG=new THREE.CylinderGeometry(.14,.14,.008,24);discG.rotateZ(Math.PI/2);
const nutG=new THREE.SphereGeometry(.022,6,4),treadG=new THREE.TorusGeometry(.421,.008,6,48);treadG.rotateY(Math.PI/2);
const archG=new THREE.TorusGeometry(.485,.035,16,64,Math.PI);archG.rotateY(Math.PI/2);
function detail(car,style){
 const tail=new THREE.MeshBasicMaterial({color:lin(0xd8140f)});
 const t=STYLES[style],hw=t.width/2,open=style===6;
 const add=(g,m,x,y,z,to)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;(to||car).add(o);return o},box=(w,h,d,m,x,y,z,to)=>add(new THREE.BoxGeometry(w,h,d),m,x,y,z,to);
 // wheels: tread, brake disc, red caliper, wheel nuts
 for(const w of car.userData.wheels){const e=Math.sign(w.position.x);
  for(const x of[-.11,0,.11])add(treadG,rubber,x,0,0,w);
  add(discG,chrome,e*.188,0,0,w);for(let k=0;k<5;k++){const a=k*1.2566;add(nutG,chrome,e*.215,Math.sin(a)*.13,Math.cos(a)*.13,w)}
  const c=box(.02,.07,.13,caliperM,w.position.x+e*.19,w.position.y+.11,w.position.z+.11);c.rotation.x=.8}
 return;
 const side=(y,z)=>hw*(1-Math.max(0,y-.75)*t.taper)*(1-Math.pow(Math.max(0,Math.abs(z)-1.3),2)*.14)+.004;
 for(const e of[-1,1]){
  for(const z of[-.52,.68])box(.012,.44,.016,dark,e*side(.66,z),.66,z);
  box(.012,.016,1.2,dark,e*side(.45,.08),.45,.08);
  box(.035,.04,.2,chrome,e*(side(.8,.45)+.01),.8,.45);
  add(new THREE.CylinderGeometry(.075,.075,.02,16),chrome,e*side(.82,1.05),.82,1.05).rotation.z=Math.PI/2;
  box(.03,.05,.1,amber,e*side(.72,-.78),.72,-.78);
  for(const z of[-1.43,1.38])add(archG,style===3||style===4||style===5?dark:car.userData.paint,e*side(.5,z),.39,z)}
 // front face: grille with slats, headlight housings and lenses, fog lamps, bumper lip
 const ny=t.nose-.1;
 box(.82,.2,.06,dark,0,.5,-2.34);for(let i=0;i<4;i++)box(.76,.014,.03,chrome,0,.43+i*.048,-2.375);
 for(const x of[-.66,.66]){box(.46,.17,.07,dark,x,ny,-2.3);for(const d of[-.1,.1])add(new THREE.SphereGeometry(.058,12,8),lensM,x+d,ny,-2.34);box(.4,.022,.03,white,x,ny+.066,-2.34);
  add(new THREE.SphereGeometry(.055,10,8),white,x,.46,-2.31);box(.1,.05,.04,amber,x*1.3,ny,-2.24)}
 box(t.width-.5,.035,.08,chrome,0,.39,-2.34);
 // rear: reverse lamps, reflectors, boot line, antenna
 for(const x of[-.38,.38])box(.12,.07,.05,lensM,x,t.tail-.2,2.37);
 for(const x of[-.75,.75])box(.22,.035,.04,caliperM,x,.54,2.36);
 box(t.width-.6,.012,.014,dark,0,t.tail-.08,2.37);
 const top=Math.max(...t.roof.map(c=>c.length>3&&c[0]==='quadraticCurveTo'?c[4]:c[2]||0));
 add(new THREE.CylinderGeometry(.008,.014,.42,6),dark,.3,top+.16,.55).rotation.x=.45;
 // davlat raqami, kapot panjaralari, artgich, akula antenna, LED chiziqlar, shatak halqasi
 const plate=decal(256,64,g=>{g.fillStyle='#f5f6f8';g.fillRect(0,0,256,64);g.strokeStyle='#111';g.lineWidth=4;g.strokeRect(2,2,252,60);g.fillStyle='#111';g.font='700 34px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('01 A '+(100+NUM[style]*7)+' QP',118,34);g.fillStyle='#0099b5';g.fillRect(226,10,22,9);g.fillStyle='#1eb53a';g.fillRect(226,28,22,9)});
 add(new THREE.PlaneGeometry(.62,.155),plate,0,.34,-2.43).rotation.y=Math.PI;add(new THREE.PlaneGeometry(.62,.155),plate,0,.64,2.43);
 car.updateMatrixWorld(true);const ray=new THREE.Raycaster(),body=car.children.filter(o=>o.isMesh),
 on=(x,z,fn)=>{ray.set(new THREE.Vector3(x,6,z),new THREE.Vector3(0,-1,0));const hit=ray.intersectObjects(body,false)[0];if(hit)fn(hit.point.y)};
 for(const x of[-.36,.36])for(let i=0;i<4;i++)on(x,-1.6+i*.09,y=>box(.3,.012,.035,dark,x,y+.006,-1.6+i*.09));
 for(const x of[-.34,.3])on(x,-.78,y=>box(.5,.016,.022,dark,x,y+.022,-.78).rotation.y=.22);
 on(0,.8,y=>box(.05,.11,.26,dark,0,y+.05,.8).rotation.x=.25);
 for(const e of[-1,1]){box(.34,.022,.02,white,e*.66,t.nose-.2,-2.37);box(.5,.028,.02,tail,e*.5,t.tail+.085,2.385)}
 add(new THREE.TorusGeometry(.065,.018,8,16),caliperM,.55,.36,-2.45);
}
function lights(car,brake,nitro){const u=car.userData;for(const g of u.glows)g.scale.setScalar(brake?1.3:.6);for(const f of u.flames){f.visible=!!nitro;f.scale.setScalar(.6+Math.random()*.5)}}
// pictures of the cars for the menu, rendered with the same models
function thumb(color,style){
 const s=new THREE.Scene();s.environment=env;const cam=new THREE.PerspectiveCamera(32,400/240,.1,50),c=makeCar(color,style);detail(c,style);lights(c);c.rotation.y=2.45+Math.PI;s.add(c,hemi.clone(),moonLight.clone());
 cam.position.set(0,2.1,6.4);cam.lookAt(0,.6,0);renderer.setPixelRatio(1);renderer.setSize(400,240,false);renderer.setClearColor(0,0);renderer.render(s,cam);
 const url=renderer.domElement.toDataURL();size();return url;
}
// ---------- osma va teskari kinematika: kuzov og‘adi, g‘ildirak yerda qoladi, richaglar ularni bog‘laydi ----------
const armG=new THREE.CylinderGeometry(.028,.028,1,8),armM=std({color:lin(0x3a404a),roughness:.35,metalness:.9}),
 UP=new THREE.Vector3(0,1,0),ikA=new THREE.Vector3(),ikB=new THREE.Vector3(),ikD=new THREE.Vector3(),PIVOT=.5;
function rig(car){const wheels=car.userData.wheels,body=new THREE.Group();body.position.y=PIVOT;body.rotation.order='YXZ';
 for(const o of[...car.children])if(!wheels.includes(o)&&(o.userData.body||o.position.y>.15)&&!(o.material===caliperM&&Math.abs(o.position.x)>.6&&o.position.y<.8)){o.position.y-=PIVOT;body.add(o)}
 car.add(body);const arms=[];
 for(const w of wheels){w.rotation.order='YXZ';const e=Math.sign(w.position.x);
  for(const[y,dz]of[[-.08,.22],[-.08,-.22],[.16,0]]){const m=new THREE.Mesh(armG,armM);car.add(m);arms.push({m,w,mount:new THREE.Vector3(e*.42,w.position.y+y-PIVOT,w.position.z+dz),hub:new THREE.Vector3(w.position.x-e*.19,w.position.y+y*.7,w.position.z)})}}
 car.sus={body,arms,roll:0,vr:0,pitch:0,vp:0,v:0,vx:0};return car}
function suspend(car,dt,v,vx,bend,steer,shake){
 const q=car.sus,d=Math.max(dt,.001),ax=Math.max(-30,Math.min(30,(v-q.v)/d)),ay=bend*v*v+Math.max(-25,Math.min(25,(vx-q.vx)/d));q.v=v;q.vx=vx;
 const roll=Math.max(-.085,Math.min(.085,ay*.0042)),pitch=Math.max(-.055,Math.min(.042,ax*.0026));
 // prujina va amortizator; qadam kichik bo‘lsa barqaror qoladi
 for(let n=0;n<3;n++){const t=Math.min(d,.05)/3;q.vr+=((roll-q.roll)*95-q.vr*10)*t;q.roll+=q.vr*t;q.vp+=((pitch-q.pitch)*110-q.vp*11)*t;q.pitch+=q.vp*t}
 const b=q.body;b.rotation.set(q.pitch,0,q.roll);b.position.y=PIVOT+(Math.random()-.5)*shake;b.updateMatrix();
 // Akkerman rul geometriyasi: ichki g‘ildirak ko‘proq buriladi
 const tan=Math.tan(steer*.38/(1+v*.025));
 for(const w of car.userData.wheels)if(w.position.z<0)w.rotation.y=-Math.atan(2.8*tan/(2.8-w.position.x*tan));
 for(const{m,mount,hub}of q.arms){ikA.copy(mount).applyMatrix4(b.matrix);ikB.copy(hub);ikD.subVectors(ikB,ikA);const len=ikD.length();
  m.position.copy(ikA).addScaledVector(ikD,.5);m.quaternion.setFromUnitVectors(UP,ikD.divideScalar(len));m.scale.y=len}}
let mine;const rivals=RC.map((c,i)=>{const m=makeCar(c,(i+1)%8);addBeams(m,(i+1)%8);if(!phone)detail(m,(i+1)%8);rig(m);scene.add(m);return m});
const head=new THREE.SpotLight(0xfff0cf,1.6,70,.52,.7,1.2);scene.add(head,head.target);
const THUMB={};
// ---------- real vaqtdagi akslar: har kadrda kubning bitta yuzi yangilanadi ----------
const cubeRT=new THREE.WebGLCubeRenderTarget(Math.min(screen.width,screen.height)<600?128:256,{minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:true});
cubeRT.texture.encoding=THREE.sRGBEncoding;
const cubeCam=new THREE.CubeCamera(.6,1000,cubeRT);scene.add(cubeCam);
let face=0,reflOn=true;try{reflOn=localStorage.getItem('qorliAks')!=='0'}catch(e){}
const live=m=>{const c=m.clone();c.envMap=cubeRT.texture;c.envMapIntensity=2;return c},glassLive=live(glass),chromeLive=live(chrome);
function reflective(car){if(!reflOn)return;car.traverse(o=>{const m=o.material;if(!o.isMesh)return;
 if(m===glass)o.material=glassLive;else if(m===chrome)o.material=chromeLive;else if((m===car.userData.paint||m===car.skin)){m.envMap=cubeRT.texture;m.envMapIntensity=2}})}
function reflect(){if(!reflOn)return;
 cubeCam.position.set(mine.position.x,mine.position.y+.9,mine.position.z);cubeCam.updateMatrixWorld(true);
 const auto=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;mine.visible=false;
 cubeRT.texture.generateMipmaps=face===5;renderer.setRenderTarget(cubeRT,face);renderer.render(scene,cubeCam.children[face]);
 renderer.setRenderTarget(null);mine.visible=true;renderer.shadowMap.autoUpdate=auto;face=(face+1)%6}
// ---------- harakat xiralashuvi: tayyor kadr nusxasi markazdan tashqariga cho‘ziladi ----------
let blurOn=true,blurTex=null,blurK=0;try{blurOn=localStorage.getItem('qorliBlur')!=='0'}catch(e){}
const blurMat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{map:{value:null},k:{value:0}},
 vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform sampler2D map;uniform float k;varying vec2 u;
 void main(){
  vec2 d=u-vec2(.5,.52);
  float edge=smoothstep(.12,.62,length(d)),car=smoothstep(.13,.3,length((u-vec2(.5,.3))*vec2(1.,1.35)));
  vec2 stp=d*k*edge*car/11.;
  float j=fract(sin(dot(u,vec2(12.9898,78.233)))*43758.5453);
  vec3 c=vec3(0.);for(int i=0;i<12;i++)c+=texture2D(map,u-stp*(float(i)+j)).rgb;
  gl_FragColor=vec4(c/12.,1.);}`});
const blurScene=new THREE.Scene(),blurCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),blurSize=new THREE.Vector2(),zero=new THREE.Vector2();
{const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),blurMat);q.frustumCulled=false;blurScene.add(q)}
function motionBlur(dt){
 const race=state==='race'&&blurOn&&!calm,target=race?Math.max(0,Math.min(1,(P.v-30)/55))*.045+(key.N&&P.n>0?.025:0):0;
 blurK+=(target-blurK)*Math.min(1,dt*5);if(!race)blurK=0;if(blurK<.004)return;
 renderer.getDrawingBufferSize(blurSize);const w=blurSize.x,h=blurSize.y;
 if(!blurTex||blurTex.image.width!==w||blurTex.image.height!==h){if(blurTex)blurTex.dispose();
  const a=renderer.getContext().getContextAttributes().alpha;
  blurTex=new THREE.DataTexture(new Uint8Array(w*h*(a?4:3)),w,h,a?THREE.RGBAFormat:THREE.RGBFormat);
  blurTex.minFilter=blurTex.magFilter=THREE.LinearFilter;blurTex.unpackAlignment=1;blurTex.needsUpdate=true;blurMat.uniforms.map.value=blurTex}
 renderer.copyFramebufferToTexture(zero,blurTex);
 blurMat.uniforms.k.value=blurK;renderer.render(blurScene,blurCam)}
// ---------- o‘yinchi mashinasining bo‘yog‘i ----------
const FINISH=[['Metallik',.68,.3,1,.03],['Yaltiroq',.08,.22,1,.02],['Mat',.45,.62,0,0]];
let PAINT={t:'',f:0,n:'#1f8fff'};try{Object.assign(PAINT,JSON.parse(localStorage.getItem('qorliBoyoq')||'{}'))}catch(e){}
function applyFinish(car){const[,metal,rough,cc,ccr]=FINISH[PAINT.f]||FINISH[0];
 for(const m of[car.userData.paint,car.skin]){m.metalness=metal;m.roughness=rough;m.clearcoat=cc;m.clearcoatRoughness=ccr}}
// ---------- neon: mashina osti, kuzov chetlari, yo‘l chizig‘i va shahar yozuvlari ----------
const glowMap=glowTex('rgba(255,255,255,.95)','rgba(255,255,255,0)');
function addNeon(car,style){if(!PAINT.n)return;const hw=STYLES[style].width/2,col=new THREE.Color(PAINT.n);
 const tube=new THREE.MeshBasicMaterial({color:col,toneMapped:false}),halo=new THREE.MeshBasicMaterial({color:col,map:glowMap,transparent:true,opacity:.75,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
 const add=(g,m,x,y,z)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);car.add(o);return o};
 add(new THREE.PlaneGeometry(hw*2+1.8,6.2),halo,0,.07,0).rotation.x=-Math.PI/2;
 for(const e of[-1,1])add(new THREE.BoxGeometry(.035,.035,1.9),tube,e*(style===6?.5:hw+.075),.27,0);
 add(new THREE.BoxGeometry(1.3,.03,.03),tube,0,.25,2.43)}
const railNeon=new THREE.MeshBasicMaterial({color:0x29b6ff,side:THREE.DoubleSide,toneMapped:false});
const neonSigns=[['CHOYXONA','#ff3fa4'],['TOSHKENT','#35d6ff'],['NAVOIY','#ffb020'],['KINO','#a06bff'],['MEHMONXONA','#4dffa0']].map(([t,c])=>new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,side:THREE.DoubleSide,
 map:canvasTex(512,128,g=>{g.font=`700 ${t.length>8?58:72}px system-ui`;g.textAlign='center';g.textBaseline='middle';g.shadowColor=c;g.strokeStyle=c;g.lineWidth=5;
  for(const b of[30,16,6]){g.shadowBlur=b;g.strokeRect(14,16,484,96);g.fillStyle=c;g.fillText(t,256,66)}g.shadowBlur=0;g.fillStyle='rgba(255,255,255,.75)';g.fillText(t,256,66)})}));
function neonTrack(g,s0,s1){
 for(const e of[-1,1]){const cols=[[e*7.78,()=>1.04,0],[e*7.78,()=>1.11,1]];if(e<0)cols.reverse();const m=ribbon(s0,s1,cols,railNeon,4);m.userData.own=1;g.add(m)}
 if(TH===1)[0,13,24,37,48].forEach((i,n)=>{const e=i&1?1:-1,q=s0+(i>>2)*8+rnd(s0+i*5.7)*4;if(taken(s0,e,q))return;
  const o=new THREE.Mesh(planeG,neonSigns[n]);o.position.copy(place3(q,e*13.8,5.2));o.rotation.y=-frame(q).h-e*1.5708;o.scale.set(6,1.5,1);g.add(o)})}
// ---------- ho‘l yo‘l: ko‘zgu kamerasidan olingan haqiqiy akslar ----------
let wetOn=true;try{wetOn=localStorage.getItem('qorliHol')!=='0'}catch(e){}
const wetRT=new THREE.WebGLRenderTarget(256,256);wetRT.texture.encoding=THREE.sRGBEncoding;
const wetU={wetMap:{value:wetRT.texture},wetMatrix:{value:new THREE.Matrix4()},wet:{value:0}},mcam=new THREE.PerspectiveCamera(),
 wv=new THREE.Vector2(),wd=new THREE.Vector3(),plane=new THREE.Plane(),clip=new THREE.Vector4(),qv=new THREE.Vector4();
roadMat.onBeforeCompile=h=>{Object.assign(h.uniforms,wetU);
 h.vertexShader='uniform mat4 wetMatrix;varying vec4 rc;varying vec3 wp;\n'+h.vertexShader.replace('#include <fog_vertex>','#include <fog_vertex>\n{vec4 w=modelMatrix*vec4(transformed,1.);wp=w.xyz;rc=wetMatrix*w;}');
 h.fragmentShader=`uniform sampler2D wetMap;uniform float wet;varying vec4 rc;varying vec3 wp;
 float wh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y);}
`+h.fragmentShader.replace('#include <fog_fragment>',`if(wet>0.){
  float pud=smoothstep(.42,.68,wn(wp.xz*.22)*.7+wn(wp.xz*.9)*.3);
  vec2 uv=rc.xy/rc.w+(vec2(wn(wp.xz*3.),wn(wp.xz*3.+9.))-.5)*.014*(1.-pud*.8);
  vec3 r=vec3(0.);float blur=.005*(1.-pud)+.0006;
  for(int i=-3;i<=3;i++)r+=texture2D(wetMap,uv+vec2(0.,float(i)*blur)).rgb;
  r/=7.;
  float fr=.12+.88*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);
  gl_FragColor.rgb=mix(gl_FragColor.rgb*(1.-.3*wet*pud),r,clamp(wet*fr*(.45+.75*pud),0.,.85));}
 #include <fog_fragment>`)};
function mirror(){
 const level=wetOn?(rainOn&&TH===1?[0,.95,0]:[.6,.85,0])[TH]:0;wetU.wet.value=level;if(!level)return;
 renderer.getDrawingBufferSize(wv).multiplyScalar(phone?.33:.5).floor();if(wetRT.width!==wv.x||wetRT.height!==wv.y)wetRT.setSize(wv.x,wv.y);
 camera.updateMatrixWorld();camera.getWorldDirection(wd);
 mcam.position.set(camera.position.x,-camera.position.y,camera.position.z);mcam.up.set(0,1,0);mcam.lookAt(mcam.position.x+wd.x,mcam.position.y-wd.y,mcam.position.z+wd.z);
 mcam.updateMatrixWorld();mcam.projectionMatrix.copy(camera.projectionMatrix);
 wetU.wetMatrix.value.set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse);
 // yer ostidagi narsalarni qirqish uchun yaqin tekislikni yo‘l sathiga moslash
 plane.set(wd.set(0,1,0),0).applyMatrix4(mcam.matrixWorldInverse);clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
 const m=mcam.projectionMatrix.elements;qv.set((Math.sign(clip.x)+m[8])/m[0],(Math.sign(clip.y)+m[9])/m[5],-1,(1+m[10])/m[14]);
 clip.multiplyScalar(2/clip.dot(qv));m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1-.003;m[14]=clip.w;
 const auto=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;roadMat.visible=false;
 renderer.setRenderTarget(wetRT);renderer.render(scene,mcam);renderer.setRenderTarget(null);
 roadMat.visible=true;renderer.shadowMap.autoUpdate=auto}
// ---------- ergashuvchi kamera: burilishga kechikib, tezlikda orqaroq qolib kuzatadi ----------
// [nomi, masofa, balandlik, ko‘rish burchagi qo‘shimchasi]
const CAMS=[['Ergashuvchi',8,3,0],['Yaqin',6.1,2.1,4],['Uzoq',11.5,4.8,-4],['Kapot',-1.25,1.5,10]];
let camMode=0,camH=0,camD=8;try{camMode=(+localStorage.getItem('qorliKamera')||0)%CAMS.length}catch(e){}
function chase(d,v,race,tall){
 const[,dist,high,wide]=CAMS[camMode],hood=camMode===3,ease=k=>1-Math.exp(-k*d),h=frame(P.z).h;
 if(Math.abs(h-camH)>1||Math.abs(P.x-camX)>5){camH=h;camX=P.x;camD=dist}
 camH+=(h-camH)*ease(hood?30:4.5);camX+=(P.x-camX)*ease(hood?30:6);
 const nitro=race&&key.N&&P.n>0,want=hood?dist:dist+(tall?1:0)+v*.014+(nitro?.9:0)-(race&&key.B?.7:0);
 camD+=(want-camD)*ease(hood?30:3.5);
 const shake=calm||!race?0:v*(hood?.0006:.0003)+(Math.abs(P.x)>HW-1?.06:0)+(P.hit>0?P.hit*.22:0),j=()=>(Math.random()-.5)*shake;
 const car=place3(P.z,P.x,0),fx=Math.sin(camH),fz=-Math.cos(camH),side=hood?0:(camX-P.x)*.75+j();
 camera.position.set(car.x-fx*camD+Math.cos(camH)*side,high+(tall&&!hood?.6:0)+j(),car.z-fz*camD+Math.sin(camH)*side);
 camera.lookAt(place3(P.z+(hood?22:12),hood?P.x:P.x*.6+camX*.15,hood?1.1:.9));
 if(!calm&&race)camera.rotateZ(-P.steer*(hood?.035:.022)*Math.min(1,v/40));
 const fov=(tall?72:58)+wide+(calm?0:v*.11+(nitro?6:0));
 camera.fov+=(fov-camera.fov)*ease(4);camera.updateProjectionMatrix()}
function nextCam(){camMode=(camMode+1)%CAMS.length;try{localStorage.setItem('qorliKamera',camMode)}catch(e){}camText();if(state==='race')toast('Kamera: '+CAMS[camMode][0])}
const camText=()=>$('camb').textContent='Kamera: '+CAMS[camMode][0];
addEventListener('keydown',e=>{if(e.code==='KeyC'&&!e.repeat&&(state==='race'||state==='count'))nextCam()});
function setMine(){if(mine)scene.remove(mine);mine=makeCar(PAINT.t||P.c.c,P.c.s);applyFinish(mine);addNeon(mine,P.c.s);detail(mine,P.c.s);addBeams(mine,P.c.s);reflective(mine);rig(mine);scene.add(mine)}

/* ---------- snow: flakes in the air and powder from the wheels ---------- */
function points(n,sz,op){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));
 const m=new THREE.Points(g,new THREE.PointsMaterial({map:soft,size:sz,transparent:true,opacity:op,depthWrite:false}));m.frustumCulled=false;scene.add(m);return m}
const flakes=[points(1400,.13,.95),points(350,.11,.55)];
for(const f of flakes){const p=f.geometry.attributes.position.array;for(let i=0;i<p.length;i+=3){p[i]=Math.random()*60-30;p[i+1]=Math.random()*18;p[i+2]=Math.random()*60-30}}
// yumshoq bulutlar: har bir zarracha o‘sib, so‘nib boradi
const pool=n=>Array.from({length:n},()=>({l:0,L:1,x:0,y:-9,z:0,vx:0,vy:0,vz:0}));
// hajmli tutun: shovqin bilan yirtilgan shakl, sharsimon normal, quyosh yorug‘i va soyasi
const smokeFrag=`uniform vec3 col;varying float a,age,sd;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.1)*.3+vn(p*4.3)*.15;}
void main(){
 vec2 c=gl_PointCoord*2.-1.;float t=sd*6.283+age*(sd-.5)*2.;c=mat2(cos(t),sin(t),-sin(t),cos(t))*c;
 vec2 q=c*1.9+sd*31.+vec2(0.,age*1.3);float d=fbm(q);
 float dens=smoothstep(1.,.25,length(c)+(d-.5)*1.1);if(dens<.01)discard;
 vec2 sc=gl_PointCoord*2.-1.;
 vec3 nr=normalize(vec3(sc.x,-sc.y,sqrt(max(0.,1.-dot(sc,sc)))+.25)+vec3(fbm(q+vec2(.25,0.))-d,d-fbm(q+vec2(0.,.25)),0.)*2.5);
 vec3 sun=normalize((viewMatrix*vec4(.2,.17,-.96,0.)).xyz);
 float lit=max(0.,dot(nr,sun)*.6+.4),rim=pow(1.-nr.z,2.)*max(0.,-sun.z);
 vec3 rgb=mix(col*vec3(.38,.4,.55),col*vec3(1.2,1.02,.9),lit)+vec3(.9,.5,.2)*rim*.5;
 gl_FragColor=vec4(rgb,dens*a*(.7+d*.6));}`;
function puffs(n,color,alpha,s0,s1,grav,add,vol){
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('k',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('seed',new THREE.BufferAttribute(Float32Array.from({length:n},Math.random),1));
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,
  uniforms:{map:{value:soft},col:{value:new THREE.Color(color)},px:{value:600}},
  vertexShader:'attribute vec3 k;attribute float seed;uniform float px;varying float a,age,sd;void main(){a=k.y;age=k.z;sd=seed;vec4 v=modelViewMatrix*vec4(position,1.);gl_PointSize=min(256.,k.x*px/max(1.,-v.z));gl_Position=projectionMatrix*v;}',
  fragmentShader:vol?smokeFrag:'uniform sampler2D map;uniform vec3 col;varying float a;void main(){gl_FragColor=vec4(col,texture2D(map,gl_PointCoord).a*a);}'});
 const o=new THREE.Points(g,m);o.frustumCulled=false;scene.add(o);
 const list=pool(n);let i=0;
 return{list,mat:m,add(x,y,z,vx,vy,vz,L){Object.assign(list[i=(i+1)%n],{l:L,L,x,y,z,vx,vy,vz})},
  step(dt){const P3=g.attributes.position,K=g.attributes.k;m.uniforms.px.value=renderer.domElement.height/(2*Math.tan(camera.fov*Math.PI/360));
   list.forEach((q,j)=>{let size=0,a=0,u=0;if((q.l-=dt)>0){const d=1-dt*1.5;q.vx*=d;q.vz*=d;q.vy-=grav*dt;q.x+=q.vx*dt;q.y=Math.max(.1,q.y+q.vy*dt);q.z+=q.vz*dt;u=1-q.l/q.L;size=s0+(s1-s0)*u;a=alpha*(1-u)*Math.min(1,u*8)}
    P3.setXYZ(j,q.x,q.y,q.z);K.setXYZ(j,size,a,u)});P3.needsUpdate=K.needsUpdate=true}}}
const powder=puffs(700,0xdfe8f6,.6,.25,1.8,4),smoke=puffs(220,0xaab0bc,.7,.3,2.3,-.8,false,true),chim=puffs(100,0x9c98a6,.65,.8,4.5,-.35,false,true),fire=puffs(120,0x45a8ff,.9,.55,.08,0,true),pow=powder.list;
const drift=puffs(140,0xdde4f4,.24,1,4.5,0);
// tezlikda ko‘z oldidan chiziq bo‘lib o‘tadigan qor
function lines(n,color,op){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*6),3));
 const o=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color,transparent:true,opacity:op,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));o.frustumCulled=false;scene.add(o);return o}
const streaks=lines(140,0xbfd4f5,0),sd=Array.from({length:140},()=>[(Math.random()-.5)*18,Math.random()*7,Math.random()*30]);
const DROPS=Math.min(screen.width,screen.height)<600?450:1000,rainLines=lines(DROPS,0xaec4e6,.18),
 drops=Array.from({length:DROPS},()=>[(Math.random()-.5)*36,Math.random()*14,(Math.random()-.5)*44]),splash=puffs(260,0xd5e4ff,.55,.05,.34,0);
function rainStep(dt){
 if(!rainOn||TH!==1)return;
 const A=rainLines.geometry.attributes.position,f=frame(P.z),fx=Math.sin(f.h),fz=-Math.cos(f.h),v=state==='race'?P.v:0,
  cx=camera.position.x+fx*14,cz=camera.position.z+fz*14,wrap=(a,c,w)=>c+((((a-c+w/2)%w)+w)%w)-w/2;
 drops.forEach((q,n)=>{q[1]-=22*dt;q[0]+=2.5*dt;if(q[1]<0)q[1]+=14;
  const x=wrap(q[0],cx,36),z=wrap(q[2],cz,44),close=(x-camera.position.x)**2+(z-camera.position.z)**2<90,y=close?-50:q[1];
  A.setXYZ(n*2,x,y,z);A.setXYZ(n*2+1,x-.05+fx*v*.012,y+.4,z+fz*v*.012)});
 A.needsUpdate=true;
 for(let k=Math.floor(dt*420+Math.random());k>0;k--){const a=place3(P.z-5+Math.random()*38,(Math.random()-.5)*14,.07);splash.add(a.x,a.y,a.z,0,0,0,.16+Math.random()*.14)}}
function exhaust(){const nitro=key.N&&P.n>0&&state==='race',f=frame(P.z),fx=Math.sin(f.h),fz=-Math.cos(f.h);
 const burn=state==='race'&&P.v>3&&((key.B&&P.v>15)||Math.abs(P.vx)>7||P.v<14||P.scrape>0);
 if(burn)for(const e of[-.95,.95]){if(Math.random()>.5)continue;const a=place3(P.z-1.6,P.x+e,.3);
  smoke.add(a.x,a.y,a.z,fx*P.v*.45+(Math.random()-.5)*2,.4+Math.random(),fz*P.v*.45+(Math.random()-.5)*2,.8+Math.random()*.7)}
 for(const e of[-.6,.6]){const a=place3(P.z-2.5,P.x+e,.47);
  if(nitro)fire.add(a.x,a.y,a.z,fx*P.v*.6,0,fz*P.v*.6,.14+Math.random()*.08);
  if(Math.random()<(P.v<20?.35:.12))smoke.add(a.x,a.y,a.z,fx*P.v*.4+(Math.random()-.5),.3,fz*P.v*.4+(Math.random()-.5),.7+Math.random()*.5)}}
let pi=0,si=0,combo=0;
const sparks=lines(120,0xffa326,1),spk=Array.from({length:120},()=>({l:0,x:0,y:-9,z:0,vx:0,vy:0,vz:0}));
function spark(s,lat,v){const f=frame(s),fx=Math.sin(f.h),fz=-Math.cos(f.h),a=place3(s,lat,.65);
 for(let i=0;i<4;i++){const q=spk[si=(si+1)%120],k=v*(.5+Math.random()*.4);Object.assign(q,{l:.2+Math.random()*.3,x:a.x,y:a.y,z:a.z,vx:fx*k+(Math.random()-.5)*7,vz:fz*k+(Math.random()-.5)*7,vy:Math.random()*4})}}
function emit(s,lat,v,n){const f=frame(s-2.2),fx=Math.sin(f.h),fz=-Math.cos(f.h),rx=-fz,rz=fx;
 for(let i=0;i<n;i++){const q=pow[pi=(pi+1)%pow.length],e=Math.random()<.5?-1:1,off=lat+e*(.95+Math.random()*.2);
  q.l=q.L=.4+Math.random()*.55;q.x=f.x+rx*off;q.z=f.z+rz*off;q.y=.15;const back=v*.55;
  q.vx=fx*back+rx*e*(1+Math.random()*2);q.vz=fz*back+rz*e*(1+Math.random()*2);q.vy=1+Math.random()*2.5}}
function snowStep(dt,t){
 const wx=(fbm(t*.35)-.5)*7,cx=camera.position.x,cz=camera.position.z,wrap=(v,c)=>c+((((v-c+30)%60)+60)%60)-30;
 flakes.forEach((f,k)=>{const p=f.geometry.attributes.position.array;
  for(let i=0;i<p.length;i+=3){p[i]=wrap(p[i]+(wx+Math.sin(t*1.3+i)*.5)*dt,cx);p[i+1]-=(1.4+k*.8+(i%7)*.12)*dt;if(p[i+1]<0)p[i+1]+=18;p[i+2]=wrap(p[i+2]+Math.cos(t+i)*.3*dt,cz)}
  f.geometry.attributes.position.needsUpdate=true});
 if(TH!==1&&Math.random()<dt*30){const q=P.z+Math.random()*60-4,a=place3(q,(Math.random()-.5)*18,.2),h=frame(q).h,w=3+Math.random()*4;drift.add(a.x,a.y,a.z,Math.cos(h)*w,.15,Math.sin(h)*w,1.4+Math.random())}
 for(const ch of TH?[]:chunks){const c=cabin(ch.s0),ahead=c.s-P.z;if(ahead>-15&&ahead<170&&Math.random()<dt*5){const a=place3(c.s+1.6,c.e*19+1.2,5.8);chim.add(a.x,a.y,a.z,.7+Math.random()*.4,.6,(Math.random()-.5)*.4,3+Math.random())}}
 chim.step(dt);rainStep(dt);splash.step(dt);drift.step(dt);powder.step(dt);smoke.step(dt);fire.step(dt);
 const v=state==='race'&&!calm?P.v:0,S=streaks.geometry.attributes.position,h=frame(P.z).h,hx=Math.sin(h),hz=-Math.cos(h),len=v*.035;
 streaks.material.opacity=TH?0:Math.max(0,Math.min(.16,(v-35)/220));
 sd.forEach((q,n)=>{q[2]-=v*1.3*dt;if(q[2]<0)q[2]+=30;const x=cx-hz*q[0]+hx*q[2],z=cz+hx*q[0]+hz*q[2];S.setXYZ(n*2,x,q[1],z);S.setXYZ(n*2+1,x+hx*len,q[1],z+hz*len)});S.needsUpdate=true;
 const b=sparks.geometry.attributes.position.array;
 spk.forEach((q,i)=>{if((q.l-=dt)>0){q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.vy-=14*dt}else q.y=-9;b.set([q.x,q.y,q.z,q.x-q.vx*.025,q.y-q.vy*.025,q.z-q.vz*.025],i*6)});
 sparks.geometry.attributes.position.needsUpdate=true;
}

/* ---------- shinalar izi ---------- */
const TN=800,trkGeo=new THREE.PlaneGeometry(.32,1.5);trkGeo.rotateX(-Math.PI/2);
const trk=new THREE.InstancedMesh(trkGeo,new THREE.MeshBasicMaterial({color:0x0a1224,transparent:true,opacity:.3,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}),TN),dum=new THREE.Object3D();
trk.frustumCulled=false;scene.add(trk);
let ti=0,lastTrk=0,camX=0,lastV=0,pitch=0;
function clearTracks(){dum.scale.setScalar(0);dum.updateMatrix();for(let i=0;i<TN;i++)trk.setMatrixAt(i,dum.matrix);trk.instanceMatrix.needsUpdate=true}
function addTrack(){const yaw=P.steer*.12+P.vx*.012,h=frame(P.z).h;
 for(const e of[-.9,.9]){dum.position.copy(place3(P.z-1.4,P.x+e,.04));dum.rotation.y=-h-yaw;dum.scale.setScalar(1);dum.updateMatrix();trk.setMatrixAt(ti=(ti+1)%TN,dum.matrix)}
 trk.instanceMatrix.needsUpdate=true}

/* ---------- map ---------- */
let mapPts=[],mapBg;
function buildMap(){
 const pts=route.filter((p,i)=>i*4>=40&&i*4<=LEN+40),xs=pts.map(p=>p.x),ys=pts.map(p=>p.z),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 const k=Math.min(160/(x1-x0||1),224/(y1-y0||1));
 mapPts=pts.map(p=>[96+(p.x-(x0+x1)/2)*k,128+(p.z-(y0+y1)/2)*k]);
 mapBg=document.createElement('canvas');mapBg.width=192;mapBg.height=256;const g=mapBg.getContext('2d');
 g.lineJoin=g.lineCap='round';for(const[c,w]of[['#8ea6c9',12],['#2b3950',7]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();mapPts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke()}
 const e=mapPts[mapPts.length-1];for(let i=0;i<4;i++){g.fillStyle=(i%3===0)?'#fff':'#111';g.fillRect(e[0]-8+(i%2)*8,e[1]-8+(i>>1)*8,8,8)}
}
function drawMap(){
 const g=$('map').getContext('2d');g.clearRect(0,0,192,256);g.drawImage(mapBg,0,0);
 const dot=(z,c,r)=>{const f=Math.max(0,Math.min(LEN,z))/4,i=Math.min(mapPts.length-2,f|0),a=mapPts[i],b=mapPts[i+1],u=f-i;g.fillStyle=c;g.beginPath();g.arc(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,r,0,7);g.fill()};
 for(const o of R)dot(o.z,o.col,5);dot(P.z,'#fff',10);dot(P.z,P.c.c,7);
}

/* ---------- sound ---------- */
let ac,snd=true,eng,eng2,engGain,windGain,skidGain,noiseBuf;
function noiseNode(type,freq,loop){const n=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();n.buffer=noiseBuf;n.loop=loop;f.type=type;f.frequency.value=freq;g.gain.value=0;n.connect(f).connect(g).connect(ac.destination);n.start();return{n,g}}
function thud(){if(!noiseBuf||!snd)return;const{n,g}=noiseNode('lowpass',300,false),t=ac.currentTime;g.gain.setValueAtTime(.8,t);g.gain.exponentialRampToValueAtTime(.001,t+.3);n.stop(t+.3)}
function audio(){try{ac=ac||new AudioContext();ac.resume();if(eng)return;
 eng=ac.createOscillator();eng.type='sawtooth';const lp=ac.createBiquadFilter();lp.frequency.value=420;engGain=ac.createGain();engGain.gain.value=0;eng.connect(lp).connect(engGain).connect(ac.destination);eng.start();
 const buf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const n=ac.createBufferSource();n.buffer=buf;n.loop=true;const bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=500;bp.Q.value=.6;windGain=ac.createGain();windGain.gain.value=0;n.connect(bp).connect(windGain).connect(ac.destination);n.start();
 noiseBuf=buf;skidGain=noiseNode('highpass',1800,true).g;
 eng2=ac.createOscillator();eng2.type='square';eng2.connect(lp);eng2.start();
}catch(e){}}
function hum(){if(!eng)return;const on=snd&&(state==='race'||state==='count'),G=[0,13,24,35,47,60,100],k=Math.max(1,G.findIndex(x=>x>P.v)),rpm=(P.v-G[k-1])/(G[k]-G[k-1]),f=42+k*5+rpm*70;
 eng.frequency.setTargetAtTime(f,ac.currentTime,.04);eng2.frequency.setTargetAtTime(f*.5,ac.currentTime,.04);
 if(!rainSnd&&noiseBuf)rainSnd=noiseNode('highpass',2600,true);if(rainSnd)rainSnd.g.gain.setTargetAtTime(rainOn&&TH===1&&on?.04:0,ac.currentTime,.3);
 skidGain.gain.setTargetAtTime(on?Math.min(.09,Math.abs(P.vx)*P.v/6000+(key.B&&P.v>10?.04:0)+(P.scrape>0?.12:0)):0,ac.currentTime,.08);engGain.gain.setTargetAtTime(on?.07:0,ac.currentTime,.08);windGain.gain.setTargetAtTime(on?.02+P.v/900:0,ac.currentTime,.2)}
function whoosh(){if(!noiseBuf||!snd)return;const{n,g}=noiseNode('bandpass',900,false),t=ac.currentTime;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.35,t+.08);g.gain.exponentialRampToValueAtTime(.001,t+.4);n.stop(t+.4)}
function toast(m){const e=$('toast');e.textContent=m;e.classList.remove('on');void e.offsetWidth;e.classList.add('on')}
function fanfare(win){if(!ac||!snd)return;const notes=win?[523,659,784,1047,784,1047]:[523,659,784];
 notes.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.16,len=i===notes.length-1?.7:.18;
  o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.25,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len)})}

/* ---------- celebration ---------- */
const fx=$('fx'),fg=fx.getContext('2d'),COL=['#ffcc33','#ff5a5f','#4fd8ff','#7cf29c','#c58bff','#ffffff'];
let bits=[],show=0,next=0,big=false;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,pick1=()=>COL[Math.random()*COL.length|0];
function party(win){if(calm)return;big=win;if(!win)return;show=5;next=0;
}
function firework(){const x=W*(.12+Math.random()*.76),y=H*(.08+Math.random()*.3),c=pick1();
 for(let i=0;i<60;i++){const a=i/60*6.283,v=60+Math.random()*120;bits.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:110,life:1+Math.random()*.6,c})}}
function effects(dt){
 const d=Math.min(devicePixelRatio||1,2);if(fx.width!==Math.round(W*d)||fx.height!==Math.round(H*d)){fx.width=W*d;fx.height=H*d}
 fg.setTransform(d,0,0,d,0,0);fg.clearRect(0,0,W,H);
 if(show>0){show-=dt;if(big&&(next-=dt)<0){next=.45;firework()}}
 bits=bits.filter(b=>(b.life-=dt)>0&&b.y<H+20);
 for(const b of bits){b.vy+=b.g*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;fg.fillStyle=b.c;
  if(b.paper){b.a+=dt*6;fg.fillRect(b.x+Math.sin(b.a)*8,b.y,9*Math.abs(Math.cos(b.a))+2,6)}
  else{fg.globalAlpha=Math.min(1,b.life);fg.beginPath();fg.arc(b.x,b.y,2.6,0,7);fg.fill();fg.globalAlpha=1}}
}

/* ---------- game ---------- */
// ---------- hududga mos to‘siqlar: har safar faqat bitta qator band bo‘ladi ----------
let O=[];const obsGroup=new THREE.Group();scene.add(obsGroup);
const stripeM=std({roughness:.5,map:canvasTex(256,64,g=>{g.fillStyle='#f4f4f4';g.fillRect(0,0,256,64);g.fillStyle='#d8141c';for(let x=-64;x<256;x+=64){g.beginPath();g.moveTo(x,64);g.lineTo(x+32,64);g.lineTo(x+96,0);g.lineTo(x+64,0);g.fill()}})});
const orangeM=std({color:lin(0xff6a10),roughness:.5}),barrelM=std({color:lin(0x9c3b1b),roughness:.55,metalness:.6});
const mesh=(g,geo,m,x,y,z,sx=1,sy=1,sz=1)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;g.add(o);return o};
// w: yarim kenglik, slow: urilganda qoladigan tezlik ulushi
const KINDS=[
 [{w:1.5,slow:.6,make:g=>{mesh(g,logG,woodM,0,.34,0,.9)}},
  {w:1.1,slow:.75,make:g=>{mesh(g,rockGeo,capM,0,.12,0,1.3,.55,1)}},
  {w:.9,slow:.65,make:g=>{mesh(g,rockGeo,rockMat,0,.35,0,.85,.85,.85)}}],
 [{w:1.1,slow:.88,make:g=>{for(const x of[-.75,0,.75]){mesh(g,new THREE.ConeGeometry(.24,.75,14),orangeM,x,.42,0);mesh(g,cube,darkM,x,0,0,.55,.06,.55);mesh(g,new THREE.CylinderGeometry(.1,.13,.12,14),whiteM,x,.45,0)}}},
  {w:1.4,slow:.65,make:g=>{mesh(g,cube,stripeM,0,.55,0,2.8,.45,.14);for(const x of[-1.1,1.1])mesh(g,cube,darkM,x,0,0,.12,.6,.5)}}],
 [{w:.9,slow:.9,roll:true,make:g=>{for(let i=0;i<4;i++)mesh(g,planeG,bushM,0,0,0,1.5,1.5,1).rotation.set(i*.8,i*1.6,i);g.position.y=.7}},
  {w:1.1,slow:.6,make:g=>{mesh(g,rockGeo,rockMat,0,.4,0,1.1,.9,1)}},
  {w:.9,slow:.72,make:g=>{for(const x of[-.45,.45])mesh(g,new THREE.CylinderGeometry(.4,.4,1.05,18),barrelM,x,.53,0)}}]];
function makeObstacles(){obsGroup.clear();O=[];
 for(let z=200;z<LEN-120;z+=100+Math.random()*60){const list=KINDS[TH],k=list[Math.random()*list.length|0],x=[-3.6,0,3.6][Math.random()*3|0],g=new THREE.Group();
  k.make(g);const y=g.position.y;g.position.copy(place3(z,x,y));g.rotation.y=-frame(z).h;obsGroup.add(g);
  O.push({z,x,x0:x,y,g,w:k.w,slow:k.slow,roll:k.roll,v:0,ob:true,fly:0,warned:false,hit:false})}}
function obstacles(dt){
 for(const o of O){const dz=o.z-P.z;if(dz<-60||dz>200)continue;
  if(o.fly>0){o.fly-=dt;o.g.position.x+=o.vx*dt;o.g.position.z+=o.vz*dt;o.g.position.y+=o.vy*dt;o.vy-=18*dt;o.g.rotation.x+=7*dt;o.g.rotation.z+=5*dt;if(o.fly<=0)o.g.visible=false;continue}
  if(o.hit)continue;
  if(o.roll){o.x=o.x0+Math.sin(time*1.1+o.z)*1.3;o.g.position.copy(place3(o.z,o.x,o.y+Math.abs(Math.sin(time*5+o.z))*.25));o.g.rotation.x+=dt*5}
  if(!o.warned&&dz<90&&dz>20&&Math.abs(o.x-P.x)<2.4){o.warned=true;toast('⚠ Oldinda to‘siq')}
  if(Math.abs(dz)<Math.max(2.6,P.v*dt)&&Math.abs(o.x-P.x)<.95+o.w){o.hit=true;P.v*=o.slow;P.hit=.35;thud();
   const f=frame(o.z),side=Math.sign(o.x-P.x)||1,sp=Math.max(12,P.v*.8);o.fly=1.1;o.vx=Math.sin(f.h)*sp+Math.cos(f.h)*side*9;o.vz=-Math.cos(f.h)*sp+Math.sin(f.h)*side*9;o.vy=6}
 }
}
function reset(newTrack){
 if(newTrack){seed=Math.random()*999;buildTrack()}
 const c=CARS[sel];
 P={x:-2.5,vx:0,scrape:0,draft:false,z:0,v:0,n:100,hit:0,steer:0,c};
 R=RC.map((col,i)=>({col,z:9+i*8,x:i%2?-3:3,tx:i%2?-3:3,v:0,max:54+i*1.5+Math.random()*3,t:Math.random()*4}));
 time=0;combo=0;for(const q of spk)q.l=0;setMine();camX=P.x*.82;lastV=pitch=lastTrk=0;clearTracks();for(const q of pow)q.l=0;makeObstacles();
}
const key={};
const map={ArrowLeft:'L',a:'L',ArrowRight:'R',d:'R',ArrowDown:'B',s:'B',' ':'N',ArrowUp:'N',w:'N'};
addEventListener('keydown',e=>{if(e.key==='Escape'||e.code==='KeyP'){state==='pause'?resume():pause();return}const k=map[e.key];if(k&&(state==='race'||state==='count')){key[k]=1;e.preventDefault()}});
addEventListener('keyup',e=>{const k=map[e.key];if(k)key[k]=0});
for(const k of'LRBN'){const b=$('b'+k);
 b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);key[k]=1});
 for(const ev of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>key[k]=0);
 b.addEventListener('contextmenu',e=>e.preventDefault())}
function update(dt){
 if(state==='count'){count-=dt;if(count<=0)state='race';return}
 if(state!=='race')return;
 time+=dt;
 const c=P.c,nitro=key.N&&P.n>0;
 P.n=Math.max(0,Math.min(100,P.n+(nitro?-35:5)*dt));
 let top=c.max+(nitro?18:0)+(P.draft?7:0);
 if(Math.abs(P.x)>HW-.8)top=25;
 if(key.B)P.v-=40*dt;else if(P.v<top)P.v+=c.acc*(nitro?1.8:1)*(1-.6*Math.min(1,(P.v/top)**2))*dt;
 if(P.v>top)P.v-=30*dt;
 P.v=Math.max(0,P.v);
 const turn=(key.R?1:0)-(key.L?1:0);P.steer+=(turn-P.steer)*Math.min(1,dt*9);
 P.vx+=(turn*c.turn*Math.min(1,P.v/20)-P.vx)*Math.min(1,dt*(TH?(key.B?5:8):(key.B?2.4:4.5)));
 P.x+=P.vx*dt-curve(P.z)*P.v*P.v*.22*dt;
 if(Math.abs(P.x)>HW+.6){P.x=Math.sign(P.x)*(HW+.6);P.vx=0}
 P.z+=P.v*dt;P.hit-=dt;
 P.draft=false;P.scrape-=dt;
 obstacles(dt);
 const L=4.6,WD=2.15,all=[...R,P],free=(r,x)=>!all.some(o=>o!==r&&Math.abs(o.x-x)<2.4&&o.z-r.z>-6&&o.z-r.z<15);
 for(const r of R){
  const gap=P.z-r.z,goal=P.c.max*[.8,.82,.83,.85,.86,.94,.97][R.indexOf(r)]+(gap>60?4:gap<-60?-6:0);
  r.v+=Math.max(-20*dt,Math.min(Math.max(10,P.c.acc*.7)*dt,goal-r.v));
  const block=all.find(o=>o!==r&&o.z>r.z&&o.z-r.z<14&&Math.abs(o.x-r.x)<2.3);
  r.t-=dt;
  if(block){const lane=[-3.6,0,3.6].filter(x=>free(r,x)).sort((a,b)=>Math.abs(a-r.x)-Math.abs(b-r.x))[0];
   if(lane!==undefined){r.tx=lane;r.t=1.5}if(block.z-r.z<8)r.v=Math.min(r.v,block.v)}
  else if(r.t<0){r.t=2+Math.random()*3;const x=[-3.6,0,3.6][Math.random()*3|0];if(free(r,x))r.tx=x}
  const near=O.filter(o=>!o.hit&&o.z>r.z-3&&o.z-r.z<60);let steer=3;
  if(near.some(o=>Math.abs(o.x-r.tx)<2.6)){const lane=[-3.6,0,3.6].filter(x=>!near.some(o=>Math.abs(o.x-x)<2.6)).sort((a,b)=>Math.abs(a-r.x)-Math.abs(b-r.x))[0];if(lane!==undefined){r.tx=lane;r.t=1}}
  if(near.length){steer=6;if(near.some(o=>Math.abs(o.z-r.z)<3&&Math.abs(o.x-r.x)<1.8))r.v*=1-1.5*dt}
  r.x+=Math.max(-steer*dt,Math.min(steer*dt,r.tx-r.x));r.z+=r.v*dt;
  for(const o of R){const x=r.x-o.x;if(o!==r&&Math.abs(x)<WD&&Math.abs(r.z-o.z)<L)r.x+=(Math.sign(x)||1)*dt*3}
  const dz=r.z-P.z,dx=r.x-P.x,ox=WD-Math.abs(dx),oz=L-Math.abs(dz),sg=Math.sign(dx)||1;
  if(ox>0&&oz>0){
   if(P.hit<=0){thud();P.hit=.35}
   r.touch=1;combo=0;
   if(ox<oz*.6){P.x-=sg*ox*.6;r.x+=sg*ox*.4;P.vx=-sg*2.5;P.v*=1-.3*dt;P.scrape=.12;spark((P.z+r.z)/2,P.x+sg*1.07,P.v)}
   else if(dz>0){const a=P.v,b=r.v;if(a>b){P.v=b*.92;r.v=b+(a-b)*.6}r.z=P.z+L;spark(P.z+2.3,P.x+dx/2,a)}
   else{r.v=P.v*.9;r.z=P.z-L;P.v+=2}
   r.tx=r.x=Math.max(-5,Math.min(5,r.x));
  }
  if(dz>L&&dz<18&&Math.abs(dx)<1.5&&P.v>25)P.draft=true;
  if(r.pd>0&&dz<=0){if(!r.touch&&Math.abs(dx)<3.3&&P.v-r.v>4){combo++;P.n=Math.min(100,P.n+12);toast('Yaqin o‘tish'+(combo>1?' ×'+combo:'')+'  +12 nitro');whoosh()}r.touch=0}
  r.pd=dz;
 }
 if(P.draft)P.n=Math.min(100,P.n+8*dt);
 if(P.z>=LEN)finish();
}
const rank=()=>1+R.filter(r=>r.z>P.z).length;
const fmt=t=>Math.floor(t/60)+':'+(t%60).toFixed(1).padStart(4,'0');
function put(car,s,lat,yaw){const f=frame(s);car.position.copy(place3(s,lat,.02));car.rotation.y=-f.h-yaw}
// in the menu the camera circles the chosen car
const fill=new THREE.DirectionalLight(0xdfe8ff,0);scene.add(fill,fill.target);
const orbit={a:.7,h:2.2,d:0,idle:0},touches=new Map();
const inGarage=()=>state==='menu'&&!$('garage').hidden;
const zoom=k=>orbit.d=Math.max(4.2,Math.min(13,orbit.d*k));
$('menu').addEventListener('pointerdown',e=>{if(!inGarage()||e.target.closest('button,#garage'))return;touches.set(e.pointerId,[e.clientX,e.clientY]);$('menu').setPointerCapture(e.pointerId)});
$('menu').addEventListener('pointermove',e=>{const o=touches.get(e.pointerId);if(!o)return;orbit.idle=4;
 if(touches.size===1){orbit.a-=(e.clientX-o[0])*.011;orbit.h=Math.max(.7,Math.min(5,orbit.h+(e.clientY-o[1])*.015))}
 else{const q=[...touches].find(v=>v[0]!==e.pointerId)[1],was=Math.hypot(o[0]-q[0],o[1]-q[1]),now=Math.hypot(e.clientX-q[0],e.clientY-q[1]);if(now>10)zoom(was/now)}
 touches.set(e.pointerId,[e.clientX,e.clientY])});
for(const n of['pointerup','pointercancel','lostpointercapture'])$('menu').addEventListener(n,e=>touches.delete(e.pointerId));
$('menu').addEventListener('wheel',e=>{if(inGarage()&&!e.target.closest('#garage')){e.preventDefault();orbit.idle=4;zoom(1+Math.sign(e.deltaY)*.08)}},{passive:false});
let prevT=0;
function showroom(t){
 const dt=Math.min(.05,t-prevT);prevT=t;
 const on=state==='menu'&&!$('menu').classList.contains('done');
 if(!on){fill.intensity=0;if(camera.view&&camera.view.enabled)camera.clearViewOffset();return}
 for(const m of rivals)m.visible=false;
 mine.rotation.x=mine.rotation.z=0;
 put(mine,P.z,0,0);
 const gar=inGarage(),wide=W>H,c=mine.position;
 if(!gar){orbit.d=0;orbit.h=2.2}else if(!orbit.d)orbit.d=H>W?10.2:7;
 if((orbit.idle-=dt)<=0&&!touches.size&&!calm)orbit.a+=dt*.22;
 const a=orbit.a,d=gar?orbit.d:H>W?10.6:8;
 camera.position.set(c.x+Math.sin(a)*d,gar?orbit.h:2.4,c.z+Math.cos(a)*d);camera.lookAt(c.x,.7,c.z);
 fill.intensity=gar?1.1:.5;fill.position.set(camera.position.x,camera.position.y+2,camera.position.z);fill.target.position.copy(c);
 camera.setViewOffset(W,H,wide?-W*.17:0,wide?0:H*(gar?.1:.05),W,H);
}
function render(dt,t){
 put(mine,P.z,P.x+(P.hit>0?Math.sin(t*60)*.08:0),P.steer*.12+P.vx*.012);
 const d=Math.max(dt,.001),race=state==='race',v=race?P.v:0;
 lastV=v;mine.rotation.order='YXZ';mine.rotation.x=mine.rotation.z=0;
 suspend(mine,dt,v,race?P.vx:0,race?curve(P.z):0,race?P.steer:0,race?v*.0001+(Math.abs(P.x)>HW-1?.035:0)+(P.hit>0?P.hit*.12:0):0);
 lights(mine,key.B&&state==='race',key.N&&P.n>0&&state==='race');
 for(const w of mine.userData.wheels)w.rotation.x-=P.v*dt/.42;
 rivals.forEach((m,i)=>{const r=R[i];m.visible=r.z-P.z>-12&&r.z-P.z<280;put(m,r.z,r.x,(r.tx-r.x)*.03);lights(m);for(const w of m.userData.wheels)w.rotation.x-=r.v*dt/.42;
  if(m.visible){const turn=Math.max(-1,Math.min(1,(r.tx-r.x)*.4));suspend(m,dt,race?r.v:0,race?turn*3:0,race?curve(r.z):0,turn*.6,race?r.v*.0001:0)}
  if(state==='race'&&m.visible&&r.z-P.z<50&&r.z-P.z>-4&&r.v>8)emit(r.z,r.x,r.v,1)});
 if(state==='race'&&P.v>6)emit(P.z,P.x,P.v,Math.abs(P.x)>HW-1?9:3);
 const tall=H>W;
 chase(d,v,race,tall);
 showroom(t);
 sky.position.set(camera.position.x,0,camera.position.z);
 rays.material.rotation=Math.sin(t*.07)*.12;rays.material.opacity=.5+Math.sin(t*.9)*.06;
 placeCascades();windT.value=t;
 head.position.copy(place3(P.z+1.5,P.x,1.1));head.target.position.copy(place3(P.z+25,P.x+P.steer*3,0));
 for(const c of chunks)c.g.visible=c.s1>P.z-30&&c.s0<P.z+320;
 if(state==='race'||state==='count')exhaust();
 life(t);environment(t);
 snowStep(dt,t);reflect();mirror();renderer.render(scene,camera);motionBlur(dt);
}
function loop(ms){
 const t=ms/1000,dt=Math.min(.05,t-last||0);last=t;
 update(dt);if(state!=='pause')render(dt,t);effects(dt);hum();
 $('cnt').textContent=state==='count'?Math.ceil(count):'';
 if(state!=='menu'){
  $('hP').textContent=rank()+'/8';$('hD').textContent=Math.max(0,LEN-P.z|0)+' m';$('hT').textContent=fmt(time);$('hS').textContent=Math.round(P.v*3.6);
  $('spd').style.setProperty('--p',Math.min(1,P.v/108));$('spd').classList.toggle('draft',P.draft);
  $('gear').textContent=P.draft?'Iz bo‘ylab':[13,24,35,47,60,999].findIndex(x=>x>P.v)+1+'-uzatma';
  $('prog').firstChild.style.width=Math.min(100,P.z/LEN*100)+'%';
  $('bN').textContent='TURBO';$('tbV').textContent=Math.round(P.n)+'%';$('tbI').style.width=P.n+'%';$('turbo').classList.toggle('on',!!(key.N&&P.n>0&&state==='race'));drawMap();
 }
 requestAnimationFrame(loop);
}

/* ---------- screens ---------- */
const hideRace=v=>{for(const i of['hud','pad','map','pz','spd','prog','turbo'])$(i).hidden=v};
function finish(){
 state='menu';const p=rank();let best,rec=false;
 try{best=+localStorage.getItem('qorliBest3d'+TH)||0;if(!best||time<best){rec=!!best;best=time;localStorage.setItem('qorliBest3d'+TH,time)}}catch(e){}
 $('title').textContent=p===1?"G'alaba":p+"-o'rin";
 $('msg').textContent='Vaqtingiz: '+fmt(time)+(best?'. Eng yaxshi natija: '+fmt(best):'')+(p===1?'':". Nitroni to'g'ri yo'lda ishlating!");
 $('go').textContent='Yana poyga';$('menu').hidden=false;hideRace(true);
 const top3=p<=3;$('win').hidden=!top3;screen_('done');$('rec').hidden=!rec;
 if(top3){$('metal').setAttribute('fill',['#ffcc33','#cfd8e6','#d98a4a'][p-1]);$('num').textContent=p;$('wcar').src=THUMB[P.c.c];party(p===1);fanfare(p===1)}
}
function start(){bits=[];show=0;for(const k in key)key[k]=0;state='count';count=3;$('menu').hidden=true;hideRace(false);$('go').blur()}
function toMenu(){bits=[];show=0;state='menu';reset(true);hideRace(true);$('menu').hidden=false;$('win').hidden=$('rec').hidden=true;screen_('main');$('title').textContent='Qorli poyga';$('msg').textContent='3 km oqshomgi trassa · 7 ta raqib';$('go').textContent='Poygani boshlash'}
function pause(){if(state!=='race'&&state!=='count')return;back=state;state='pause';for(const k in key)key[k]=0;$('pause').hidden=false;$('res').focus()}
function resume(){if(state!=='pause')return;state=back;$('pause').hidden=true;$('res').blur();audio()}
$('go').onclick=()=>{audio();reset($('go').textContent==='Yana poyga');start()};
$('pick').onclick=toMenu;
$('pz').onclick=()=>{$('pz').blur();pause()};$('res').onclick=resume;
$('again').onclick=()=>{$('pause').hidden=true;reset(false);start()};
$('home').onclick=()=>{$('pause').hidden=true;toMenu()};
$('shd').onclick=()=>{const on=!moonLight.castShadow;cas.forEach((l,i)=>{l.castShadow=on;if(i)l.visible=on});$('shd').textContent='Soyalar: '+(moonLight.castShadow?'yoqilgan':"o'chirilgan");renderer.render(scene,camera)};
$('snd').onclick=()=>{snd=!snd;$('snd').textContent='Ovoz: '+(snd?'yoqilgan':"o'chirilgan")};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
addEventListener('blur',()=>{for(const k in key)key[k]=0;pause()});

size();
// [nom, filtr, rang qatlami, chekka qorayishi]
// [filtr, rang qatlami, chekka qorayishi]
const CINE=[['contrast(1.16) saturate(.96) brightness(1.04)','linear-gradient(to bottom,rgba(15,100,190,.55),rgba(128,128,128,0) 50%,rgba(255,150,70,.42))',.55],
 ['contrast(1.15) saturate(1.1) brightness(1.02)','linear-gradient(to bottom,rgba(0,135,170,.52),rgba(128,128,128,0) 46%,rgba(255,135,45,.5))',.55],
 ['contrast(1.16) saturate(1.1) sepia(.12)','linear-gradient(to bottom,rgba(30,120,170,.4),rgba(255,170,60,.35) 55%,rgba(210,90,30,.45))',.5]];
const GRADES=[
 ['Kinofilm','none','none',0],
 ['Tiniq','contrast(1.12) saturate(1.22) brightness(1.04)','none',.22],
 ['Kino','contrast(1.12) saturate(1.08) brightness(1.02)','linear-gradient(to bottom,rgba(0,150,190,.6),rgba(128,128,128,0) 48%,rgba(255,140,50,.55))',.6],
 ['Sovuq','contrast(1.1) saturate(.82) brightness(1.04)','linear-gradient(rgba(60,130,255,.55),rgba(90,170,255,.35))',.5],
 ['Issiq','contrast(1.08) saturate(1.18) sepia(.12)','linear-gradient(rgba(255,120,60,.45),rgba(255,180,80,.4))',.5],
 ['Tabiiy','none','none',0]];
let grade=0;try{grade=(+localStorage.getItem('qorliRang3')||0)%GRADES.length}catch(e){}
const GRAIN="url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.85' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='.07'/%3E%3C/svg%3E\")";
function setGrade(){let[n,f,t,v]=GRADES[grade];const e=$('grade');if(!grade)[f,t,v]=CINE[TH];e.style.setProperty('--bar','0%');$('c').style.filter=f;e.style.setProperty('--tint',t);e.style.setProperty('--vig',v);e.style.backgroundImage='none';$('grd').textContent='Rang: '+n}
$('grd').onclick=()=>{grade=(grade+1)%GRADES.length;setGrade();try{localStorage.setItem('qorliRang3',grade)}catch(e){}};
setGrade();
const rflText=()=>$('rfl').textContent='Akslar: '+(reflOn?'yoqilgan':'o‘chirilgan');rflText();
$('rfl').onclick=()=>{reflOn=!reflOn;try{localStorage.setItem('qorliAks',reflOn?'1':'0')}catch(e){}setMine();rflText()};
const mblText=()=>$('mbl').textContent='Harakat xiralashuvi: '+(blurOn?'yoqilgan':'o‘chirilgan');mblText();
$('mbl').onclick=()=>{blurOn=!blurOn;try{localStorage.setItem('qorliBlur',blurOn?'1':'0')}catch(e){}mblText()};
const showOpts=v=>{$('opts').hidden=!v;$('set').setAttribute('aria-expanded',v)};
$('set').onclick=()=>showOpts($('opts').hidden);
for(const id of['res','again','home'])$(id).addEventListener('click',()=>showOpts(false));
const paintUI=()=>{for(const b of $('finish').children)b.setAttribute('aria-pressed',+b.dataset.v===PAINT.f);for(const b of $('tints').children)b.setAttribute('aria-pressed',b.dataset.v===PAINT.t);for(const b of $('neon').children)b.setAttribute('aria-pressed',b.dataset.v===PAINT.n)};
const paintBtn=(box,v,label,color)=>{const b=document.createElement('button');b.type='button';b.dataset.v=v;b.setAttribute('aria-label',label);if(color!==undefined)b.style.setProperty('--c',color);else b.textContent=label;
 b.onclick=()=>{if(box==='finish')PAINT.f=v;else if(box==='neon')PAINT.n=v;else PAINT.t=v;try{localStorage.setItem('qorliBoyoq',JSON.stringify(PAINT))}catch(e){}setMine();paintUI()};$(box).append(b)};
FINISH.forEach((f,i)=>paintBtn('finish',i,f[0]));
paintBtn('tints','','Asl rang','conic-gradient(#5e0b12,#7a5410,#0c2f22,#14233f,#241447,#5e0b12)');
[['#5e0b12','To‘q qizil'],['#0d2148','To‘q ko‘k'],['#0b3326','Zumrad'],['#2a1446','Binafsha'],['#0a0b0e','Qora'],['#4a4f57','Grafit'],['#c9ced6','Kumush'],['#eef0f3','Oq'],['#8a5a14','Bronza']].forEach(([c,n])=>paintBtn('tints',c,n,c));
[['','Neon o‘chiq','#222833'],['#1f8fff','Ko‘k neon'],['#ff2d95','Pushti neon'],['#27ff8a','Yashil neon'],['#ff7a18','To‘q sariq neon'],['#a34dff','Binafsha neon'],['#ff2b2b','Qizil neon']].forEach(([c,n,show])=>{paintBtn('neon',c,n,show||c);const b=$('neon').lastChild;if(!c)b.textContent='✕';else b.style.boxShadow='0 0 8px '+c});
paintUI();
const wetText=()=>$('wet').textContent='Ho‘l yo‘l: '+(wetOn?'yoqilgan':'o‘chirilgan');wetText();
$('wet').onclick=()=>{wetOn=!wetOn;try{localStorage.setItem('qorliHol',wetOn?'1':'0')}catch(e){}wetText()};
const rainText=()=>$('rain').textContent='Yomg‘ir: '+(rainOn?'yoqilgan':'o‘chirilgan');rainText();
$('rain').onclick=()=>{rainOn=!rainOn;try{localStorage.setItem('qorliYomgir',rainOn?'1':'0')}catch(e){}weather();rainText()};
$('camb').onclick=nextCam;camText();
function screen_(n){$('maps').hidden=n!=='main';$('main').hidden=n==='garage';$('garage').hidden=n!=='garage';$('gbtn').hidden=n==='done';$('pick').hidden=n!=='done';
 $('menu').classList.toggle('gar',n==='garage');$('menu').classList.toggle('done',n==='done')}
function info(){const c=CARS[sel],set=(i,v)=>$(i).style.width=Math.round(v*100)+'%';set('s1',(c.max-48)/34);set('s2',c.acc/23);set('s3',c.turn/16);
 $('curN').textContent=$('gN').textContent=c.n;$('gT').textContent=c.d+' · '+(sel+1)+'/'+CARS.length;
 [...$('cars').children].forEach((e,j)=>e.setAttribute('aria-pressed',j===sel))}
function choose(i){sel=(i+CARS.length)%CARS.length;reset(false);info()}
CARS.forEach((c,i)=>{
 THUMB[c.c]=thumb(c.c,c.s);
 const b=document.createElement('button');b.style.setProperty('--c',c.c);b.setAttribute('aria-label',c.n);b.onclick=()=>choose(i);$('cars').append(b);
});
$('prev').onclick=()=>choose(sel-1);$('next').onclick=()=>choose(sel+1);
for(const b of document.querySelectorAll('#tabs [data-t]'))b.onclick=()=>{for(const o of document.querySelectorAll('#tabs [data-t]'))o.setAttribute('aria-selected',o===b);for(const t of document.querySelectorAll('#garage .tab'))t.hidden=t.dataset.t!==b.dataset.t;$('garage').classList.remove('mini');$('eye').textContent='▾'};
$('eye').onclick=()=>{$('eye').textContent=$('garage').classList.toggle('mini')?'▴':'▾'};
$('gbtn').onclick=()=>screen_('garage');$('back').onclick=()=>screen_('main');
addEventListener('keydown',e=>{if(!$('garage').hidden&&state==='menu'){if(e.key==='ArrowLeft')choose(sel-1);if(e.key==='ArrowRight')choose(sel+1)}});
info();
for(const b of $('maps').children)b.onclick=()=>setTheme(+b.dataset.m);
setTheme(TH);requestAnimationFrame(loop);
}
