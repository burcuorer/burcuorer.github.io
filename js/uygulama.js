import * as THREE from 'three';
import { tepe, parca } from './filtre.js';
import { karakterKur } from './karakter.js';
import { alan } from './ruzgar.js';

// ---------- içerik: işleri, yetenekleri ve metinleri buradan değiştir ----------
// Yeni iş eklemek için listeye bir satır koymak yeter; sağdan mı soldan mı geleceği sıraya göre kendiliğinden belirlenir.
//   tur: tek satırlık tanım, oran: büyük görselin en/boy oranı, ek: karşı yandan gelen küçük görsel ve oranı
//   medya: görseller (img/ad.webp) ya da filmler (video/ad.mp4 + kapak video/ad.webp). "~" kırpmadan sığdırır, "^" üst kenardan hizalar.
//   hikaye: index.html içindeki hikâye penceresinin (dialog) kimliği; varsa işe "Hikâyesini oku" düğmesi gelir.
//   yer: hikâye bu başlıktan açılır (isteğe bağlı).
//   oyun: o iş saklı iş oyununda da bulunur (filtre sırası 0-3).
const ISLER = [
  { ad: 'Intrafarma', tur: 'Etkileşimli kurumsal site, müşteri onayında', oran: 1.95, medya: ['hucre.mp4', 'if-hero', 'if-urun'], ek: ['if-m-hucre', .62, 1], link: 'https://burcuorer.github.io/intrafarma/', git: 'Siteyi aç',
    metin: 'Yeni ana sayfayı canlı bir 3B hücre anlatıyor. Dokununca hücre mesajını salgılıyor, mesaj ikinci hücreye ulaşıyor.', hikaye: 'h-intra' },
  { ad: 'Mitozla açılan kapı', tur: 'Intrafarma, Pro alana geçiş animasyonu', oran: 1.78, medya: ['mitoz.mp4'], ek: ['if-mitoz', 1.5], link: 'https://burcuorer.github.io/intrafarma/', git: 'Sitede dene',
    metin: 'Sağlık profesyoneli giriş yapınca ana sayfadaki hücre ikiye bölünüyor. Araya doğan ışık büyüyor ve Pro alan onun içinden açılıyor.', hikaye: 'h-intra', yer: 'h-mitoz' },
  { ad: 'Yücel Ayten', tur: 'Hukuk bürosu sitesi, müşteri onayında', oran: 1.78, medya: ['kitap.mp4', 'ya-hero', 'ya-av'], ek: ['ya-kitap', 1.5], link: 'https://burcuorer.github.io/yucelayten-tema/', git: 'Siteyi aç',
    metin: 'Çalışma alanları rafta duran deri ciltler. Üzerine gelince kitap raftan çıkıyor, tıklayınca büyüyüp sayfanın başlığına dönüşüyor. Kitap seçme fikri bana ait, özgün bir etkileşim.' },
  { ad: 'The Great Gig in the Sky', tur: '360° VR animasyon, mezuniyet projesi', oran: 1.72, medya: ['vr-sun', 'vr-pan', 'vr-tunnel'], ek: ['vr-robot', 1.5], link: 'https://www.behance.net/gallery/251241089/360-VR-Project-Great-Gig-In-The-Sky-(Pink-Floyd)', git: 'Behance’te aç',
    metin: 'Pink Floyd’un parçası için Blender’da üretilmiş, müziğe tepki veren bir dünya.', oyun: 0 },
  { ad: 'ZAR Ses Festivali', tur: 'Festival kimliği, konsept proje', oran: 1.78, medya: ['zar.mp4', 'zar-afis'], ek: ['zar', .714], link: 'https://claude.ai/artifact/EeHBMX2vJ1kPGgmGLRfDct', git: 'Canlı sayfayı aç',
    metin: 'Ses, renkli kumu titretip desen çizdiriyor. TouchDesigner sahnesi, canlı sayfa ve dört afiş aynı kuraldan çıkıyor. Festival kurgudur.', hikaye: 'h-zar' },
  { ad: 'Hidroksil filmi', tur: 'CGI ürün filmi, 20 saniye', oran: 1.78, medya: ['hidroksil.mp4'], ek: ['w-f1', 1.78], link: 'https://burcuorer.github.io/wellisair-turkiye/', git: 'Wellisair sitesini aç',
    metin: 'İlk filmde cihaz yanlış modellenmişti. Sahneleri ürünün gerçek 3B modeliyle yeniden kurduk. Molekülün kirleticiyi nasıl parçaladığını sözsüz anlatıyor.', hikaye: 'h-well' },
  { ad: 'Wellisair Türkiye', tur: 'Etkileşimli satış sitesi, prototip', oran: 1.6, medya: ['wa-lab', 'wa-tara', 'wa-yer'], ek: ['wa-m-tara', .62, 1], link: 'https://burcuorer.github.io/wellisair-turkiye/', git: 'Siteyi aç',
    metin: 'Cihazlar Blender’da modellendi. Ziyaretçi odasını 3B tarıyor, kaç cihaz gerektiğini hemen görüyor. Fiyatlar örnektir.', hikaye: 'h-well' },
  { ad: 'Negatif Tattoo', tur: 'Marka kimliği', oran: 1.6, medya: ['ng-caps', 'ng-van'], ek: ['ng-logo', 1.89], link: 'https://www.behance.net/gallery/250768467/negatif', git: 'Behance’te aç',
    metin: 'Kadıköy’deki dövme stüdyosu için siyah beyaz kimlik. Logo pozitif ve negatif kullanımda aynı güçle duruyor.', oyun: 1 },
  { ad: 'Intrafarma filmi', tur: 'Tanıtım filmi, 48 saniye', oran: 2.4, medya: ['film.mp4'], ek: ['t_bina', 2.4], link: 'https://burcuorer.github.io/intrafarma/hakkimizda.html#tanitim', git: 'Filmin tamamı',
    metin: 'Sahneler yapay zekâ ile üretildi. Kurgu, metin bantları ve logolu kapanış tek akışta birleşti.' },
  { ad: 'Cappadox 2025', tur: 'Festival kampanyası, öğrenci projesi', oran: .72, medya: ['cap-poster', 'cap-1', 'cap-2'], ek: ['cap-mag', 1.5], link: 'https://www.behance.net/gallery/250891757/cappadox', git: 'Behance’te aç',
    metin: '“Değişen Gökler” teması. Yıldız izleri afişi, etkinlik postlarını ve dergi ilanını birbirine bağlıyor.', oyun: 2 },
  { ad: 'iPhone 16 Pro', tur: 'Reklam kampanyası, öğrenci projesi', oran: 1.78, medya: ['ip-bill', 'ip-metro'], ek: ['ip-owl', .72], link: 'https://www.behance.net/gallery/249217201/Student-project-iPhone-16-pro', git: 'Behance’te aç',
    metin: 'Üç özellik, üç hayvan, üç slogan. Ahtapot dokunmayı, kartal odağı, baykuş farkındalığı anlatıyor.', oyun: 3 },
  { ad: 'Site videoları', tur: 'Kısa, sessiz döngüler', oran: 1.78, medya: ['mikro.mp4', 'premium.mp4'], ek: ['dna.mp4', 1.78], link: 'https://burcuorer.github.io/intrafarma/', git: 'Sitede gör',
    metin: 'Intrafarma ve Yücel Ayten sitelerinin açılışında ve bölüm arkalarında dönen, üretimi ve kurgusu bana ait videolar.' },
];
const FILTRE = [
  { filtre: 'Mermer', renk: '#ff5c9e', ipucu: 'Omuz zırhına bak.' }, { filtre: 'Negatif', renk: '#a870ff', ipucu: 'Kulaklığın üstünde. Merceği yana taşı, karakter başını çevirsin.' },
  { filtre: 'Yıldız izi', renk: '#5cc8ff', ipucu: 'Diğer omza bak.' }, { filtre: 'Noktalı baskı', renk: '#b4ff39', ipucu: 'Boynun hemen altına, fiyonka bak.' },
].map((f, n) => ({ ...f, ...ISLER.find(i => i.oyun === n) }));
const YETENEK = [
  ['Marka ve kampanya', 'Logo ve kimlik sistemi, afiş, billboard, dergi, slogan, araç ve ürün giydirme'],
  ['3B ve hareket', 'Blender’da modelleme ve animasyon, 360° VR, müziğe tepki veren görseller, hareketli afiş'],
  ['Web ve arayüz', 'Kurumsal site tasarımı ve yenileme, etkileşimli ürün sayfası, prototip, WordPress'],
  ['Video ve ses', 'Kurgu, kısa video, ürün ve tanıtım filmi, ses mühendisliği'],
  ['Sosyal medya', 'Instagram ve X içeriği, carousel, etkinlik postu, SEO temelleri'],
  ['Yapay zekâyla üretim', 'ComfyUI ve Wan 2.2 ile video, Gemini ile görsel, Suno ile müzik, Claude ile tasarım ve web akışları'],
  ['Araçlar', 'Figma, Adobe Creative Suite, Blender, DaVinci Resolve, Canva, Photopea'],
  ['Süreç', 'Müşteriyle birlikte proje yönetimi, içerik planı, Agile ve Scrum. Türkçe ve İngilizce (C1)'],
];

