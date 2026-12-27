/* ZAR kum motoru: ses, bir zarı titretir; kum taneleri titremeyen çizgilerde toplanır.
   Sıra: alan (titreşim kipi) -> hareket (tane konumu) -> yoğunluk -> bulanık (yığın yüksekliği) -> ışık. */
export const GECE = {
  zar:   { ad:'ZAR',   tip:0, zemin:'#ffc01f', a:'#1d2fd1', b:'#d9240f', golge:'#b86a00',
    A:[[12,34],[5,24],[9,30]], B:[[6,24],[10,30]] },
  deri:  { ad:'DERİ',  tip:0, zemin:'#e2331a', a:'#ffe6c4', b:'#4a0618', golge:'#7d0d12',
    A:[[0,9],[3,11],[4,14.5],[6,15],[2,17],[8,19],[5,13]], B:[[6,24],[12,27],[9,30],[3,26],[16,29]] },
  tel:   { ad:'TEL',   tip:1, zemin:'#1d2fd1', a:'#f3efe2', b:'#ff8fc0', golge:'#0b0f63',
    A:[[7,2,.16],[9,3,.13],[6,4,.2],[11,5,.1],[8,1,.24],[10,3,.18]], B:[[17,6,.07],[21,3,.09],[15,9,.06],[24,5,.05]] },
  nefes: { ad:'NEFES', tip:2, zemin:'#c7b5f7', a:'#1c0f45', b:'#f2411c', golge:'#6a4fc0',
    A:[[9,.32,.6],[13,.2,.6],[11,.26,-.5],[16,.16,1.57],[10,.3,0]], B:[[24,.2,.6],[30,.13,-.5],[27,.24,1.57]] },
};
const VS=`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
const BAS=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;`;
const ALAN=BAS+`uniform float uN,uS;uniform int uTip;uniform vec3 uK;out vec4 o;
void main(){vec2 p=(gl_FragCoord.xy/uN*2.-1.)*uS;float f=0.;
if(uTip==0){ // dairesel deri: Bessel J_m(kr)cos(m a)
  float x=uK.y*length(p),a=atan(p.y,p.x),s=0.;const int N=96;
  for(int i=0;i<N;i++){float t=(float(i)+.5)*3.14159265/float(N);s+=cos(uK.x*t-x*sin(t));}
  f=s/float(N)*cos(uK.x*(a-1.5708))*sqrt(1.+x)*1.25;
}else if(uTip==1){ // teller: durağan dalga taşıyan yan yana teller
  float y=p.y+uK.z*sin(uK.y*1.5708*p.x+.6)*cos(1.9*p.y+.5)+uK.z*.35*sin(uK.y*3.9*p.x);
  f=sin(3.14159*uK.x*.5*y);
}else{ // nefes: ney'in yedi deliğinden yayılan halkaların girişimi
  vec2 d=vec2(cos(uK.z),sin(uK.z));for(int i=0;i<7;i++){float r=length(p-d*(float(i)-3.)*uK.y);f+=cos(uK.x*r)/sqrt(.35+r);}f*=.42;
}o=vec4(f,0,0,1);}`;
const PCG=`uint pcg(inout uint s){s=s*747796405u+2891336453u;uint w=((s>>((s>>28u)+4u))^s)*277803737u;return(w>>22u)^w;}
float R(inout uint s){return float(pcg(s)>>8u)/16777216.;}`;
const HAREKET=BAS+PCG+`uniform sampler2D uP,uEv,uMs,uA0,uA1,uB0,uB1;uniform vec4 uKar,uDon;uniform vec4 uVur[5];uniform vec3 uFare;
uniform float uS,uAs,uDt,uCek,uSic,uTaban,uYeni,uHarfA,uHarfB,uPayB,uKac;uniform uint uKare;uniform int uIlk;out vec4 o;
float al(sampler2D a,sampler2D b,float k,vec2 p,vec2 d){p=mat2(d.x,d.y,-d.y,d.x)*p;vec2 u=p/uS*.5+.5;return mix(texture(a,u).r,texture(b,u).r,k);}
void main(){ivec2 c=ivec2(gl_FragCoord.xy);int W=textureSize(uP,0).x;uint id=uint(c.x+c.y*W);
uint q=id*7919u+13u;pcg(q);float tur=R(q),sad=R(q),huy=R(q);uint s=id*1973u+uKare*92837111u;pcg(s);
bool B=tur<uPayB;vec4 e=uIlk==1?vec4((R(s)*2.-1.)*uAs,R(s)*2.-1.,0,0):texelFetch(uP,c,0);vec2 p=e.xy,v=e.zw;
float t=R(s)*6.2832,m=sqrt(-2.*log(max(R(s),1e-5)));vec2 g=vec2(cos(t),sin(t))*m;
bool harf=sad<(B?uHarfB:uHarfA);
if(harf){vec2 ev=texelFetch(uEv,c,0).xy;vec2 d=ev-p;float L=length(d);
  v+=d*(.010+.02*huy)*uDt+vec2(-d.y,d.x)*.012*(huy-.5)*uDt;v+=g*(.00035+.0012*uSic*.4)*uDt;v*=pow(.80,uDt);
}else{vec2 dn=B?uDon.zw:uDon.xy;float h=uS/220.;
  #define F(P) (B?al(uB0,uB1,uKar.y,P,dn):al(uA0,uA1,uKar.x,P,dn))
  float f=F(p);vec2 gr=vec2(F(p+vec2(h,0))-F(p-vec2(h,0)),F(p+vec2(0,h))-F(p-vec2(0,h)))/(2.*h);
  vec2 n=-f*gr/(dot(gr,gr)+1.2);float nl=length(n);n*=min(1.,.05/max(nl,1e-5));
  v+=n*uCek*(.5+huy)*uDt;if(!B&&uKac>0.){vec2 z=vec2(uAs,1.),e2=vec2(.012,0);
  #define K(P) texture(uMs,((P)/z*.5+.5)*vec2(1,-1)+vec2(0,1)).a
  float k=K(p);if(k>.02){vec2 gk=vec2(K(p+e2)-K(p-e2),K(p+e2.yx)-K(p-e2.yx));v-=gk/max(length(gk),.02)*.012*k*uKac*uDt;}}
  v+=g*(min(abs(f),1.)*uSic*.0032+uTaban*.001)*uDt;v*=pow(.74,uDt);}
for(int i=0;i<5;i++){vec4 V=uVur[i];if(V.w<=0.)continue;vec2 d=p-V.xy;float r=length(d),k=(r-V.z*1.5)/.075;v+=d/max(r,.02)*exp(-k*k)*V.w*exp(-V.z*2.2)*.02*(.4+huy)*uDt;}
if(uFare.z>0.){vec2 d=p-uFare.xy;float r=length(d);v+=d/max(r,.01)*exp(-r*r*55.)*uFare.z*.012*uDt;}
p+=v*uDt;vec2 l=vec2(uAs,1.)*1.01;if(abs(p.x)>l.x){p.x=sign(p.x)*(2.*l.x-abs(p.x));v.x*=-.4;}if(abs(p.y)>l.y){p.y=sign(p.y)*(2.*l.y-abs(p.y));v.y*=-.4;}
if(!harf&&R(s)<uYeni*uDt){p=vec2((R(s)*2.-1.)*uAs,R(s)*2.-1.);v=vec2(0);}o=vec4(p,v);}`;
const TANEV=BAS+PCG+`uniform sampler2D uP;uniform float uAs,uPx,uPayB;flat out vec2 k;
void main(){int W=textureSize(uP,0).x;vec2 p=texelFetch(uP,ivec2(gl_VertexID%W,gl_VertexID/W),0).xy;uint q=uint(gl_VertexID)*7919u+13u;pcg(q);float t=R(q);R(q);float h=R(q);
k=t<uPayB?vec2(0,1):vec2(1,0);k*=.6+.8*h;gl_PointSize=uPx*(.75+.5*h);gl_Position=vec4(p.x/uAs,p.y,0,1);}`;
const TANEF=BAS+`flat in vec2 k;uniform float uPx;out vec4 o;void main(){vec2 d=gl_PointCoord-.5;float a=uPx>2.2?smoothstep(.5,.28,length(d))*1.35:1.;o=vec4(k*a,0,1);}`;
const BUL=BAS+`uniform sampler2D uT;uniform vec2 uD;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/vec2(textureSize(uT,0))*1.;ivec2 z=textureSize(uT,0);
vec2 r=vec2(z);vec4 s=vec4(0);float w=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/13.);s+=texture(uT,(gl_FragCoord.xy*uD.y+vec2(uD.x>0.?float(i)*uD.x:0.,uD.x<0.?-float(i)*uD.x:0.))/r)*g;w+=g;}o=s/w;}`;
const ISIK=BAS+`uniform sampler2D uT,uH,uA1;uniform vec3 uZ,uCa,uCb,uG;uniform vec2 uR,uDn;uniform float uKz,uOl,uAs,uS,uTit,uSaat;out vec4 o;
float H(vec2 u){vec2 h=texture(uH,u).rg*uKz;return log(1.+1.6*(h.x+h.y));}
float r2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
void main(){vec2 u=gl_FragCoord.xy/uR,t=uOl/uR;vec2 d=texture(uT,u).rg*uKz,h=texture(uH,u).rg*uKz;
float H0=H(u);vec2 g=vec2(H(u+vec2(t.x,0)*1.5)-H(u-vec2(t.x,0)*1.5),H(u+vec2(0,t.y)*1.5)-H(u-vec2(0,t.y)*1.5));
vec2 L=vec2(-.64,.77);float isik=clamp(-dot(g,L)*1.05,-1.,1.);
float sh=0.;for(int i=1;i<=7;i++){float f=float(i);sh=max(sh,H(u+L*t*f*2.6)-H0-f*.10);}sh=clamp(sh*1.25,0.,1.);
float kap=1.-exp(-(d.x+d.y)*.95-pow(h.x+h.y,2.)*.55);
vec2 m=d*.6+h*h;float pay=smoothstep(.38,.62,m.y/(m.x+m.y+1e-4));
vec3 kum=mix(uCa,uCb,pay);float n=r2(gl_FragCoord.xy);
vec3 koyu=mix(kum*kum*.72,mix(uG,kum,.35),.45);
kum=mix(kum,koyu,clamp(-isik*.95+sh*.55,0.,.85));kum=mix(kum,min(kum*1.25+.12,1.),clamp(isik*.75,0.,.6));kum*=.93+.14*n;
vec2 p=(u*2.-1.)*vec2(uAs,1.);vec2 q=mat2(uDn.x,uDn.y,-uDn.y,uDn.x)*p;float f=texture(uA1,q/uS*.5+.5).r;
vec3 z=uZ*(1.+uTit*.16*f*sin(uSaat*19.));z*=1.03-.10*dot(u-.5,u-.5)*2.;z=mix(z,uG,sh*.72);z*=.985+.03*n;
o=vec4(mix(z,kum,kap),1);}`;
const hx=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
export function motor(cv,{tane=512,px=1.5,koru=false}={}){
  const g=cv.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:koru,powerPreference:'high-performance'});
  if(!g||!g.getExtension('EXT_color_buffer_float'))return null;
  g.getExtension('EXT_float_blend');
  const prog=(f,v=VS)=>{const p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(h));g.attachShader(p,h);}
    g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));
    const u={};for(let i=0,n=g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i<n;i++){const a=g.getActiveUniform(p,i).name;u[a.replace('[0]','')]=g.getUniformLocation(p,a);}return{p,u};};
  const tex=(w,h,ic,lin,veri=null)=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,ic,w,h,0,g.RGBA,ic===g.RGBA32F?g.FLOAT:g.HALF_FLOAT,veri);
    for(const[k,v]of[[g.TEXTURE_MIN_FILTER,lin?g.LINEAR:g.NEAREST],[g.TEXTURE_MAG_FILTER,lin?g.LINEAR:g.NEAREST],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,v);
    const f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);return{t,f,w,h,sil(){g.deleteTexture(t);g.deleteFramebuffer(f);}};};
  const P={alan:prog(ALAN),har:prog(HAREKET),tane:prog(TANEF,TANEV),bul:prog(BUL),isik:prog(ISIK)};
  g.bindVertexArray(g.createVertexArray());
  const N=tane*tane,FN=512;let pos=[0,1].map(()=>tex(tane,tane,g.RGBA32F)),ev=tex(tane,tane,g.RGBA32F);
  let al={A:[0,1].map(()=>tex(FN,FN,g.RGBA16F,1)),B:[0,1].map(()=>tex(FN,FN,g.RGBA16F,1))},kar={A:1,B:1},yog,bl,ms=g.createTexture(),as=1,S=2,olc=1,ilk=1,kare=0,saat=0,gece=GECE.deri,vurlar=[],son={A:null,B:null};
  const bag=(u,i,t)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t.t);g.uniform1i(u,i);};
  const kos=(p,h,w=h?.w,b=h?.h)=>{g.bindFramebuffer(g.FRAMEBUFFER,h?h.f:null);g.viewport(0,0,w,b);g.drawArrays(g.TRIANGLES,0,3);};
  const cizAlan=(h,k)=>{const{p,u}=P.alan;g.disable(g.BLEND);g.useProgram(p);g.uniform1f(u.uN,FN);g.uniform1f(u.uS,S);g.uniform1i(u.uTip,gece.tip);g.uniform3f(u.uK,k[0],k[1],k[2]||0);kos(P.alan,h);};
  const M={N,g,get as(){return as;},
    boyut(w,h){cv.width=w;cv.height=h;as=w/h;S=Math.hypot(as,1)*1.12;olc=Math.max(1,Math.min(w,h)/900);[yog,...(bl||[])].forEach(t=>t?.sil());yog=tex(w,h,g.RGBA16F,1);const w2=w>>1,h2=h>>1;bl=[tex(w2,h2,g.RGBA16F,1),tex(w2,h2,g.RGBA16F,1)];for(const k of'AB')if(son[k])for(const t of al[k])cizAlan(t,son[k]);},
    gece(x){gece=x;},
    kip(k,m,hemen){if(kar[k]<1&&!hemen)return false;al[k].reverse();cizAlan(al[k][1],m);if(hemen)cizAlan(al[k][0],m);son[k]=m;kar[k]=hemen?1:0;return true;},
    evler(ciz,engel){ // ciz(ctx,w,h): harfleri siyah zemine beyazla çizer; her tane harfin içinde bir yer alır
      const w=Math.round(as>1?900:900*as),h=Math.round(w/as),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';ciz(x,w,h);
      const d=x.getImageData(0,0,w,h).data,y=[];for(let i=0;i<w*h;i++)if(d[i*4+3]>127)y.push(i);const v=new Float32Array(N*4);
      for(let i=0;i<N;i++){const q=y.length?y[Math.random()*y.length|0]:0,X=q%w+Math.random(),Y=(q/w|0)+Math.random();v[i*4]=(X/w*2-1)*as;v[i*4+1]=1-Y/h*2;}
      g.bindTexture(g.TEXTURE_2D,ev.t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA32F,tane,tane,0,g.RGBA,g.FLOAT,v);
      const b=document.createElement('canvas');b.width=w>>1;b.height=h>>1;const y2=b.getContext('2d');for(let i=0;i<24;i++){const t=i/24*6.283,R=Math.max(b.width,b.height)*(i%2?.012:.006);y2.globalAlpha=.09;y2.drawImage(c,Math.cos(t)*R,Math.sin(t)*R,b.width,b.height);}y2.globalAlpha=1;y2.filter='blur(4px)';for(const[a,q,e,f]of engel||[]){const G=y2.createLinearGradient(0,q*b.height,0,(q+f)*b.height),u=q<.5;G.addColorStop(u?0:1,'#000');G.addColorStop(u?1:0,'rgba(0,0,0,.45)');y2.fillStyle=G;y2.fillRect(a*b.width,q*b.height,e*b.width,f*b.height);}
      g.bindTexture(g.TEXTURE_2D,ms);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,b);for(const[k,q]of[[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,q);},
    vur(x,y,guc=1){vurlar.push([x,y,0,guc]);if(vurlar.length>5)vurlar.shift();},
    dagit(){ilk=1;},
    adim(dt,d){kare++;const k=Math.min(2.2,dt*60);saat+=dt;for(const n of'AB')kar[n]=Math.min(1,kar[n]+dt*(d.gecis||3));
      for(const v of vurlar)v[2]+=dt;vurlar=vurlar.filter(v=>v[2]<2);
      const{p,u}=P.har;g.disable(g.BLEND);g.useProgram(p);[[u.uP,pos[0]],[u.uEv,ev],[u.uA0,al.A[0]],[u.uA1,al.A[1]],[u.uB0,al.B[0]],[u.uB1,al.B[1]],[u.uMs,{t:ms}]].forEach(([a,t],i)=>bag(a,i,t));
      const e=x=>x*x*(3-2*x);g.uniform4f(u.uKar,e(kar.A),e(kar.B),0,0);const za=d.zoomA||1,zb=d.zoomB||1,ra=d.donA||0,rb=d.donB||0;
      M.don=[Math.cos(ra)*za,Math.sin(ra)*za];g.uniform4f(u.uDon,...M.don,Math.cos(rb)*zb,Math.sin(rb)*zb);
      const V=new Float32Array(20);vurlar.forEach((v,i)=>V.set(v,i*4));g.uniform4fv(u.uVur,V);const f=d.fare||[0,0,0];g.uniform3f(u.uFare,...f);
      for(const[a,b]of Object.entries({uS:S,uAs:as,uDt:k,uCek:d.cek,uSic:d.sic,uTaban:d.taban??1,uYeni:d.yeni||0,uHarfA:d.harfA,uHarfB:d.harfB,uPayB:d.payB??.3,uKac:d.kac||0}))g.uniform1f(u[a],b);
      g.uniform1ui(u.uKare,kare);g.uniform1i(u.uIlk,ilk);ilk=0;kos(P.har,pos[1]);pos.reverse();M.d=d;},
    ciz(){const d=M.d,W=cv.width,Hh=cv.height,bp=px*olc;
      g.useProgram(P.tane.p);bag(P.tane.u.uP,0,pos[0]);g.uniform1f(P.tane.u.uAs,as);g.uniform1f(P.tane.u.uPx,bp);g.uniform1f(P.tane.u.uPayB,d.payB??.3);
      g.bindFramebuffer(g.FRAMEBUFFER,yog.f);g.viewport(0,0,W,Hh);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);g.drawArrays(g.POINTS,0,N);g.disable(g.BLEND);
      g.useProgram(P.bul.p);const o=olc;bag(P.bul.u.uT,0,yog);g.uniform2f(P.bul.u.uD,o*.75,2);kos(P.bul,bl[0]);bag(P.bul.u.uT,0,bl[0]);g.uniform2f(P.bul.u.uD,-o*.4,1);kos(P.bul,bl[1]);
      const{p,u}=P.isik;g.useProgram(p);bag(u.uT,0,yog);bag(u.uH,1,bl[1]);bag(u.uA1,2,al.A[1]);g.uniform3fv(u.uZ,d.zemin||hx(gece.zemin));g.uniform3fv(u.uCa,d.a||hx(gece.a));g.uniform3fv(u.uCb,d.b||hx(gece.b));g.uniform3fv(u.uG,d.golge||hx(gece.golge));
      g.uniform2f(u.uR,W,Hh);g.uniform2f(u.uDn,...M.don);
      for(const[a,b]of Object.entries({uKz:W*Hh/(N*Math.max(1,bp*bp*(bp>2.2?.75:1)))*(d.yogun||.55),uOl:olc*1.25,uAs:as,uS:S,uTit:d.tit||0,uSaat:saat}))g.uniform1f(u[a],b);
      g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,W,Hh);g.drawArrays(g.TRIANGLES,0,3);}};
  return M;}
