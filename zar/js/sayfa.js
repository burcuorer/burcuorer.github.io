import{motor,GECE,harfler,AFIS,KUTU,ENGEL,yaziBas,renk}from'./motor.js';
const $=s=>document.querySelector(s),cv=$('#kum'),telefon=matchMedia('(max-width:860px)').matches,sakin=matchMedia('(prefers-reduced-motion:reduce)').matches,sor=new URLSearchParams(location.search);
const kis=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),yaz=t=>{$('#durum').textContent=t;};
/* Bölümler */
const SIRA=['zar','deri','tel','nefes'];
$('.ray').append(...SIRA.map(k=>Object.assign(new Image,{src:`img/afis-${k}.webp`,alt:`${GECE[k].ad} afişi: ${AFIS[k].gun}`,loading:'lazy',width:1000,height:1400})));
const kay=y=>$('.ray').scrollBy({left:y*$('.ray img').offsetWidth,behavior:sakin?'auto':'smooth'});$('#geri').onclick=()=>kay(-1);$('#ileri').onclick=()=>kay(1);
const BR={deri:['#e2331a','#ffe6c4','#4a0618'],tel:['#1d2fd1','#f3efe2','#0b0f63'],nefes:['#c7b5f7','#1c0f45','#1c0f45']};
for(const k in BR){const b=document.createElement('article');b.className='bilet';['z','t','d'].forEach((n,i)=>b.style.setProperty('--b'+n,BR[k][i]));b.innerHTML=`<img loading="lazy" alt="" src="img/bilet-${k}.webp"><div><b>${GECE[k].ad}</b><span>${AFIS[k].gun}<br>Kapı 20.00<br>İstanbul</span></div>`;$('.yigin').append(b);}
/* Motor */
let M,hata;try{M=motor(cv,{tane:+sor.get('tane')||(telefon?400:680),px:telefon?1.7:1.5});}catch(e){hata=e;console.log(e);}
let gece='zar',son={A:GECE.zar.A[0],B:GECE.zar.B[0]},olcek=1,renkler=null;
const kutu=()=>M.as<1?[.06,.24,.88,.42]:[.05,.19,.9,.62];
const harfle=()=>M.evler(harfler(GECE[gece].ad,kutu(),M.as<1?AFIS[gece].en:gece==='nefes'?'expanded':'ultra-expanded',760),[[0,0,1,telefon?.07:.085]]);
const boyutla=()=>{const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.6,1920/r.width)*olcek;M.boyut(Math.round(r.width*d),Math.round(r.height*d));harfle();};
/* Ses */
let ctx,an,kaz,kaynak,akis,f8,fz,calan=null,mikli=false,sayi=0;
const kur=()=>{if(!ctx){ctx=new(self.AudioContext||webkitAudioContext)();an=ctx.createAnalyser();an.fftSize=2048;an.smoothingTimeConstant=.55;f8=new Uint8Array(1024);fz=new Float32Array(2048);kaz=ctx.createGain();kaz.connect(an);an.connect(ctx.destination);}ctx.resume();};
const sus=()=>{sayi++;try{kaynak?.stop();}catch{}kaynak=null;akis?.getTracks().forEach(t=>t.stop());akis=null;if(mikli){mikli=false;an.connect(ctx.destination);}calan=null;$('#dur').hidden=true;$('#mik').textContent='Mikrofonu aç';document.querySelectorAll('[data-g]').forEach(b=>b.setAttribute('aria-pressed','false'));};
const cal=async(veri,ad)=>{const s=sayi;const b=await ctx.decodeAudioData(veri);if(s!==sayi)return;kaynak=ctx.createBufferSource();kaynak.buffer=b;kaynak.loop=true;kaynak.connect(kaz);kaynak.start();calan=ad;$('#dur').hidden=false;yaz('');};
const geceAc=k=>{gece=k;document.body.dataset.gece=k;if(M){M.gece(GECE[k]);M.kip('A',son.A=GECE[k].A[0],0)||kuyruk.push('A');M.kip('B',son.B=GECE[k].B[0],0)||kuyruk.push('B');harfle();}};
let kuyruk=[];
document.querySelectorAll('[data-g]').forEach(b=>{b.setAttribute('aria-pressed','false');b.onclick=async()=>{const k=b.dataset.g;if(calan===k){sus();return;}kur();sus();geceAc(k);b.setAttribute('aria-pressed','true');yaz('Müzik yükleniyor');const s=sayi;try{const r=await fetch(`ses/${k}.mp3`);if(!r.ok)throw 0;const v=await r.arrayBuffer();if(s===sayi)await cal(v,k);}catch{if(s===sayi){sus();yaz('Müzik açılamadı. Tekrar dene.');}}};});
$('#dur').onclick=()=>{sus();yaz('');};
$('#dosya').onchange=async e=>{const d=e.target.files[0];e.target.value='';if(!d)return;kur();sus();yaz('Şarkın hazırlanıyor');try{await cal(await d.arrayBuffer(),'kendi');}catch{yaz('Bu dosya açılamadı. MP3 ya da WAV dene.');}};
$('#mik').onclick=async()=>{if(mikli){sus();return;}kur();sus();try{akis=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});an.disconnect();ctx.createMediaStreamSource(akis).connect(an);mikli=true;calan='mik';$('#mik').textContent='Mikrofonu kapat';$('#dur').hidden=false;yaz('');}catch{yaz('Mikrofon burada açılamıyor. Bir şarkı dosyası verebilirsin.');}};
/* Dinleme: bas, orta, tiz ve vuruş. Her bant kendi en yükseğine göre ölçülür, kısık şarkı da çalışır. */
const D={bas:0,orta:0,tiz:0,guc:0,uzun:0,perde:0},tepe={bas:.12,orta:.12,tiz:.06},onc={bas:0,tiz:0};let vurusT=0,tizT=0,vurus=0,geri=0,degis=0;
const bant=(a,b)=>{const h=ctx.sampleRate/2048,i=Math.max(1,a/h|0),j=Math.ceil(b/h);let s=0;for(let k=i;k<=j;k++)s+=f8[k];return s/(j-i+1)/255;};
function dinle(t,dt){if(!calan||!an){for(const k in D)D[k]*=Math.exp(-dt*2.5);return;}
  an.getByteFrequencyData(f8);an.getFloatTimeDomainData(fz);let r=0;for(let i=0;i<2048;i+=2)r+=fz[i]*fz[i];r=Math.sqrt(r/1024);
  const h={bas:bant(35,140),orta:bant(220,1800),tiz:bant(3200,10000)};
  for(const k in h){tepe[k]=Math.max(h[k],tepe[k]*Math.exp(-dt*.12),k==='tiz'?.05:.1);const v=(h[k]/tepe[k])**1.6*kis(r*60);const f=v-D[k];
    if(k==='bas'&&v-onc.bas>.10&&v>.5&&t-vurusT>.34){vurusT=t;vurusOldu();}if(k==='tiz'&&v-onc.tiz>.13&&t-tizT>.7){tizT=t;M?.kip('B',sec('B'),0);}
    D[k]+=f*(1-Math.exp(-dt*(f>0?28:6)));if(k in onc)onc[k]=v;}
  let en=0,ei=0;for(let i=9;i<90;i++)if(f8[i]>en){en=f8[i];ei=i;}D.perde+=(kis(Math.log2(ei*ctx.sampleRate/2048/200)/3)-D.perde)*(1-Math.exp(-dt*4));
  if(t-Math.max(vurusT,degis)>3&&D.guc>.2){degis=t;M?.kip('A',sec('A'),0);if(gece==='nefes')M?.kip('B',sec('B'),0);}
  D.guc+=(kis(r*5)-D.guc)*(1-Math.exp(-dt*8));D.uzun+=(kis(r*5)-D.uzun)*(1-Math.exp(-dt*1.6));}