const $ = s => document.querySelector(s), kok = document.body, tuval = $('#tuval'), sahneEl = $('#sahne'), SURUM = location.hostname.endsWith('burcuorer.com') ? '?v=2' : '', yol = n => (n.endsWith('.mp4') ? `video/${n}` : `img/${n.replace(/^[~^]/, '')}.webp`) + SURUM; // SURUM: görsel ya da film aynı adla değişirse artır, ziyaretçi eskisini görmesin
const sakin = matchMedia('(prefers-reduced-motion: reduce)').matches, dokunma = matchMedia('(hover: none)').matches;
const bekle = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), sin = Math.sin, sik = (v, a, b) => Math.min(b, Math.max(a, v));
const ok = '<svg class="i" viewBox="0 0 256 256" aria-hidden="true"><path d="M204,64V168a12,12,0,0,1-24,0V93L72.49,200.49a12,12,0,0,1-17-17L163,76H88a12,12,0,0,1,0-24H192A12,12,0,0,1,204,64Z"/></svg>', yildiz = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9"/></svg>';

$('#yet').innerHTML = YETENEK.map(([b, m]) => `<div class="kay"><h3>${b}</h3><p>${m}</p></div>`).join('');
$('#orgu').innerHTML = FILTRE.map((i, n) => `<button role="radio" aria-checked="${!n}" tabindex="${n ? -1 : 0}" aria-label="${i.filtre}"><span>${i.filtre}</span><i>${yildiz}</i></button>`).join('');
const topuz = [...document.querySelectorAll('#orgu button')];
const saat = () => { $('#saat').textContent = new Intl.DateTimeFormat('tr', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' }).format(new Date); }; saat(); setInterval(saat, 1e4);

// ad: harfler rüzgârda yerinden oynar
const harf = [...document.querySelectorAll('#ad span')].flatMap(s => { const m = [...s.textContent]; s.innerHTML = m.map(h => `<b>${h}</b>`).join(''); return [...s.children]; }).map(e => ({ e, x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0, mx: 0, my: 0 }));

// ---------- işler akışı: sayfa kaydıkça her iş bir yandan, metni karşı yandan sahneye girer ----------
const adlar = [...document.querySelectorAll('#ad span')], akisEl = $('#akis'), duz = sakin;
const YAVAS = 1.3; // bir sahneyi geçmek için gereken kaydırma: büyüdükçe akış yavaşlar
const ARA = 1, merkez = n => .75 + n * ARA; // ekran boyu cinsinden: sahneler arası ve n. işin tam oturduğu yer
const ak = { s: 0, v: 0, ic: 0, yer: 0, hx: .5, hy: .5, hiz: 0, aktif: -1 };
const medyaHtml = (m, ilk) => { const [, im, ad] = m.match(/^([~^]?)(.*)$/); return ad.endsWith('.mp4') ? `<video class="${ilk ? 'on' : ''}" data-src="${yol(ad)}" muted loop playsinline preload="none"></video>` : `<img class="${ilk ? 'on' : ''}${{ '~': ' sig', '^': ' ust' }[im] || ''}" data-src="${yol(m)}" alt="">`; };
$('#isler').innerHTML = `<h2 class="gizli">İşler</h2>` + ISLER.map((i, n) => `<article class="is ${n % 2 ? 'solda' : 'sagda'}" data-n="${n}"><a class="ana" style="--o:${i.oran}" href="${i.link}" target="_blank" rel="noopener" aria-label="${i.ad}: ${i.git}">${i.medya.map((m, k) => medyaHtml(m, !k)).join('')}${i.medya.length > 1 ? `<span class="cub">${i.medya.map((_, k) => `<i${k ? '' : ' class="on"'}></i>`).join('')}</span>` : ''}</a><div class="yan"><div class="ek${i.ek[2] ? ' tel' : ''}" style="--o:${i.ek[1]}">${medyaHtml(i.ek[0], 1)}</div><h3>${i.ad}</h3><p class="tur">${i.tur}</p><p>${i.metin}</p><a class="bag" href="${i.link}" target="_blank" rel="noopener">${i.git} ${ok}</a>${i.hikaye ? `<button class="bag oku" data-hikaye="${i.hikaye}"${i.yer ? ` data-yer="${i.yer}"` : ''}>Hikâyesini oku</button>` : ''}</div></article>`).join('');
$('#ray').innerHTML = ISLER.map((i, n) => `<button data-n="${n}" aria-label="${i.ad}"><span>${i.ad}</span></button>`).join('');
const isler = [...document.querySelectorAll('.is')].map((e, n) => ({ e, n, yon: n % 2 ? -1 : 1, ana: e.querySelector('.ana'), yan: e.querySelector('.yan'), m: [...e.querySelectorAll('.ana img,.ana video')], c: [...e.querySelectorAll('.cub i')], k: 0, z: 0, ust: 0, hepsi: [...e.querySelectorAll('img,video')], ac: 0 })), ray = [...document.querySelectorAll('#ray button')];
const git = n => scrollTo({ top: duz ? isler[n].e.getBoundingClientRect().top + scrollY - 40 : akisEl.offsetTop + merkez(n) * YAVAS * innerHeight + 2, behavior: duz ? 'instant' : 'smooth' });
ray.forEach((b, n) => b.addEventListener('click', () => git(n)));
document.querySelectorAll('a[href="#isler"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); git(0); }));
const yukle = i => { if (i.ac) return; i.ac = 1; for (const m of i.hepsi) { if (m.tagName === 'VIDEO') m.style.background = `url(${m.dataset.src.replace('.mp4', '.webp')}) center/cover`; m.src = m.dataset.src; } };
const sec = (i, k) => { if (k === i.k) return; const y = i.m[k]; if (y.tagName === 'IMG' && !(y.complete && y.naturalWidth)) return; for (const [d, v] of [[i.k, false], [k, true]]) { i.m[d].classList.toggle('on', v); i.c[d]?.classList.toggle('on', v); } i.k = k; oynat(i, true); };
const oynat = (i, v) => i.hepsi.forEach(m => { if (m.tagName !== 'VIDEO') return; if (v && !sakin && (m.classList.contains('on'))) m.play().catch(() => {}); else m.pause(); });
for (const i of isler) {
  if (!dokunma) { i.ana.addEventListener('pointermove', e => { const r = i.ana.getBoundingClientRect(); i.ust = 1; sec(i, sik(Math.floor((e.clientX - r.left) / r.width * i.m.length), 0, i.m.length - 1)); }); i.ana.addEventListener('pointerleave', () => { i.ust = 0; i.z = 0; }); }
  i.e.addEventListener('focusin', () => { if (!duz && ak.aktif !== i.n) git(i.n); });
}
if (duz) { document.documentElement.classList.add('duz'); akisEl.append($('#isler')); isler.forEach(yukle); } else akisEl.style.height = `calc(${(merkez(ISLER.length - 1) + .4) * YAVAS + 1} * 100svh)`;
// yetenek ve eğitim: öğe ekrana girer girmez kendi süresinde yerine oturur, kaydırmaya bağlı kalmaz
if (!duz) {
  const kaylar = [...document.querySelectorAll('.kay')]; kok.classList.add('kayar');
  const kayYon = () => kaylar.forEach(e => { const p = e.offsetParent || document.body; e.style.setProperty('--yon', e.offsetLeft + e.offsetWidth / 2 < p.offsetWidth / 2 ? -1 : 1); });
  kayYon(); addEventListener('resize', kayYon);
  const goz = new IntersectionObserver(g => g.forEach(o => { if (o.isIntersecting || o.boundingClientRect.top < 0) { o.target.classList.add('oturdu'); goz.unobserve(o.target); } }), { rootMargin: '0px 0px 5% 0px' });
  kaylar.forEach(e => goz.observe(e));
}
// Kaydırma yalnızca hangi sahnenin açık olduğunu seçer. Geliş ve gidiş CSS geçişidir: her sahne kendi süresinde sonuna kadar oturur,
// kaydırma nerede durursa dursun yarıda kalmaz ve ağır bir karede bile takılmaz.
const ac = k => {
  const once = ak.aktif; ak.aktif = k; kok.classList.toggle('akista', k >= 0);
  for (const i of isler) {
    if (Math.abs(i.n - k) < 3) yukle(i);
    i.e.classList.toggle('sahnede', i.n === k); i.e.classList.toggle('gecti', i.n < k);
    if (i.n === k) { i.z = 0; const v = i.m[i.k]; if (v.tagName === 'VIDEO' && v.readyState) v.currentTime = 0; clearTimeout(ak.oy); ak.oy = setTimeout(() => ak.aktif === k && oynat(i, true), 260); } else if (i.n === once) oynat(i, false);
  }
  ray[once]?.removeAttribute('aria-current'); ray[k]?.setAttribute('aria-current', 'true');
  const y = k >= 0 ? isler[k].yon : once >= 0 ? -isler[once].yon : 0; ak.hiz = -y * .9; if (k >= 0) { ak.hx = y > 0 ? .80 : .20; ak.hy = .52; }
};
function akisCiz(dt) {
  if (duz) return; const s = ak.s = (scrollY - akisEl.offsetTop) / innerHeight / YAVAS, k = ak.aktif, ilk = merkez(0) - ARA / 2, x = (s - ilk) / ARA;
  // sınırda ileri geri titremesin diye küçük bir pay bırakılır
  let y = x < 0 ? -1 : Math.min(isler.length - 1, Math.floor(x)); if (y !== k && Math.abs(x - Math.max(y, k)) < .04) y = k; if (y !== k) ac(y);
  const i = isler[ak.aktif], w = i ? 1 : 0; ak.ic = bekle(ak.ic, w, 4, dt); ak.yer = bekle(ak.yer, i ? i.yon * .105 : 0, 4, dt); ak.hiz = bekle(ak.hiz, 0, 2.6, dt);
  if (i && !i.ust && i.m.length > 1 && (i.z += dt) > (i.m[i.k].tagName === 'VIDEO' ? Math.min(14, i.m[i.k].duration || 6) : 2.8)) sec(i, (i.k + 1) % i.m.length), i.z = 0;
}
if (!duz) setTimeout(async () => { for (const i of isler) await Promise.all(i.hepsi.map(m => { const g = new Image(); g.src = m.dataset.src.replace('.mp4', '.webp'); return g.decode().catch(() => {}); })); }, 900); let akZ = 0; const akDongu = z => { if (!dur) requestAnimationFrame(akDongu); akisCiz(sik((z - akZ) / 1000, .001, .05)); akZ = z; };

// ---------- durum ----------
const D = { oyun: false, mod: 0, x: .5, y: .5, hx: .5, hy: .5, tut: 0, basili: false, bulunan: new Set(), tam: 0, elle: 0, zaman: 0, ufle: false, bx: 0, by: .85 };
let S = null, gorunur = true, sonZ = 0, yavas = 0, dur = false; requestAnimationFrame(akDongu);
function modSec(n) {
  D.mod = n; topuz.forEach((t, i) => { t.setAttribute('aria-checked', i === n); t.tabIndex = i === n ? 0 : -1; });
  if (S) S.son.uniforms.uVurgu.value.setStyle(FILTRE[n].renk, THREE.LinearSRGBColorSpace); D.tut = 0; ipucuYaz(); ses.filtre(n);
}
function ipucuYaz() {
  const i = FILTRE[D.mod], b = D.bulunan;
  $('#ipucu').textContent = b.size === 4 ? 'Dört işi de buldun. Kamera düğmesiyle filtreli kare çekebilirsin.' : b.has(D.mod) ? `${i.ad} bulundu. Başka bir renk seç.` : `${i.filtre}: ${i.ipucu} Yıldızı bulunca üzerine basılı tut.`;
}
topuz.forEach((t, i) => t.addEventListener('click', () => modSec(i)));
$('#orgu').addEventListener('keydown', e => { const y = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (y) { e.preventDefault(); e.stopPropagation(); modSec((D.mod + y + 4) % 4); topuz[D.mod].focus(); } });
function basla() { if (!S) return; scrollTo({ top: 0, behavior: 'instant' }); ak.s = 0; D.oyun = true; D.ufle = false; kok.classList.add('oynuyor'); modSec([0, 1, 2, 3].find(i => !D.bulunan.has(i)) ?? 0); D.hx = D.x = .5; D.hy = D.y = .5; tuval.focus({ preventScroll: true }); }
function cik() { D.oyun = D.basili = false; D.tut = 0; kok.classList.remove('oynuyor'); $('#basla').focus({ preventScroll: true }); }
$('#basla').addEventListener('click', basla); $('#cik').addEventListener('click', cik);
function bul(n) {
  D.bulunan.add(n); D.basili = false; D.tut = 0; topuz[n].classList.add('bulundu'); topuz[n].setAttribute('aria-label', FILTRE[n].filtre + ', bulundu'); ses.bul(n);
  const i = FILTRE[n]; $('#kartImg').src = yol(i.medya[0]); $('#kartAd').textContent = i.ad; $('#kartMetin').textContent = i.metin; $('#kartLink').href = i.link; const ac = () => { if (parmak) return setTimeout(ac, 60); $('#kart').showModal(); acildi = performance.now(); }; setTimeout(ac, sakin ? 60 : 500);
}
// yıldıza basılı tutan parmak kalkarken karttaki bağlantıya basmış sayılmasın
let acildi = 0, parmak = false; $('#kart').addEventListener('click', e => { if (performance.now() - acildi < 450) { e.preventDefault(); e.stopPropagation(); } }, true);
$('#kart').addEventListener('close', () => { const s = [0, 1, 2, 3].find(i => !D.bulunan.has(i)); if (s !== undefined) modSec(s); else ipucuYaz(); tuval.focus({ preventScroll: true }); });
document.querySelectorAll('[data-kapat]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
document.querySelectorAll('dialog').forEach(d => { let bas = false; d.addEventListener('pointerdown', e => { bas = e.target === d; }); d.addEventListener('click', e => { if (bas && e.target === d) d.close(); bas = false; }); });
document.querySelectorAll('[data-hikaye]').forEach(b => b.addEventListener('click', () => {
  const d = document.getElementById(b.dataset.hikaye), v = [...d.querySelectorAll('video')]; d.querySelectorAll('[data-src]').forEach(m => { if (m.tagName === 'VIDEO') m.poster = m.dataset.src.replace('.mp4', '.webp') + SURUM; m.src = m.dataset.src + SURUM; m.removeAttribute('data-src'); });
  kok.classList.add('okuyor'); d.showModal(); d.scrollTop = 0; if (b.dataset.yer) d.scrollTop = document.getElementById(b.dataset.yer).offsetTop - 28; if (!sakin) v.forEach(x => x.play().catch(() => {})); d.addEventListener('close', () => { v.forEach(x => x.pause()); kok.classList.remove('okuyor'); }, { once: true });
}));
$('#foto').addEventListener('click', () => { if (!S) return; D.tam = 1; ciz(0); $('#kareImg').src = S.r.domElement.toDataURL('image/jpeg', .92); D.tam = 0; $('#kare').showModal(); });

// ---------- girdi ----------
const yer = e => { const r = tuval.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height]; };
let son_ = null;
addEventListener('pointermove', e => {
  if (!S || !gorunur) return; const [x, y] = yer(e), t = performance.now();
  D.hx = x; D.hy = D.oyun && e.pointerType === 'touch' ? Math.min(1, y + .09) : y; D.elle = e.pointerType === 'touch' ? 1.6 : 6;
  if (son_ && t - son_[2] < 120) { const dt = Math.max(.008, (t - son_[2]) / 1000), g = S.gor; alan.vx = bekle(alan.vx, sik((x - son_[0]) * g.h * g.en / dt, -1.4, 1.4), 10, dt); alan.vy = bekle(alan.vy, sik((y - son_[1]) * g.h / dt, -1.4, 1.4), 10, dt); }
  son_ = [x, y, t];
}, { passive: true });
sahneEl.addEventListener('pointerdown', e => {
  if (!S || e.target.closest('a,button,dialog')) return; const [x, y] = yer(e); son_ = null;
  D.hx = x; D.hy = D.oyun && e.pointerType === 'touch' ? Math.min(1, y + .09) : y; D.elle = 4;
  if (D.oyun) { D.basili = parmak = true; tuval.setPointerCapture(e.pointerId); } else { D.ufle = true; ufle(sakin ? 4 : 9); }
});
function ufle(g) { const v = S.gor; alan.uf.x = v.cx + (D.hx - .5) * v.h * v.en; alan.uf.y = v.cy + (D.hy - .5) * v.h; alan.uf.g = Math.max(alan.uf.g, g); }
const birak = () => { parmak = false; D.basili = D.ufle = false; }; addEventListener('pointerup', birak); addEventListener('pointercancel', birak);
const tus = {};
addEventListener('keydown', e => {
  if (!D.oyun || document.querySelector('dialog[open]')) return; if (e.key === 'Escape') return cik(); if (e.key >= '1' && e.key <= '4') return modSec(+e.key - 1); if (e.target.closest('button')) return;
  if (e.key.startsWith('Arrow') || e.key === ' ') { e.preventDefault(); tus[e.key] = 1; if (e.key === ' ') D.basili = true; }
});
addEventListener('keyup', e => { delete tus[e.key]; if (e.key === ' ') D.basili = false; });

// ---------- ses: iz yaklaştıkça akort olan iki ton ----------
const ses = (() => {
  let c, ana, o1, o2, g2, acik = false; const N = [220, 246.94, 293.66, 369.99];
  function kur() {
    c = new (window.AudioContext || window.webkitAudioContext)(); ana = c.createGain(); ana.gain.value = 0; ana.connect(c.destination);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; f.connect(ana);
    o1 = c.createOscillator(); o1.type = 'triangle'; o2 = c.createOscillator(); o2.type = 'sawtooth'; g2 = c.createGain(); g2.gain.value = .0;
    const g1 = c.createGain(); g1.gain.value = .5; o1.connect(g1).connect(f); o2.connect(g2).connect(f); o1.start(); o2.start();
  }
  const b = $('#ses'); const [kapali, acikI] = b.querySelectorAll('svg'); acikI.style.display = 'none';
  b.addEventListener('click', () => { try { if (!c) kur(); c.resume(); acik = !acik; ana.gain.setTargetAtTime(acik ? .09 : 0, c.currentTime, .1); } catch { acik = false; } b.setAttribute('aria-pressed', acik); b.setAttribute('aria-label', acik ? 'Sesi kapat' : 'Sesi aç'); kapali.style.display = acik ? 'none' : ''; acikI.style.display = acik ? '' : 'none'; });
  return {
    filtre(n) { if (c) o1.frequency.setTargetAtTime(N[n] / 2, c.currentTime, .05); },
    yakin(v) { if (!c || !acik) return; const t = c.currentTime; o2.frequency.setTargetAtTime(N[D.mod] * (1 + .16 * (1 - v)), t, .05); g2.gain.setTargetAtTime(D.oyun ? .04 + v * .3 : 0, t, .08); ana.gain.setTargetAtTime(D.oyun ? .09 : 0, t, .15); },
    bul(n) { if (!c || !acik) return; [1, 1.25, 1.5, 2].forEach((k, i) => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * .09; o.frequency.value = N[n] * k * 2; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .9); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 1); }); }
  };
})();