/* Kelimeyi verilen kutuya tam oturtur (x,y,w,h 0..1) */
export const harfler=(yazi,[x,y,w,h],en='ultra-expanded',kalin=760,ara=6)=>(c,W,H)=>{c.font=kalin+' 200px Anybody';c.fontStretch=en;c.letterSpacing=ara+'px';c.textBaseline='alphabetic';
  const m=c.measureText(yazi),mw=m.actualBoundingBoxLeft+m.actualBoundingBoxRight-ara,ust=c.measureText('E').actualBoundingBoxAscent;c.save();c.translate(x*W,(y+h)*H);c.scale(w*W/mw,h*H/ust);c.fillText(yazi,m.actualBoundingBoxLeft,0);c.restore();};
export const renk=hx;

/* Afiş düzeni: site ve hazır afişler aynı düzeni kullanır */
export const AFIS={
  deri:{gun:'11 Haziran Cuma',alet:'Davul, bendir, darbuka ve ritim makineleri',en:'condensed',kalin:760},
  tel:{gun:'12 Haziran Cumartesi',alet:'Ud, kanun, bağlama ve modüler synth',en:'normal',kalin:760},
  nefes:{gun:'13 Haziran Pazar',alet:'Ney, zurna, insan sesi ve uzun yankılar',en:'ultra-condensed',kalin:620},
  zar:{gun:'11, 12, 13 Haziran 2027',alet:'Üç gece: Deri, Tel, Nefes',en:'condensed',kalin:760}};
export const KUTU=[.065,.56,.87,.31],ENGEL=[[0,0,1,.082],[0,.905,1,.095]];
export function yaziBas(x,w,h,k,sag){const G=GECE[k],a=AFIS[k],m=w*.065;x.fillStyle=k==='nefes'?G.a:G.a;x.textBaseline='alphabetic';
  const y=(t,X,Y,b,al='left',kal=650)=>{x.font=kal+' '+b*w+'px Anybody';x.fontStretch='normal';x.letterSpacing='0px';x.textAlign=al;x.fillText(t,X,Y);};
  y(k==='zar'?'Ses festivali':'ZAR Ses Festivali',m,h*.055,.034);y(sag||'İstanbul 2027',w-m,h*.055,.034,'right');
  y(a.gun,m,h*.943,.034);y(a.alet,m,h*.97,.0262,'left',480);}
