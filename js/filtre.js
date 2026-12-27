// Tek tam ekran geçiş: karakteri saydam zeminde, merceğin içindeki dört dünyayı çizer.
// Girdi: tRenk (sahne), tBilgi (rgb = normal, a = malzeme kimliği), tDerin (derinlik)
export const tepe = /* glsl */`
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

export const parca = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tRenk, tBilgi, tDerin;
uniform vec2 uBoy, uMercek, uIz, uTepe;
uniform float uCap, uZaman, uIzVar, uTut, uYakin, uAc, uTam;
uniform int uMod;
uniform mat4 uTersIzdusum, uKamera, uTersDon;
uniform vec3 uKonum;
uniform vec3 uVurgu;

float h1(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float gur(vec3 p){
  vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  float n = i.x + i.y*57. + i.z*113.;
  #define H(a) fract(sin(a)*43758.5453)
  return mix(mix(mix(H(n),H(n+1.),f.x),mix(H(n+57.),H(n+58.),f.x),f.y),
             mix(mix(H(n+113.),H(n+114.),f.x),mix(H(n+170.),H(n+171.),f.x),f.y),f.z);
}
float fbm(vec3 p){ float a=.5, s=0.; for(int i=0;i<4;i++){ s+=a*gur(p); p=p*2.03+7.1; a*=.5; } return s; }
float parlak(vec3 c){ return dot(c, vec3(.299,.587,.114)); }
vec3 yon(vec2 uv){ vec4 p = uTersIzdusum*vec4(uv*2.-1., 1., 1.); return normalize((uKamera*vec4(p.xyz/p.w, 0.)).xyz); }
vec3 dunya(vec2 uv, float d){ vec4 p = uTersIzdusum*vec4(vec3(uv, d)*2.-1., 1.); return (uKamera*vec4(p.xyz/p.w, 1.)).xyz; }
vec3 srgb(vec3 c){ return mix(12.92*c, 1.055*pow(max(c,0.), vec3(1./2.4))-.055, step(.0031308, c)); }
float ortme(float a){ return smoothstep(.04, .42, a); }

// zemin düzlemi (ayak hizası)
const float ZEM = -.835;
bool zemin(vec2 uv, float y, out vec3 q){ vec3 r = yon(uv); if(r.y > -.002) return false; float t = (y-uKonum.y)/r.y; q = uKonum+r*t; return true; }

vec4 al(vec2 uv){ return texture2D(tRenk, uv); }
// kayıtlı renkten ışık miktarına dönüş: filtreler ham ışıkla çalışır
vec3 isik(vec3 c){ c = mix(c/12.92, pow((c + .055)/1.055, vec3(2.4)), step(.04045, c)); c = min(c, .95); vec3 a = 2.51 - 2.43*c, b = .03 - .59*c; return (-b + sqrt(b*b + .56*a*c))/(2.*a)/.66; }

vec3 vapor(vec2 uv, vec4 b, vec3 w, vec3 n){
  float as = uBoy.x/uBoy.y; vec2 p = (uv-vec2(uTepe.x,.60))*vec2(as,1.);
  vec3 g = mix(vec3(1.,.70,.62), vec3(.95,.36,.62), smoothstep(-.16,.18,p.y)); g = mix(g, vec3(.42,.22,.58), smoothstep(.12,.52,p.y));
  float r = length(p); float ser = step(.5, fract(p.y*17.+.2))*step(p.y,.02);
  g = mix(g, mix(vec3(1.,.93,.62), vec3(1.,.55,.55), smoothstep(.3,-.3,p.y)), smoothstep(.302,.298,r)*(1.-ser));
  vec3 q; if(zemin(uv,.42,q)){ // yakın plan için yükseltilmiş ızgara zemin
    vec2 iz = abs(fract(q.xz*5.)-.5), dk = fwidth(q.xz*5.);
    float cz = 1.-min(smoothstep(0.,dk.x*1.5+.012,.5-iz.x), smoothstep(0.,dk.y*1.5+.012,.5-iz.y));
    float f = exp(-length(q-uKonum)*.09);
    g = mix(g, mix(vec3(.34,.13,.42), vec3(1.,.78,.86), cz*.9), smoothstep(.62,.80,f));
  }
  vec3 q2 = (uTersDon*vec4(w,1.)).xyz;
  float t = fbm(q2*5.+fbm(q2*9.)*2.2); float dam = pow(1.-abs(2.*t-1.), 13.);
  float ince = pow(1.-abs(2.*fbm(q2*13.+3.)-1.), 16.);
  float l = .5+.5*dot(n, normalize(vec3(-.45,.75,.6)));
  vec3 m = mix(vec3(.50,.36,.52), vec3(1.,.965,.95), smoothstep(.12,.92,l));
  m *= 1.-vec3(.40,.44,.34)*dam*.85-vec3(.3)*ince*.3;
  m += pow(max(dot(n, normalize(vec3(-.3,.6,.9))),0.), 40.)*.35 + vec3(1.,.42,.60)*pow(1.-abs(n.z),3.)*.4;
  return mix(g, m, ortme(b.a));
}
vec3 negatif(vec2 uv, vec4 b, vec3 w, vec3 n, vec3 renk){
  vec3 kag = vec3(.945,.935,.955); vec3 mur = vec3(.055,.045,.07);
  float l = clamp(dot(n, normalize(vec3(.55,.55,.62))),0.,1.);
  float kendi = parlak(srgb(clamp(renk,0.,1.)));
  l = b.a > .44 && b.a < .56 ? smoothstep(.18,.86,kendi) : l*.8+kendi*.35;   // yüzde fotoğraf tonu
  float isik = 1.-l;
  vec2 s = uv*uBoy/uBoy.y*150.;
  float a = .5+.5*sin((s.x*.45+s.y)*6.2+n.x*3.2+n.y*2.);
  float ciz = smoothstep(isik-.16, isik+.16, a);
  vec3 c = mix(kag, mur, ciz);
  float kenar = smoothstep(.62,.30,n.z); c = mix(c, kag, kenar*.75);
  vec3 d = mix(kag, mur, 0.);
  float as = uBoy.x/uBoy.y; float yar = length((uv-vec2(uTepe.x+.055/as*1.,.55))*vec2(as,1.));
  d = mix(d, mur, smoothstep(.402,.398,yar));
  if(yar<.4) c = mix(mur, kag, ciz*.96+kenar*0.);
  return mix(d, c, ortme(b.a));
}
vec3 gok(vec2 uv, vec4 b, vec3 w, vec3 n, vec3 renk){
  float as = uBoy.x/uBoy.y; vec2 p = (uv-vec2(uTepe.x+.02,.70))*vec2(as,1.);
  float r = length(p), th = atan(p.y,p.x);
  vec3 c = mix(vec3(.05,.12,.27), vec3(.015,.03,.10), smoothstep(0.,1.1,r));
  float hal = floor(r*150.); float rs = h1(vec2(hal,3.)), uz = .25+1.5*h1(vec2(hal,9.));
  float f = fract((th+uZaman*.045+rs*6.283)/6.2832*(1.+floor(rs*2.99)));
  float iz = smoothstep(0.,.03,f)*smoothstep(uz*.25+.04,uz*.25,f)*step(.38,h1(vec2(hal,17.)));
  iz *= smoothstep(.5,.12,abs(fract(r*150.)-.5));
  c += mix(vec3(.36,.78,1.), vec3(1.,.86,.72), step(.72,h1(vec2(hal,5.))))*iz*.95;
  // peri bacaları
  float x = uv.x*as*3.2; float sp = 0.;
  for(int i=0;i<3;i++){ float fi=float(i); float hx=floor(x+fi*.37); float u=fract(x+fi*.37)-.5; float by=.10+.15*h1(vec2(hx,fi)); float g=.30*(1.-uv.y/by)+.07; sp=max(sp, step(abs(u),g)*step(uv.y,by)); }
  c = mix(c, vec3(.015,.03,.085), sp);
  vec3 q = (uTersDon*vec4(w,1.)).xyz;
  float kat = (q.y+.05*fbm(q*4.))*62.; float cz = abs(fract(kat)-.5); float kal = 1.-smoothstep(.0, fwidth(kat)*1.2+.07, .5-cz);
  float bant = h1(vec2(floor(kat+.5),2.));
  float l = clamp(dot(n, normalize(vec3(-.5,.6,.55))),0.,1.);
  vec3 m = mix(vec3(.03,.075,.19), vec3(.16,.42,.70), l*l)*(.75+.5*bant);
  if(b.a>.44&&b.a<.56){ float t_=parlak(srgb(clamp(renk*.55,0.,1.))); m = mix(vec3(.02,.06,.17), vec3(.36,.70,.95), smoothstep(.18,.92,t_)); kal*=.45; } // yüz portreden okunur
  m += vec3(.55,.88,1.)*kal*(.25+.9*l) + vec3(.36,.78,1.)*pow(1.-abs(n.z),2.5)*.9;
  return mix(c, m, ortme(b.a));
}
float nokta(vec2 s, float a, float v){ float c=cos(a), k=sin(a); vec2 g = mat2(c,-k,k,c)*s; float d = length(fract(g)-.5); float r = sqrt(clamp(1.-v,0.,1.))*.72; return smoothstep(r+.09, r-.09, d); }
vec3 baski(vec2 uv, vec4 b, vec3 renk){
  vec2 s = uv*uBoy/uBoy.y*78.;
  vec3 kag = vec3(.706,1.,.224);
  float yuz_ = step(.44,b.a)*step(b.a,.56);
  float dan = step(.70,b.a)*step(b.a,.78);
  vec3 c = srgb(clamp(renk*mix(mix(2.4,.8,dan),.85,yuz_)+.035*(1.-yuz_),0.,1.)); float l = parlak(c);
  c = mix(vec3(l), c, 1.25);
  float o = ortme(b.a);
  float ark = .93-.30*smoothstep(.2,.9,length((uv-vec2(uTepe.x,.5))*vec2(uBoy.x/uBoy.y,1.)));
  vec3 z = mix(kag, vec3(.10,.42,.13), nokta(s,.3,ark)*.8);
  // koyu zırh ışığa göre okunur kalsın
  vec3 ic = vec3(1.,.985,.95);
  ic *= mix(vec3(1.), vec3(1.,.90,.12), nokta(s, 0., c.b*.95+.12));
  ic *= mix(vec3(1.), vec3(.98,.22,.50), nokta(s, 1.309, c.g*.95+.22));
  ic *= mix(vec3(1.), vec3(.10,.68,.95), nokta(s, .262, c.r*.9+.26));
  ic *= mix(vec3(1.), vec3(.09,.06,.10), nokta(s, .785, l*1.6+.16));
  return mix(z, ic, o);
}
float yildiz(vec2 p){ // markadaki yıldız işareti
  float d = 1e3; for(int i=0;i<3;i++){ float a = float(i)*1.0472+.5236; vec2 e = vec2(cos(a),sin(a)); float t = clamp(dot(p,e),-1.,1.); d = min(d, length(p-e*t)-.24+.09*(1.-abs(t))); } return d; }

void main(){
  float as = uBoy.x/uBoy.y; vec2 o = vec2(as,1.);
  vec2 v = (vUv-uMercek)*o; float d = length(v);
  float cap = uCap*uAc; float px = 1.5/uBoy.y;
  float ic = max(smoothstep(cap+px, cap-px, d), uTam);
  vec4 c = vec4(0.);
  if(ic < 1.){ // merceğin kenarında ışık kırılması
    float kr = exp(-abs(d-cap)*60.)*uAc*(1.-uTam); vec2 y = d>0. ? v/d/o : vec2(0.);
    c = al(vUv - y*kr*.012);
    if(kr>.05) c.r = al(vUv - y*kr*.018).r;
  }
  if(ic > 0.){
    float t = clamp(d/max(cap,1e-3),0.,1.);
    float bk = mix(.86, 1.04, t*t*t); vec2 uv = mix(uMercek + (vUv-uMercek)*bk, vUv, uTam);
    vec4 b = texture2D(tBilgi, uv); float z = texture2D(tDerin, uv).r;
    vec3 n = normalize(b.rgb*2.-1.+1e-4), w = dunya(uv, z); vec4 r = al(uv); r.rgb = isik(clamp(r.rgb/max(r.a, .02), 0., 1.))*r.a;
    vec3 m = uMod==0 ? vapor(uv,b,w,n) : uMod==1 ? negatif(uv,b,w,n,r.rgb) : uMod==2 ? gok(uv,b,w,n,r.rgb) : baski(uv,b,r.rgb);
    // saklı iz
    vec2 q = (uv-uIz)*o; float on = uIzVar*(1.-uTam);
    float bo = .021*(1.+.08*sin(uZaman*3.)); float c0=cos(uZaman*.6+uTut*5.), s0=sin(uZaman*.6+uTut*5.);
    float yd = yildiz(mat2(c0,-s0,s0,c0)*q/bo)*bo; float disk = length(q)-bo*2.1;
    vec3 koyu = vec3(.07,.05,.09);
    m = mix(m, koyu, smoothstep(px,-px,disk)*on);
    m = mix(m, mix(uVurgu, vec3(1.), uTut*.8), smoothstep(px,-px,yd)*on);
    float ac = atan(q.x,q.y)/6.28318+.5; float hal = smoothstep(px*1.5,0.,abs(length(q)-bo*2.55)-.0022);
    m = mix(m, mix(koyu, uVurgu, step(ac,uTut)), hal*on);
    m = mix(m, m*.72, smoothstep(.80,1.,t)*(1.-uTam)*.6);
    c = mix(c, vec4(m, 1.), ic);
  }
  // çerçeve: iz yaklaştıkça kalınlaşır
  float kal = .0035+.006*uYakin; float cer = smoothstep(px,-px,abs(d-cap-kal*.5)-kal*.5)*step(.02,uAc)*(1.-uTam);
  c = mix(c, vec4(mix(vec3(1.,.965,.92), uVurgu, .35+.65*uYakin), 1.), cer);
  c.rgb += (h1(vUv*uBoy+fract(uZaman))-.5)*.014*c.a;
  gl_FragColor = c;
}`;