// ---------- sahne ----------
async function kur() {
  const r = new THREE.WebGLRenderer({ canvas: tuval, antialias: false, alpha: true, powerPreference: 'high-performance' }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.setClearColor(0, 0);
  const mobil = matchMedia('(max-width:820px)').matches, yuk = $('#yuk'), K = await karakterKur(r, { hafif: mobil, ilerleme: v => { yuk.textContent = `Karakter yükleniyor, %${Math.min(100, Math.round(v / .7 * 100))}`; } });
  // izler: iki omuz, kulaklık (başla döner), fiyonk
  const izler = [[[-.196, .569, .075]], [[.098, .815, .02], 1], [[.192, .577, .095]], [[.004, .679, .15]]].map(([p, b]) => ({ p: new THREE.Vector3(...p), b }));
  const renk = new THREE.WebGLRenderTarget(4, 4, { samples: 4 }), bil = new THREE.WebGLRenderTarget(4, 4); bil.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const V2 = THREE.Vector2, U = o => Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value }])), kam = K.kam;
  const son = new THREE.ShaderMaterial({ vertexShader: tepe, fragmentShader: parca, depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: U({ tRenk: renk.texture, tBilgi: bil.texture, tDerin: bil.depthTexture, uBoy: new V2, uMercek: new V2, uIz: new V2, uTepe: new V2(.5, .9), uCap: .17, uZaman: 0, uIzVar: 0, uTut: 0, uYakin: 0, uAc: 0, uTam: 0, uMod: 0, uTersIzdusum: kam.projectionMatrixInverse, uKamera: kam.matrixWorld, uTersDon: new THREE.Matrix4, uKonum: kam.position, uVurgu: new THREE.Color }) });
  const dort = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), son), ds = new THREE.Scene, dk = new THREE.OrthographicCamera; dort.frustumCulled = false; ds.add(dort);
  S = { r, K, izler, renk, bil, son, ds, dk, z: 0, gor: { cx: 0, cy: .7, h: .7, en: 1 }, oran: Math.min(devicePixelRatio, mobil ? 1.5 : 1.75) };
  boyut(); new ResizeObserver(boyut).observe(sahneEl); modSec(0);
}
function boyut() {
  const w = sahneEl.clientWidth, h = sahneEl.clientHeight, { r, renk, bil, oran } = S; r.setPixelRatio(oran); r.setSize(w, h, false); const W = Math.round(w * oran), H = Math.round(h * oran); renk.setSize(W, H); bil.setSize(W, H); S.son.uniforms.uBoy.value.set(W, H); S.gor.en = w / h; S.dar = w <= 820; S.H = H; S.wh = [w, h];
  for (const q of harf) q.e.style.transform = ''; for (const c of adlar) c.style.cssText = 'transition:none;transform:none'; const t = tuval.getBoundingClientRect(); for (const q of harf) { const b = q.e.getBoundingClientRect(); q.mx = (b.left + b.width / 2 - t.left) / t.width; q.my = 1 - (b.top + b.height / 2 - t.top) / t.height; } for (const c of adlar) c.style.cssText = '';
}
const _w = new THREE.Vector3; let yakin = 0, izVar = 0, izUz = 9; const izUstunde = () => D.oyun && izVar > .5 && izUz < .055;
function guncelle(dt) {
  const { K, izler, son, gor } = S, u = son.uniforms, dar = S.dar; D.zaman += dt; const t = D.zaman; D.elle = Math.max(0, D.elle - dt);
  S.z = bekle(S.z, D.oyun ? 1 : 0, 4, dt);
  if (D.oyun) { const h = .55 * dt; if (tus.ArrowLeft) D.hx -= h / gor.en; if (tus.ArrowRight) D.hx += h / gor.en; if (tus.ArrowUp) D.hy += h; if (tus.ArrowDown) D.hy -= h; D.hx = sik(D.hx, 0, 1); D.hy = sik(D.hy, 0, 1); }
  // görünüm: masaüstünde yüz merkezde, telefonda omuzlar enine sığar
  gor.h = dar ? Math.max(.50 / gor.en, .8) - .03 * S.z : Math.max(.70, .62 / gor.en) - .05 * S.z + ak.ic * .13; gor.cy = dar ? .955 - gor.h * (.27 - .02 * S.z) + .068 - .04 * S.z - ak.ic * .165 : .695 + ak.ic * .062; gor.cx = .004 + (dar ? 0 : ak.yer * gor.h * gor.en);
  const w = gor.h * gor.en, X = v => gor.cx + (v - .5) * w, Y = v => gor.cy + (v - .5) * gor.h;
  // kimse yokken bakış ve esinti kendi gezer
  let bx = X(D.hx), by = Y(D.hy); if (!D.oyun && !D.elle) { const s = sakin ? 0 : 1; bx = .30 * sin(t * .42) * s + .04; by = .86 + .07 * sin(t * .31 + 1) * s; }
  // akışta: gelen işe bakar, işin itelediği hava saçı savurur
  if (ak.ic > .02 && !D.oyun) { const k = ak.ic * (D.elle ? .72 : 1); bx += (X(ak.hx) - bx) * k; by += ((dar ? .74 : Y(ak.hy) + .05) - by) * k; if (Math.abs(ak.hiz) > .01) { alan.vx = bekle(alan.vx, sik(ak.hiz * .5, -.45, .45) * (sakin ? 0 : 1), 4, dt); } }
  D.bx = bekle(D.bx, bx, D.elle || D.oyun ? 18 : ak.ic > .02 ? 2.6 : 1.6, dt); D.by = bekle(D.by, by, D.elle || D.oyun ? 18 : ak.ic > .02 ? 2.6 : 1.6, dt); alan.x = D.bx; alan.y = D.by;
  if (sakin) { alan.vx *= .3; alan.vy *= .3; } if (D.ufle && !D.oyun) ufle(sakin ? 2.5 : 7);
  K.guncelle(sakin && !D.elle && !D.oyun ? Math.min(dt, .004) : dt, { x: D.bx, y: D.by, bas: D.oyun ? .55 : 1 }); K.gor(gor.cx, gor.cy, gor.h, gor.en, S.H);
  // harfler
  for (const q of harf) { const px = X(q.mx), py = Y(q.my), dx = px - alan.x, dy = py - alan.y, g = Math.exp(-(dx * dx + dy * dy) / .02); let fx = alan.vx * g * 260, fy = -alan.vy * g * 260, fa = alan.vx * g * 60 * (dy > 0 ? 1 : -1);
    if (alan.uf.g > .1) { const ux = px - alan.uf.x, uy = py - alan.uf.y, r = Math.hypot(ux, uy) + .04, k = alan.uf.g * Math.exp(-r * r / .16) * 62; fx += ux / r * k; fy -= uy / r * k; fa += ux / r * k * .16; }
    q.vx += (fx - q.x * 90 - q.vx * 9) * dt; q.vy += (fy - q.y * 90 - q.vy * 9) * dt; q.va += (fa - q.a * 80 - q.va * 7) * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.va * dt;
    const s = sakin ? 0 : 1, d = `translate(${(q.x * s).toFixed(2)}px,${(q.y * s).toFixed(2)}px) rotate(${(q.a * s).toFixed(2)}deg)`; if (d !== q.d) q.e.style.transform = q.d = d; }
  // mercek ve iz
  D.x = bekle(D.x, D.hx, 16, dt); D.y = bekle(D.y, D.hy, 16, dt); const iz = izler[D.mod]; _w.copy(iz.p); if (iz.b) K.basaGore(_w); _w.project(K.kam); const ix = _w.x * .5 + .5, iy = _w.y * .5 + .5;
  izVar = D.oyun && !D.bulunan.has(D.mod) ? 1 : 0; izUz = Math.hypot((ix - D.x) * gor.en, iy - D.y); yakin = bekle(yakin, izVar ? Math.max(0, 1 - izUz / .42) : 0, 10, dt);
  if (D.basili && izUstunde()) { D.tut = Math.min(1, D.tut + dt / .9); if (D.tut >= 1) bul(D.mod); } else D.tut = Math.max(0, D.tut - dt * 2); ses.yakin(yakin);
  u.uZaman.value = sakin ? 1 : t; u.uMercek.value.set(D.x, D.y); u.uIz.value.set(ix, iy); u.uIzVar.value = izVar; u.uTut.value = D.tut; u.uYakin.value = yakin; u.uMod.value = D.mod; u.uCap.value = dar ? .125 : .18; u.uAc.value = D.oyun ? bekle(u.uAc.value, 1, 6, dt) : u.uAc.value < .02 ? 0 : bekle(u.uAc.value, 0, 9, dt);
}
function ciz(dt) {
  if (dt) guncelle(dt); const { r, K, renk, bil, son, ds, dk } = S, ac = son.uniforms.uAc.value > 0 || D.tam; son.uniforms.uTam.value = D.tam;
  K.uGec.value = 0; r.setRenderTarget(renk); r.render(K.sahne, K.kam);
  if (ac) { K.bilgi(true); r.setRenderTarget(bil); r.render(K.sahne, K.kam); K.bilgi(false); }
  r.setRenderTarget(null); r.render(ds, dk);
}

