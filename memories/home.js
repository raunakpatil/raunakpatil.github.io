// the doors, standing in one dark place, with a single current of light running past all of them
const $=s=>document.querySelector(s),root=document.body,row=$('main'),A=[...document.querySelectorAll('.memory')],n=A.length,cv=$('canvas'),calm=matchMedia('(prefers-reduced-motion: reduce)').matches,touch=matchMedia('(pointer: coarse)').matches;
const gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
let LOB=[.635,.575];   // how tall the door stands in the memory's own opening view, and where its middle is
let last=performance.now();
const W=.776,TH=1.958,FOV=.62,T=Math.tan(FOV/2);let vw=1,vh=1,pitch=300,pad=0,ppu=200,dist=5,camY=.8,dpr=1,fits=false,sel=-1,leave=-1,leaveT=0;
const door=A.map((a,i)=>({a,i,n:+a.dataset.n,m:+a.dataset.hinge,light:a.dataset.light.split(',').map(Number),base:a.dataset.base.split(',').map(Number),open:0,near:0,hover:false,yaw:0}));
// ---- the page around it: every link sits exactly over its door
function layout(){vw=innerWidth;vh=innerHeight;LOB=vw<vh?[.489,.567]:[.635,.575];const hd=Math.min(vh*.56,vw*1.18);ppu=hd/TH;pitch=Math.round(Math.max(hd*W/TH*1.36,Math.min(vw*.24,hd*.80)));fits=pitch*n<=vw;pad=fits?(vw-pitch*n)/2:(vw-pitch)/2;dist=vh/2/T/ppu;camY=.90;const st=document.documentElement.style;st.setProperty('--pitch',pitch+'px');st.setProperty('--pad',pad+'px');root.classList.toggle('fits',fits);
  st.setProperty('--name',Math.round(vh/2+camY*ppu+Math.max(20,vh*.032))+'px');dpr=Math.min(devicePixelRatio||1,touch?2:1.75);cv.width=Math.round(vw*dpr);cv.height=Math.round(vh*dpr)}
layout();addEventListener('resize',()=>{const k=Math.round(at());layout();if(!fits)row.scrollLeft=k*pitch});
const at=()=>(row.scrollLeft+vw/2-pad-pitch/2)/pitch;                       // which door is in the middle, as a number
try{const k=+sessionStorage.getItem('door');if(k&&!fits)row.scrollLeft=k*pitch}catch{}
door.forEach(d=>{d.a.addEventListener('pointerenter',e=>{d.hover=e.pointerType==='mouse'});d.a.addEventListener('pointerleave',()=>{d.hover=false});d.a.addEventListener('focus',()=>{if(!fits&&d.a.matches(':focus-visible'))d.a.scrollIntoView({inline:'center',block:'nearest',behavior:calm?'auto':'smooth'})});
  d.a.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.button)return;try{sessionStorage.setItem('door',d.i)}catch{}if(!gl||calm)return;e.preventDefault();if(leave>=0)return;leave=d.i;leaveT=0;root.classList.add('leaving');setTimeout(()=>{location.href=d.a.href},1700)})});
addEventListener('keydown',e=>{const s=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!s||e.metaKey||e.ctrlKey||e.altKey)return;e.preventDefault();const f=A.indexOf(document.activeElement),k=Math.max(0,Math.min(n-1,f<0?(fits?(s>0?0:n-1):Math.round(at())+s):f+s));A[k].focus()});
row.addEventListener('wheel',e=>{if(fits||Math.abs(e.deltaX)>Math.abs(e.deltaY)||e.ctrlKey)return;e.preventDefault();if(row._w>performance.now())return;row._w=performance.now()+420;row.scrollTo({left:(Math.round(at())+Math.sign(e.deltaY))*pitch,behavior:'smooth'})},{passive:false});
let mx=0,my=0;addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mx=e.clientX/vw-.5;my=e.clientY/vh-.5}});
addEventListener('pageshow',e=>{if(e.persisted){leave=-1;leaveT=0;root.classList.remove('leaving');last=performance.now()}});
if(!gl)root.classList.add('flat');else start().catch(()=>root.classList.add('flat'));