const sec=n=>{const L=GECE[gece][n].filter(x=>x!==son[n]);return son[n]=L[Math.random()*L.length|0];};
function vurusOldu(){vurus++;if(vurus%2)M?.kip('A',sec('A'),0);if(M)M.vur((Math.random()-.5)*M.as*.5,(Math.random()-.5)*.6,harfB>.3?.12:.55);if(vurus%16===0)geri=1.9;}
/* Dokunuş: zara vur */
const fare=[0,0,0];const yer=e=>{const r=cv.getBoundingClientRect();return[((e.clientX-r.left)/r.width*2-1)*M.as,1-(e.clientY-r.top)/r.height*2];};
cv.onpointermove=e=>{if(!M)return;[fare[0],fare[1]]=yer(e);fare[2]=1;};cv.onpointerleave=()=>fare[2]=0;
cv.onclick=e=>{if(!M)return;const[x,y]=yer(e),u=kis(Math.hypot(x,y)/Math.hypot(M.as,1));M.vur(x,y,2.2);kur();const t=ctx.currentTime,f=62+u*u*330,g=ctx.createGain();g.connect(ctx.destination);g.gain.setValueAtTime(.55,t);g.gain.exponentialRampToValueAtTime(.001,t+.75-u*.4);
  [1,1.594,2.136,2.653].forEach((k,i)=>{const o=ctx.createOscillator(),q=ctx.createGain();q.gain.value=.6**i*.7;o.frequency.setValueAtTime(f*k*1.35,t);o.frequency.exponentialRampToValueAtTime(f*k,t+.05);o.connect(q).connect(g);o.start(t);o.stop(t+.8);});};