// ---------- döngü: yalnız sahne görünürken; yavaşlarsa çözünürlük düşer ----------
new IntersectionObserver(e => { gorunur = e[0].isIntersecting; }).observe(sahneEl);
function dongu(z) {
  if (dur) return; requestAnimationFrame(dongu); const ham = z - sonZ, dt = Math.min(.05, ham / 1000 || .016); sonZ = z; if (!gorunur || document.hidden || document.querySelector('dialog[open]')) return;
  if (ham < 200) { yavas = ham > 28 ? yavas + 1 : Math.max(0, yavas - .5); if (yavas > 40 && S.oran > .75) { S.oran *= .82; yavas = 0; boyut(); } } ciz(dt);
}
const elle = new URLSearchParams(location.search).has('dur'); // test için döngüsüz açılış
kur().then(async () => { await document.fonts.ready; boyut(); for (let i = 0; i < 40; i++) guncelle(.016); kok.classList.add('hazir');
  if (elle) { await S.K.kalanlar; dur = true; window.__t = { YAVAS, ak, akisCiz, D, S, alan, ciz, guncelle, modSec, basla, cik, ufle, iz: () => ({ izVar, izUz, yakin }) }; } else requestAnimationFrame(dongu); })
  .catch(h => { console.error(h); $('#yuk').textContent = 'Bu tarayıcı 3B sahneyi açamadı. İşler aşağıda.'; $('#basla').hidden = true; });