async function start(){
  const HEAD=`#version 300 es
precision highp float;
uniform vec3 uCam;uniform vec2 uProj;uniform vec2 uRes;uniform float uT,uIn,uDpr,uSink;uniform vec2 uPar;out vec3 vC;
const int N=${n};uniform vec4 uD[N];uniform vec3 uL[N];   // each door: x, turn, how far it is open, how present it is
vec3 see(vec3 P){vec3 q=P-uCam;q.xy-=uPar*P.z;return q;}   // looking around moves what is near and far; the doors stay over their names
void put(vec3 P,float r,vec3 c,float blur){vec3 q=see(P);float top=max(c.r,max(c.g,c.b));c*=1.12*(1.-exp(-top*1.05))/max(top,.001);float z=max(-q.z,.05),f=uProj.y*uRes.y*.5,px=2.*r*f/z,coc=abs(1./z-1./uCam.z)*f*blur,s=clamp(sqrt(px*px+coc*coc),1.5*uDpr,30.*uDpr);vC=c*min(px*px/(s*s),1.)*smoothstep(.3,1.2,z);gl_Position=vec4(q.xy*uProj,-1.002*q.z-.2002*.5,-q.z);gl_PointSize=s;if(max(vC.r,max(vC.g,vC.b))<.004)gl_Position=vec4(2.,2.,2.,1.);}
vec3 stand(vec3 p,vec4 d){float c=cos(d.y),s=sin(d.y);return vec3(p.x*c+p.z*s+d.x,p.y,p.z*c-p.x*s);}
vec3 swing(vec3 p,float m,float o){float c=cos(o),s=sin(o),h=m*${(W/2).toFixed(3)};float x=p.x-h;return vec3(h+x*c-p.z*s*m,p.y,p.z*c-abs(x)*s);}
vec3 flow(vec3 q,float t){vec3 a=q+.7*vec3(sin(q.y*1.7+t*.31),sin(q.z*1.5-t*.27),sin(q.x*1.6+t*.23));return vec3(sin(a.y*2.1+t*.40)+cos(a.z*1.7-t*.21),sin(a.z*2.3+t*.33)+cos(a.x*1.9+t*.17),sin(a.x*2.2-t*.36)+cos(a.y*1.6+t*.25))*.5;}
`,FS=`#version 300 es
precision highp float;in vec3 vC;out vec4 o;void main(){vec2 e=gl_PointCoord-.5;float d=dot(e,e)*4.;if(d>1.)discard;o=vec4(vC*(exp(-d*3.4)-.033),1.);}`;
  const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x},prog=(v,f=FS)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));for(const[i,a]of['aP','aC','aR','aS'].entries())gl.bindAttribLocation(p,i,a);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const k=gl.getActiveUniform(p,i).name;u[k.replace('[0]','')]=gl.getUniformLocation(p,k)}return{p,u}};
  // the doors themselves. Each star drifts in from the current once, then stays
  const doorP=prog(HEAD+`in vec3 aP;in vec4 aC;in vec4 aR;uniform int uK;uniform float uM,uFlip,uS;uniform vec3 uTint,uBase;
void main(){vec4 d=uD[uK];vec3 c=aC.rgb,p=aP*2.047938;float kind=floor(aC.a*255.+.5);
 bool fr=kind>2.5&&kind<3.5,gr=kind>3.5;if(!fr&&!gr)p.x+=uM*${(W/2).toFixed(3)};if(gr&&uS>.5&&abs(p.x)<.18&&(abs(p.y-1.52)<.09||abs(p.y-1.02)<.045)){gl_Position=vec4(2.);gl_PointSize=1.;vC=vec3(0.);return;}if(gr)c=uBase*(.72+.56*aR.x);vec3 q=fr?p:swing(p,uM,d.z*1.05);vec3 P=stand(q,d);
 float f=smoothstep(aR.w*.55,aR.w*.55+.45,uIn*1.0),un=1.-f;P+=un*(flow(P*1.2+aR.xyz,uT)*1.1*(.3+aR.y)+vec3(-2.2*un*(.3+aR.x),.5*(aR.z-.5),-.8*aR.y));
 float l=dot(c,vec3(.3,.59,.11)),sat=length(c-l);vec3 col=mix(vec3(.94,.95,1.)*(.10+pow(l,1.7)*.95),pow(max(vec3(l)+(c-l)*1.8,0.),vec3(1.25))*1.15,smoothstep(.03,.20,sat));if(kind>.5&&kind<1.5)col=col*1.5+.07;if(kind>1.5&&kind<2.5)col=pow(c,vec3(1.6))*.80;if(fr)col=vec3(.98,.88,.72)*.62;
 float big=step(.986,aR.y),b=(.40+1.15*aR.z*aR.z+big*1.7)*(.80+.34*sin(uT*(.6+1.9*aR.x)+aR.w*50.));
 b*=mix(.44,1.,d.w)*smoothstep(0.,.11,d.w);col=mix(col,col*(.55+uTint*1.0),(fr?.65:.18)*d.w)+un*f*vec3(1.,.8,.55)*.7;
 float r=(.0036+.0026*aR.y+.0030*big)*(gr?.62:kind>1.5&&!fr?.40:1.);
 if(uFlip>.5){float dep=P.y;P.x+=sin(dep*26.+uT*1.3)*.012*(.3+dep)+sin(dep*9.-uT*.7)*.014*dep;P.y=-P.y-.012;b*=.27*exp(-dep*1.5);r*=1.5;}
 put(P,r,col*b*2.5*smoothstep(0.,.25,f),.004);}`);
  // solid black behind each leaf, so nothing shows through it
  const wallP=prog(HEAD+`in vec2 aP;uniform int uK;uniform float uM;uniform vec3 uBase;void main(){vec4 d=uD[uK];vec3 p=vec3(aP.x*${W.toFixed(3)},aP.y*${TH.toFixed(3)}+.012,.012);vec3 P=see(stand(swing(p,uM,d.z*1.05),d));vC=pow(uBase,vec3(1.5))*.17*d.w*(.75+.35*aP.y)*smoothstep(.75,1.,uIn);gl_Position=vec4(P.xy*uProj,-1.002*P.z-.1001,-P.z);gl_PointSize=1.;}`,`#version 300 es
precision highp float;in vec3 vC;out vec4 o;void main(){o=vec4(vC,1.);}`);
  // the current: long strands of light that run past every door and part around it, taking on a little of each one's colour
  const flowP=prog(HEAD+`in vec4 aR;in vec4 aS;uniform float uSpan;
void main(){float dep=aS.z,sp=(.10+.16*aS.w)*(1.+.3*aR.x),X=mod(aR.w*uSpan+uT*sp-uCam.x*1.,uSpan)-uSpan*.5+uCam.x,z=mix(-4.6,.9,dep*dep*.35+dep*.65);float k=aS.x*6.2832;
 float y=.95+(aS.y-.5)*3.6+.34*sin(X*.62+k+uT*.05)+.17*sin(X*1.35-k*2.+uT*.07)+.07*sin(X*3.1+k*3.);vec3 P=vec3(X,y,z+.35*sin(X*.8+k*1.7));
 vec3 g=aR.xyz-.5;P+=g*abs(g)*(.05+.55*aS.w*aS.w*aS.w)*vec3(.4,1.,1.);P+=flow(P*.8,uT*.6)*.10;vec3 tint=vec3(.40,.55,1.);float w=0.,pas=0.;
 for(int i=0;i<N;i++){vec2 e=vec2(P.x-uD[i].x,(P.y-.98)*.62);float r2=dot(e,e),a=exp(-r2*2.1)*uD[i].w;P.xy+=normalize(e+.001)*vec2(1.,1.5)*.42*exp(-r2*3.2)*smoothstep(-2.6,-.3,P.z);tint=mix(tint,uL[i],a*.80);w=max(w,a);pas+=exp(-r2*7.)*smoothstep(-.5,.4,P.z);}
 float pu=pow(.5+.5*sin(X*1.7-uT*.30+k*4.),3.),big=step(.988,aR.y);tint=mix(tint,vec3(1.,.66,.34),step(.62,fract(aS.x*7.3+aS.y*3.1))*.75*(1.-w));vec3 c=mix(tint,vec3(1.,.93,.84),.10+.30*aR.z*aR.z*aR.z);
 float b=(.16+1.5*pu)*(.45+2.0*aR.z*aR.z*aR.z)*(1.+1.1*w)*(1.-clamp(pas,0.,.97))*smoothstep(uSpan*.5,uSpan*.36,abs(X-uCam.x))*smoothstep(0.,.35,uIn+.12)*(1.-uSink);
 float under=step(P.y,0.);P.y=mix(P.y,P.y*.45,under);b*=mix(1.,.30,under);put(P,mix(.0034+.0042*aR.z*aR.z,.0115,big),c*b*mix(1.,.5,big)*1.5,.010);}`);
  // what is behind a door that stands ajar: warm motes drifting out, and their light on the ground
  const glowP=prog(HEAD+`in vec4 aR;in vec4 aS;uniform int uK;
void main(){vec4 d=uD[uK];float o=smoothstep(.02,.42,d.z);if(o<=0.){gl_Position=vec4(2.);gl_PointSize=1.;vC=vec3(0.);return;}float a=fract(aS.x+uT*(.05+.05*aR.y));vec3 P,c=mix(uL[uK],vec3(1.,.92,.80),.25+.4*aR.z);float b,r;
 if(aS.y<.62){float z=mix(-1.6,.10,a);P=vec3((aR.x-.5)*.75,.03+aR.w*1.88,z);P+=flow(P*1.6+aR.xyz,uT)*.05;b=sin(3.1416*a)*(.35+1.9*aR.z*aR.z);r=.0045+.005*aR.y;vec3 q=P;if(abs(q.x)>.375||q.y>1.94)b=0.;}
 else if(aS.y<.90){float z=.02+1.5*aR.w*aR.w;P=vec3((aR.x-.5)*(.74+z*.9),.004,z);b=exp(-z*2.1)*(.35+1.5*aR.z)*(.75+.25*sin(uT*.9+aR.y*40.));r=.0052;}
 else{P=vec3((aR.x-.5)*.8,.1+aR.w*1.9+a*.25,.05+a*.9);P+=flow(P*1.3+aR.xyz*2.,uT)*.12*(.3+a);b=sin(3.1416*a)*(.3+1.6*aR.z);r=.0040;}
 put(stand(P,d),r,c*b*o*1.5*(1.-uSink),.006);}`);
  // a soft bloom of light in the gap
  const hazeP=prog(HEAD+`in vec2 aP;out vec2 q;uniform int uK;void main(){vec4 d=uD[uK];q=aP;vec3 P=see(stand(vec3(aP.x*1.7,.98+aP.y*1.9,-.62),d));vC=uL[uK]*(.022*d.w+.17*smoothstep(0.,.5,d.z))*(1.-uSink)*smoothstep(.3,1.,uIn);gl_Position=vec4(P.xy*uProj,-1.002*P.z-.1001,-P.z);gl_PointSize=1.;}`,`#version 300 es
precision highp float;in vec3 vC;in vec2 q;out vec4 o;void main(){float r=dot(q,q);if(r>1.)discard;float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);o=vec4(vC*pow(1.-r,2.6)+(n-.5)/255.,1.);}`);
  // the sign and the number plate: drawn whole, so they can be read, with only a little glimmer over them
  const signP=prog(HEAD+`in vec2 aP;out vec2 q;uniform int uK;uniform float uM;uniform vec4 uBox;void main(){vec4 d=uD[uK];q=vec2(aP.x+.5,1.-aP.y);vec3 P=see(stand(swing(vec3(uBox.x+aP.x*uBox.z,uBox.y+(aP.y-.5)*uBox.w,.0335),uM,d.z*1.05),d));vC=vec3(mix(.42,.98,d.w)*smoothstep(0.,.11,d.w)*smoothstep(.72,1.,uIn));gl_Position=vec4(P.xy*uProj,-1.002*P.z-.1001,-P.z);gl_PointSize=1.;}`,`#version 300 es
precision highp float;in vec3 vC;in vec2 q;uniform sampler2D uTx;out vec4 o;void main(){vec4 t=texture(uTx,q,-.7);o=vec4(t.rgb*t.a*vC,t.a*step(.01,vC.r));}`),signs=[];
  door.forEach((d,i)=>{for(const s of(d.a.dataset.signs||'').split(';').filter(Boolean)){const[u,...b]=s.split(','),im=new Image(),tx=gl.createTexture();im.onload=()=>{gl.bindTexture(gl.TEXTURE_2D,tx);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);const x=gl.getExtension('EXT_texture_filter_anisotropic');if(x)gl.texParameterf(gl.TEXTURE_2D,x.TEXTURE_MAX_ANISOTROPY_EXT,8);signs.push({i,d,tx,b:b.map(Number)})};im.src=u}});
  const vao=(b)=>{const v=gl.createVertexArray();gl.bindVertexArray(v);for(const[i,data,s,t,norm,st=0,off=0]of b){const B=data instanceof WebGLBuffer?data:gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,B);if(B!==data)gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,s,t,norm,st,off)}return v};
  const bytes=k=>{const u=new Uint8Array(k);for(let i=0;i<k;i+=65536)crypto.getRandomValues(u.subarray(i,Math.min(k,i+65536)));return u};
  const FN=touch?30000:84000,GN=touch?3600:6000,seeds=(count,K)=>{const u=new Uint16Array(count*4),st=Array.from({length:K},()=>[Math.random(),Math.random(),Math.random(),Math.random()].map(v=>v*65535));for(let i=0;i<count;i++)u.set(st[(Math.random()**1.25*K)|0],i*4);return u},rnd16=k=>new Uint16Array(bytes(k*8).buffer);
  const flowV=vao([[2,rnd16(FN),4,gl.UNSIGNED_SHORT,true],[3,seeds(FN,touch?44:84),4,gl.UNSIGNED_SHORT,true]]),glowV=vao([[2,rnd16(GN),4,gl.UNSIGNED_SHORT,true],[3,rnd16(GN),4,gl.UNSIGNED_SHORT,true]]);
  const q=(a,b,c,d)=>new Float32Array([a,b,c,b,c,d,a,b,c,d,a,d]),wallV=vao([[0,q(-.5,0,.5,1),2,gl.FLOAT,false]]),hazeV=vao([[0,q(-1,-1,1,1),2,gl.FLOAT,false]]);
  // the frame: a thin line of stars around each door
  const FR=touch?5200:8000,fp=new Int16Array(FR*3),fc=new Uint8Array(FR*4);for(let i=0;i<FR;i++){const L=TH+.03,s=Math.random()*(2*L+W+.06),t=Math.random()*.015,z=Math.random()*.05,h=W/2+.008;let x,y;if(s<L){x=-h-t;y=s}else if(s<2*L){x=h+t;y=s-L}else{x=s-2*L-W/2-.03;y=TH+.012+t}fp.set([x*16000,y*16000,(Math.random()<.6?.05:z)*16000],i*3);fc.set([255,230,190,3],i*4)}
  const frameV=vao([[0,fp,3,gl.SHORT,true],[1,fc,4,gl.UNSIGNED_BYTE,true],[2,bytes(FR*4),4,gl.UNSIGNED_BYTE,true]]);
  // fine stars over the whole panel, in the door's own colour
  const GR=touch?16000:34000,gp=new Int16Array(GR*3),gc=new Uint8Array(GR*4).fill(4);for(let i=0;i<GR;i++)gp.set([(Math.random()-.5)*W*16000,(.012+Math.random()*(TH-.012))*16000,.030*16000],i*3);const grainV=vao([[0,gp,3,gl.SHORT,true],[1,gc,4,gl.UNSIGNED_BYTE,true],[2,bytes(GR*4),4,gl.UNSIGNED_BYTE,true]]);
  const bin=await(await fetch('doors.bin?v=4')).arrayBuffer(),all=gl.createBuffer(),mx_=Math.max(...door.map(d=>d.n)),rb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,all);gl.bufferData(gl.ARRAY_BUFFER,bin,gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,rb);gl.bufferData(gl.ARRAY_BUFFER,bytes(mx_*4),gl.STATIC_DRAW);
  let off=0;for(const d of door){d.v=vao([[0,all,3,gl.SHORT,true,10,off],[1,all,4,gl.UNSIGNED_BYTE,true,10,off+6],[2,rb,4,gl.UNSIGNED_BYTE,true]]);off+=d.n*10}
  const uD=new Float32Array(n*4),uL=new Float32Array(door.flatMap(d=>d.light));let t=calm?20:0,born=calm?9:0,cx=null,px=0,py=0,ft=16,thin=1;const ease=x=>x*x*(3-2*x),mix=(a,b,k)=>a+(b-a)*k;last=performance.now();
  function frame(now){requestAnimationFrame(frame);if(document.hidden){last=now;return}const raw=now-last,dt=Math.min(.05,raw/1000);last=now;ft+=(Math.min(raw,100)-ft)*.04;if(born>3){if(ft>24)thin=Math.max(.45,thin-.004);else if(ft<18)thin=Math.min(1,thin+.001)}t+=dt*(calm?.25:1);born+=dt;const D=pitch/ppu,c=at();if(leave>=0)leaveT=Math.min(1,leaveT+dt/1.6);const L=ease(leaveT);
    px+=((leave>=0?0:mx)-px)*(1-Math.exp(-dt*2.5));py+=((leave>=0?0:my)-py)*(1-Math.exp(-dt*2.5));
    // doors stay shut until one is chosen; then it comes to the middle, swings open and lets its light out
    const z1=vh/2/T/(vh*LOB[0]/TH),y1=.98+(LOB[1]-.5)*vh/(vh*LOB[0]/TH);cx=mix(c*D,leave*D,leave>=0?L:0);const cam=[cx,mix(camY,y1,L),mix(dist,z1*.86,L)],k0=1/T;
    door.forEach((d,i)=>{const o=Math.abs(i-c),mid=fits?0:Math.max(0,1-o*1.9),lit=leave>=0?0:Math.max(d.hover||d.a.matches(':focus-visible')?1:0,mid),pres=leave>=0?(i===leave?1:0):fits?(door.some(e=>e.hover)?(d.hover?1:.42):.80):Math.max(.12,1-o*.72);d.open+=((i===leave&&leaveT>.12?1.25:0)-d.open)*(1-Math.exp(-dt*3.4));d.near+=(pres-d.near)*(1-Math.exp(-dt*(leave>=0?9:5)));d.yaw=mix(-Math.max(-1.2,Math.min(1.2,i-c))*.16,0,i===leave?L:0);uD.set([i*D,d.yaw,d.open,d.near],i*4);d.a.classList.toggle('on',lit>.5||fits&&!door.some(e=>e.hover))});
    gl.viewport(0,0,cv.width,cv.height);gl.clearColor(.006,.008,.016,1);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const use=p=>{gl.useProgram(p.p);gl.uniform3fv(p.u.uCam,cam);gl.uniform2f(p.u.uProj,k0*vh/vw,k0);gl.uniform2f(p.u.uRes,cv.width,cv.height);gl.uniform1f(p.u.uT,t);gl.uniform1f(p.u.uIn,Math.min(1,born/2.6));gl.uniform1f(p.u.uDpr,dpr);gl.uniform1f(p.u.uSink,p===flowP?L*.6:0);gl.uniform2f(p.u.uPar,calm?0:px*.11,calm?0:-py*.04);gl.uniform4fv(p.u.uD,uD);gl.uniform3fv(p.u.uL,uL);return p.u},seen=i=>Math.abs(i*D-cam[0])*ppu*dist/cam[2]<vw/2+W*ppu;
    gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);let u;if(born>2){u=use(wallP);gl.bindVertexArray(wallV);door.forEach((d,i)=>{if(!seen(i)||leave>=0&&i!==leave&&d.near<.3)return;gl.uniform1i(u.uK,i);gl.uniform1f(u.uM,d.m);gl.uniform3fv(u.uBase,d.base);gl.drawArrays(gl.TRIANGLES,0,6)})}
    gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    u=use(hazeP);gl.bindVertexArray(hazeV);door.forEach((d,i)=>{if(seen(i)){gl.uniform1i(u.uK,i);gl.drawArrays(gl.TRIANGLES,0,6)}});
    u=use(flowP);gl.uniform1f(u.uSpan,Math.max(4.2,vw/ppu*2.1));gl.bindVertexArray(flowV);gl.drawArrays(gl.POINTS,0,FN*thin|0);
    u=use(glowP);gl.bindVertexArray(glowV);door.forEach((d,i)=>{if(seen(i)&&d.open>.01){gl.uniform1i(u.uK,i);gl.drawArrays(gl.POINTS,0,GN)}});
    if(signs.length){u=use(signP);gl.bindVertexArray(wallV);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);for(const s of signs)if(seen(s.i)){gl.bindTexture(gl.TEXTURE_2D,s.tx);gl.uniform1i(u.uK,s.i);gl.uniform1f(u.uM,s.d.m);gl.uniform4fv(u.uBox,s.b);gl.drawArrays(gl.TRIANGLES,0,6)}gl.blendFunc(gl.ONE,gl.ONE)}
    u=use(doorP);door.forEach((d,i)=>{if(!seen(i))return;gl.uniform1i(u.uK,i);gl.uniform1f(u.uM,d.m);gl.uniform1f(u.uS,d.a.dataset.signs?1:0);gl.uniform3fv(u.uTint,d.light);gl.uniform3fv(u.uBase,d.base);for(const fl of[0,1]){gl.uniform1f(u.uFlip,fl);const k=(fl?.4:1)*(touch?.8:1)*Math.max(.6,thin);gl.bindVertexArray(d.v);gl.drawArrays(gl.POINTS,0,d.n*k|0);gl.bindVertexArray(grainV);gl.drawArrays(gl.POINTS,0,GR*k|0);gl.bindVertexArray(frameV);gl.drawArrays(gl.POINTS,0,FR*k|0)}});}
  requestAnimationFrame(frame);window.home={door,get ft(){return ft},get thin(){return thin},at,skip(){born=9}}}