/* Kare */
let once=0,saat=0,harfB=1,harfA=.45,yavas=0,say=0,gorunur=true,rA=0,rB=0;
const karis=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
export function kare(dt){saat+=dt;geri=Math.max(0,geri-dt);dinle(saat,dt);const hareket=!!calan;
  kuyruk=kuyruk.filter(n=>!M.kip(n,son[n],0));
  const h=GECE[gece],hedef=[h.zemin,h.a,h.b,h.golge].map(renk);renkler=renkler?renkler.map((r,i)=>karis(r,hedef[i],1-Math.exp(-dt*5))):hedef;
  const adVar=!hareket||geri>0||D.uzun<.16;const k=1-Math.exp(-dt*3);harfB+=((adVar?1:0)-harfB)*k;harfA+=((adVar?(hareket?.25:0):0)-harfA)*k;
  rA+=dt*(.02+.22*D.orta*D.guc);rB-=dt*(.03+.3*D.tiz*D.guc);
  const nefes=gece==='nefes'?D.perde*.35:0;
  M.adim(dt,{cek:.16+.30*D.guc,sic:.45+2.6*D.bas,taban:4.2+7*D.tiz*D.guc,yeni:.0006+.004*D.guc,harfA,harfB,kac:harfB>.5?1.6:0,payB:.38,gecis:hareket?4.5:1.2,
    zoomA:1+.10*D.bas*D.guc+nefes+.03*Math.sin(saat*.35),zoomB:1-.08*D.tiz+nefes*.6,donA:gece==='tel'?.12*Math.sin(rA*2):rA*.5,donB:gece==='tel'?1.5708+.2*Math.sin(rB*2):rB*.5,tit:D.bas*D.guc,fare,zemin:renkler[0],a:renkler[1],b:renkler[2],golge:renkler[3]});
  M.ciz();}
function dongu(z){requestAnimationFrame(dongu);const dt=Math.min(.05,(z-once)/1000||.016);const ham=z-once;once=z;if(!gorunur||document.hidden||elle)return;
  if(sakin&&!calan&&saat>5&&!fare[2])return;kare(dt);
  if(ham<200){yavas+=ham;if(++say===70){if(yavas/70>26&&olcek>.5&&!sor.has('tane')){olcek*=.75;boyutla();}say=0;yavas=0;}}}
let elle=sor.has('elle');
/* Afişini çıkar: o anki desen, ayrı bir tuvalde yüksek çözünürlükte yeniden dökülür */
let sonAfis;
$('#al').onclick=async()=>{const dg=$('#al');dg.disabled=true;dg.textContent='Kum dökülüyor';await new Promise(r=>setTimeout(r,30));try{
  const c=document.createElement('canvas'),m=motor(c,{tane:sor.has('tane')?300:800,koru:true}),w=1080,h=1512,a=AFIS[gece];m.gece(GECE[gece]);m.boyut(w,h);m.kip('A',son.A,1);m.kip('B',son.B,1);m.evler(harfler(GECE[gece].ad,KUTU,a.en,a.kalin),ENGEL);
  const an2={cek:.3,sic:.6,taban:4+4*D.tiz,kac:2.6,harfA:0,harfB:1,payB:.4,zoomA:1.45+.1*D.bas,donA:gece==='tel'?0:rA*.5};
  for(let i=0;i<130;i++){m.adim(1/30,{...an2,sic:.6*(1-i/160)});if(i%13===12)await new Promise(r=>requestAnimationFrame(r));}m.ciz();
  const t=document.createElement('canvas');t.width=w;t.height=h;const x=t.getContext('2d');x.drawImage(c,0,0);yaziBas(x,w,h,gece);m.g.getExtension('WEBGL_lose_context')?.loseContext();
  sonAfis=await new Promise(r=>t.toBlob(r,'image/png'));const im=$('#pencere img');URL.revokeObjectURL(im.src);im.src=URL.createObjectURL(sonAfis);$('#pencere').showModal();}catch(e){console.log(e);yaz('Afiş çıkarılamadı. Tekrar dene.');}dg.disabled=false;dg.textContent='Afişini çıkar';};
$('#kapat').onclick=()=>$('#pencere').close();
const inen=self.claude?.use?.('downloads');$('#indir').onclick=async()=>{const ad=`zar-${gece}-afis.png`,d=await inen;if(d){try{await d.save({filename:ad,data:sonAfis});}catch{}}else{const a=document.createElement('a');a.href=$('#pencere img').src;a.download=ad;a.click();}};
/* Başla */
await Promise.race([Promise.all(['DERİ','ZARTELNFS'].map(t=>document.fonts.load('760 40px Anybody',t))),new Promise(r=>setTimeout(r,3000))]);
if(M){M.gece(GECE.zar);boyutla();M.kip('A',son.A,1);M.kip('B',son.B,1);let z,eskiW=innerWidth,eskiH=innerHeight;addEventListener('resize',()=>{if(innerWidth===eskiW&&Math.abs(innerHeight-eskiH)<130)return;eskiW=innerWidth;eskiH=innerHeight;clearTimeout(z);z=setTimeout(boyutla,150);});
  new IntersectionObserver(([e])=>{gorunur=e.isIntersecting;}).observe(cv);requestAnimationFrame(dongu);}
else{$('#sahne').style.background='#ffc01f url(img/afis-zar.webp) center/cover';$('#al').hidden=true;yaz('Bu tarayıcı canlı kumu gösteremiyor. Müzik ve afişler çalışıyor.');}
self.ZAR={kare,D,son,M,ac:geceAc,vurusOldu,durum:()=>({calan,harfB,olcek,...D}),taklit:v=>{calan=v?'x':null;}};
