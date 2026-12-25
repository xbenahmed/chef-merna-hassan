(() => {
'use strict';
const D = window.MERNA, S = D.store;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = n => Number(n).toLocaleString('en-US', {maximumFractionDigits: 2});
const byId = Object.fromEntries(D.items.map(i => [i.id, i]));
const catOf = Object.fromEntries(D.cats.map(c => [c.k, c]));
const LOGO = 'logo/logo-256.png';
const WA = 'https://wa.me/' + S.wa;
const IC = window.ICONS;

// ---------- state ----------
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
let cart = load('mcart', []).filter(l => byId[l.id]);
let ful = load('mful', {mode: 'delivery', branch: 'feryal'});

// ---------- helpers ----------
const unitLine = u => ({'كيلو': 'بالكيلو', 'نص كيلو': 'النص كيلو', 'وجبة': 'الوجبة'}[u] || (u ? u : ''));
const step = u => u === 'كيلو' ? 0.5 : 1;
const qtyText = (q, u) => u === 'كيلو' ? `${fmt(q)} كيلو` : u === 'نص كيلو' ? `${fmt(q)} × نص كيلو` : u === 'وجبة' ? `${fmt(q)} وجبة` : `${fmt(q)}`;
const priceOf = (it, opt) => it.opts ? (it.opts.find(o => o[0] === opt) || it.opts[0])[1] : it.p;
const minPrice = it => it.opts ? Math.min(...it.opts.map(o => o[1])) : it.p;
const isPigeon = it => it.ar.includes('حمام') && it.pre;
const badges = it => {
  const b = [];
  if (it.pre) b.push('بالحجز');
  if (it.ar.includes('بلدي') || it.c === 'butchery') b.push('بلدي');
  if (it.c === 'croquettes') b.push('جديد');
  return b.slice(0, 2);
};
const norm = s => String(s).toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\u064B-\u0652ـ]/g, '');
const imgTag = (it, cls = '') => it.img
  ? `<img src="img/${it.img}.webp" alt="${esc(it.ar)}" loading="lazy" width="640" height="640" class="${cls}">`
  : '';
const cartQty = id => cart.filter(l => l.id === id).reduce((a, l) => a + l.qty, 0);
const toast = msg => { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 2200); };

// ---------- cards ----------
function bottomHTML(it) {
  if (minPrice(it) == null) return `<span class="ask">اسأل عن السعر</span><button class="add ph-ic" data-call aria-label="اتصل واسأل">${IC.phone}</button>`;
  const price = `<span class="price">${it.opts ? '<em>من </em>' : ''}${fmt(minPrice(it))} <em>ج</em></span>`;
  const q = cartQty(it.id);
  if (q && !it.opts) return price + `<div class="qmini" data-stop><button data-dec aria-label="أقل">−</button><span>${fmt(q)}</span><button data-inc aria-label="أكتر">+</button></div>`;
  return price + `<button class="add" data-add aria-label="أضف ${esc(it.ar)}">+</button>`;
}
function cardHTML(it) {
  const ph = it.img
    ? `<div class="ph">${imgTag(it)}`
    : `<div class="ph fb"><img src="${LOGO}" alt="" loading="lazy"><span>${esc(catOf[it.c].ar.split(':')[0])}</span>`;
  const b = badges(it);
  return `<article class="card" data-id="${it.id}" tabindex="0" aria-label="${esc(it.ar)}">${ph}${b.length ? `<div class="bdg">${b.map(x => `<span>${x}</span>`).join('')}</div>` : ''}</div>
    <div class="cb"><h4>${esc(it.ar)}</h4><small>${esc(unitLine(it.u)) || '&nbsp;'}</small><div class="bot">${bottomHTML(it)}</div></div></article>`;
}
function refreshCards(id) { $$(`.card[data-id="${id}"] .bot`).forEach(b => b.innerHTML = bottomHTML(byId[id])); }

// ---------- render home ----------
function catImage(k) { const it = D.items.find(i => i.c === k && i.img); return it ? it.img : null; }
$('#catTiles').innerHTML = D.cats.map(c => {
  const im = catImage(c.k);
  return `<a href="#cat-${c.k}"><div class="ci">${im ? `<img src="img/${im}.webp" alt="" loading="lazy">` : `<img class="lg" src="${LOGO}" alt="">`}</div>${esc(shortCat(c.ar))}</a>`;
}).join('');
function shortCat(n) { if (n.startsWith('منتجات أخرى')) return 'سمبوسة وبشاميل'; return n.replace('قسم ', '').replace(' (بلدي)', '').replace(' (جديد)', '').replace(' بريميم', ''); }

const handIds = ['pigeon', ...D.items.filter(i => ['stuffed', 'other', 'croquettes'].includes(i.c) && i.img && i.id !== 'pigeon').map(i => i.id)];
const seenImg = new Set();
$('#handmade').innerHTML = handIds.map(id => byId[id]).filter(it => it && !seenImg.has(it.img) && seenImg.add(it.img)).slice(0, 7).map(cardHTML).join('');

$('#chips').innerHTML = D.cats.map(c => `<button data-k="${c.k}">${esc(shortCat(c.ar))}</button>`).join('');
$('#side').innerHTML = D.cats.map(c => {
  const im = catImage(c.k), n = D.items.filter(i => i.c === c.k).length;
  return `<button data-k="${c.k}"><img class="si" src="${im ? `img/${im}.webp` : LOGO}" alt="" loading="lazy">${esc(shortCat(c.ar))}<small>${n}</small></button>`;
}).join('');

function renderMenu(q = '') {
  const nq = norm(q.trim());
  let total = 0;
  $('#sections').innerHTML = D.cats.map(c => {
    const list = D.items.filter(i => i.c === c.k && (!nq || norm(i.ar + ' ' + i.en + ' ' + (i.d || '')).includes(nq)));
    total += list.length;
    if (!list.length) return '';
    return `<section class="cat-sec" id="cat-${c.k}" data-k="${c.k}"><h3>${esc(c.ar)}</h3><div class="cnt">${list.length} صنف</div>${c.note ? `<div class="note">${esc(c.note)}</div>` : ''}<div class="grid">${list.map(cardHTML).join('')}</div></section>`;
  }).join('');
  const nr = $('#noRes');
  nr.hidden = total > 0;
  if (!total) nr.innerHTML = `<img src="${LOGO}" alt=""><p>مالقيناش «${esc(q)}». جرّب كلمة تانية أو <a href="tel:${S.call}" style="color:var(--acc);font-weight:800">اتصل واسأل</a>.</p>`;
  spy();
}

// ---------- scroll spy ----------
let io;
function setActive(k) {
  $$('#chips button,#side button').forEach(b => b.classList.toggle('on', b.dataset.k === k));
  const chip = $(`#chips button[data-k="${k}"]`), box = $('#chips');
  if (chip && box.scrollWidth > box.clientWidth) {
    const r = chip.getBoundingClientRect(), br = box.getBoundingClientRect();
    if (r.left < br.left || r.right > br.right) box.scrollBy({left: r.left - br.left - (br.width - r.width) / 2, behavior: 'smooth'});
  }
}
function spy() {
  io && io.disconnect();
  io = new IntersectionObserver(es => {
    const vis = es.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
    if (vis) setActive(vis.target.dataset.k);
  }, {rootMargin: '-140px 0px -55% 0px'});
  $$('.cat-sec').forEach(s => io.observe(s));
}
function goCat(k) { const s = $('#cat-' + k); if (s) s.scrollIntoView({behavior: 'smooth', block: 'start'}); setActive(k); }
$('#chips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) goCat(b.dataset.k); });
$('#side').addEventListener('click', e => { const b = e.target.closest('button'); if (b) goCat(b.dataset.k); });

// ---------- search / theme ----------
$('#searchBtn').onclick = () => { const s = $('#searchBar'); s.hidden = !s.hidden; if (!s.hidden) $('#q').focus(); else { $('#q').value = ''; renderMenu(); } };
let qt; $('#q').addEventListener('input', e => { clearTimeout(qt); qt = setTimeout(() => { renderMenu(e.target.value); if (e.target.value) $('#menu').scrollIntoView({behavior: 'smooth'}); }, 180); });
function themeIcon() { const dark = document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches); $('#themeBtn').innerHTML = dark ? '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>' : IC.moon; return dark; }
$('#themeBtn').onclick = () => { const dark = themeIcon(); const t = dark ? 'light' : 'dark'; document.documentElement.dataset.theme = t; try { localStorage.setItem('mt', t); } catch {} themeIcon(); };
themeIcon();

// ---------- fulfilment ----------
function renderFul() {
  $$('.switch button').forEach(b => b.classList.toggle('on', b.dataset.f === ful.mode));
  const bp = $('#branchPick');
  bp.hidden = ful.mode !== 'pickup';
  bp.innerHTML = S.branches.map(b => `<button data-b="${b.k}" class="${ful.branch === b.k ? 'on' : ''}">${esc(b.ar)}</button>`).join('');
  save('mful', ful);
}
$('.switch').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { ful.mode = b.dataset.f; renderFul(); } });
$('#branchPick').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { ful.branch = b.dataset.b; renderFul(); } });

// ---------- branches + socials ----------
$('#branchCards').innerHTML = S.branches.map(b => `<div class="bcard"><h3>${esc(b.ar)}</h3>${b.delivery ? '' : '<span class="chip">التوصيل من الفرع ده قريبًا، والاستلام متاح</span>'}<p>${esc(b.addr)}</p>
  <div class="acts"><a href="tel:${b.phone}">${IC.phone} اتصل بالفرع <span style="direction:ltr;margin-inline-start:6px">${b.phoneShow}</span></a><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.maps)}" target="_blank" rel="noopener">افتح الخريطة</a></div></div>`).join('');
$('#soc').innerHTML = [['فيسبوك', S.fb], ['إنستجرام', S.ig], ['تيك توك', S.tt]].map(s => `<a href="${s[1]}" target="_blank" rel="noopener">${s[0]}</a>`).join('');

// ---------- modal plumbing ----------
let lastFocus;
function openLayer(el) { lastFocus = document.activeElement; $('#dim').hidden = false; el.hidden = false; document.body.style.overflow = 'hidden'; const f = el.querySelector('button,a,input'); f && f.focus({preventScroll: true}); }
function closeAll() { ['#sheet', '#drawer', '#dim'].forEach(s => $(s).hidden = true); $('#sheet').className = 'sheet'; document.body.style.overflow = ''; lastFocus && lastFocus.focus && lastFocus.focus({preventScroll: true}); }
$('#dim').onclick = closeAll;
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });

// ---------- product sheet ----------
function openProduct(id) {
  const it = byId[id]; if (!it) return;
  let opt = it.opts ? it.opts[0][0] : null, q = it.u === 'كيلو' ? 1 : 1;
  const sh = $('#sheet');
  const draw = () => {
    const p = priceOf(it, opt);
    sh.innerHTML = `<button class="x" data-close aria-label="قفل">✕</button><div class="grab"></div>
      <div class="big ${it.img ? '' : 'fb'}">${it.img ? imgTag(it) : `<img src="${LOGO}" alt="">`}</div>
      <div class="sb"><h3>${esc(it.ar)}</h3><div class="u">${esc(unitLine(it.u))}${it.u ? '' : esc(catOf[it.c].ar.split(':')[0])}</div>
      ${it.d ? `<p class="desc">${esc(it.d)}</p>` : ''}
      ${p != null ? `<div class="p">${fmt(p)} ج${it.u ? ` <span style="font-size:14px;color:var(--mute)">/ ${esc(it.u)}</span>` : ''}</div>` : `<div class="p" style="color:var(--mute);font-size:18px">اسأل عن السعر</div>`}
      ${it.opts ? `<div class="opts">${it.opts.map(o => `<button data-opt="${esc(o[0])}" class="${o[0] === opt ? 'on' : ''}">${esc(o[0])} • ${fmt(o[1])} ج</button>`).join('')}</div>` : ''}
      ${p != null ? `<div class="qty"><button data-q="-1" aria-label="أقل">−</button><b>${qtyText(q, it.u)}</b><button data-q="1" aria-label="أكتر">+</button></div>` : ''}
      ${it.pre ? `<div class="pre">${isPigeon(it) ? 'بيتعمل بالحجز ويتسلم يوم الاتنين أو الخميس، هتختار اليوم وإنت بتكمّل الطلب.' : 'بيتعمل بالحجز، احجز النهارده واستلم من بكرة. هتختار اليوم وإنت بتكمّل الطلب.'}</div>` : ''}
      ${it.c === 'chicken' ? '<div class="pre" style="background:var(--soft)">السعر لوزن كيلو وبيتغير حسب بورصة الفراخ.</div>' : ''}
      ${p != null ? `<button class="cta" data-addsheet>أضف للسلة • ${fmt(p * q)} ج</button>` : ''}
      <div class="sb-acts"><a class="wa" href="${WA}?text=${encodeURIComponent('السلام عليكم، ممكن أسأل عن: ' + it.ar)}">${IC.wa} اطلب على واتساب</a><a class="call" href="tel:${S.call}">${IC.phone} اتصل الآن</a></div></div>`;
  };
  draw();
  sh.onclick = e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.close != null) return closeAll();
    if (t.dataset.opt) { opt = t.dataset.opt; draw(); }
    if (t.dataset.q) { const s = step(it.u); q = Math.max(s, +(q + s * +t.dataset.q).toFixed(2)); draw(); }
    if (t.dataset.addsheet != null) { addToCart(it.id, opt, q); closeAll(); toast('اتضاف للسلة'); }
  };
  openLayer(sh);
}
function openCalls() {
  const sh = $('#sheet'); sh.className = 'sheet calls';
  sh.innerHTML = `<button class="x" data-close aria-label="قفل">✕</button><div class="grab"></div><div class="sb"><h3>كلّمينا</h3>
    <div class="callrow"><span>طلبات وواتساب<b>${S.callShow}</b></span><div><a class="c" href="tel:${S.call}">${IC.phone} اتصل</a><a class="w" href="${WA}">واتساب</a></div></div>
    <div class="callrow" style="border:0"><span>خط تاني<b>${S.call2Show}</b></span><div><a class="c" href="tel:${S.call2}">${IC.phone} اتصل</a></div></div></div>`;
  sh.onclick = e => { if (e.target.closest('[data-close]')) closeAll(); };
  openLayer(sh);
}

// ---------- cart ----------
function addToCart(id, opt, q) {
  const key = id + '|' + (opt || '');
  const l = cart.find(x => x.key === key);
  if (l) l.qty = +(l.qty + q).toFixed(2); else cart.push({key, id, opt, qty: q});
  saveCart(); refreshCards(id);
  const ic = $('#cartBtn'); ic.classList.remove('bump'); void ic.offsetWidth; ic.classList.add('bump');
}
function changeLine(key, dir) {
  const l = cart.find(x => x.key === key); if (!l) return;
  const s = step(byId[l.id].u);
  l.qty = +(l.qty + s * dir).toFixed(2);
  if (l.qty < s) cart = cart.filter(x => x !== l);
  saveCart(); refreshCards(l.id);
}
function saveCart() { save('mcart', cart); updateCartUI(); }
const lineTotal = l => priceOf(byId[l.id], l.opt) * l.qty;
const cartTotal = () => cart.reduce((a, l) => a + lineTotal(l), 0);
function updateCartUI() {
  const n = cart.length, c = $('#cartCount');
  c.hidden = !n; c.textContent = n;
  const pill = $('#cartPill'); pill.hidden = !n;
  if (n) { $('#pillTxt').textContent = `السلة • ${n} ${n === 1 ? 'صنف' : n === 2 ? 'صنفين' : n <= 10 ? 'أصناف' : 'صنف'}`; $('#pillTot').textContent = `${fmt(cartTotal())} ج ←`; }
  document.body.style.setProperty('--extra', n ? '60px' : '0px');
}
$('#cartBtn').onclick = () => openCart();
$('#cartPill').onclick = () => openCart();

// menu card clicks (delegated)
document.addEventListener('click', e => {
  const card = e.target.closest('.card'); if (!card) return;
  const id = card.dataset.id, it = byId[id];
  if (e.target.closest('[data-call]')) return openCalls();
  if (e.target.closest('[data-inc]')) return changeQtyCard(id, 1);
  if (e.target.closest('[data-dec]')) return changeQtyCard(id, -1);
  if (e.target.closest('[data-stop]')) return;
  if (e.target.closest('[data-add]')) { if (it.opts || it.pre) return openProduct(id); addToCart(id, null, it.u === 'كيلو' ? 1 : 1); toast('اتضاف للسلة'); return; }
  openProduct(id);
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('card')) { e.preventDefault(); openProduct(e.target.dataset.id); } });
function changeQtyCard(id, dir) { const l = cart.find(x => x.id === id); if (l) changeLine(l.key, dir); }

// ---------- preorder dates ----------
const DAYS = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];
function preorderDates() {
  const pre = cart.map(l => byId[l.id]).filter(i => i.pre);
  if (!pre.length) return null;
  const pig = pre.some(isPigeon);
  const out = [], d = new Date(); d.setHours(12, 0, 0, 0);
  for (let i = 1; out.length < 6 && i < 30; i++) {
    const x = new Date(d); x.setDate(d.getDate() + i);
    if (pig && ![1, 4].includes(x.getDay())) continue;
    out.push({v: x.toISOString().slice(0, 10), t: `${DAYS[x.getDay()]} ${x.getDate()}/${x.getMonth() + 1}`});
  }
  return {pig, out};
}

// ---------- drawer views ----------
let form = load('mform', {name: '', phone: '', area: '', addr: '', mark: '', note: '', pay: 'cod', date: ''});
function openCart() { drawCart(); openLayer($('#drawer')); }
function lineHTML(l) {
  const it = byId[l.id];
  return `<div class="line">${it.img ? `<img class="lp" src="img/${it.img}.webp" alt="">` : `<img class="lp" src="${LOGO}" alt="" style="object-fit:contain;padding:8px">`}
    <div><b>${esc(it.ar)}${l.opt ? ' ' + esc(l.opt) : ''}</b><small>${esc(unitLine(it.u))}</small>
    <div class="mini"><button data-l="${esc(l.key)}" data-d="-1" aria-label="أقل">−</button><span>${qtyText(l.qty, it.u)}</span><button data-l="${esc(l.key)}" data-d="1" aria-label="أكتر">+</button></div></div>
    <div class="lt"><b class="price" style="font-size:17px">${fmt(lineTotal(l))} ج</b><br><button class="rm" data-rm="${esc(l.key)}">شيل</button></div></div>`;
}
function drawCart() {
  const dr = $('#drawer');
  if (!cart.length) {
    dr.innerHTML = `<div class="dh"><button class="ic" data-close aria-label="رجوع">→</button><b>السلة</b></div><div class="db"><div class="empty"><img src="${LOGO}" alt=""><h3>السلة فاضية</h3><p>اختار من المنيو وهتلاقي طلبك هنا.</p><button class="cta" data-close style="max-width:260px;margin:0 auto">شوف المنيو</button></div></div>`;
  } else {
    const now = cart.filter(l => !byId[l.id].pre), pre = cart.filter(l => byId[l.id].pre);
    dr.innerHTML = `<div class="dh"><button class="ic" data-close aria-label="رجوع">→</button><b>السلة</b></div><div class="db">
      ${now.map(lineHTML).join('')}${pre.length ? `<div class="group">بالحجز</div>${pre.map(lineHTML).join('')}` : ''}
      <div class="sum"><div><span>الأصناف</span><span>${fmt(cartTotal())} ج</span></div><div><span>${ful.mode === 'pickup' ? 'استلام من الفرع' : 'التوصيل'}</span><span>${ful.mode === 'pickup' ? 'مجاني' : 'بيتحدد حسب المنطقة'}</span></div><div class="tot"><span>الإجمالي</span><span>${fmt(cartTotal())} ج</span></div></div>
      </div><div class="df"><button class="cta" data-go>كمّل الطلب</button><p class="alt">أو <a href="${WA}?text=${encodeURIComponent(cartText())}">اطلب على واتساب على طول</a></p></div>`;
  }
  dr.onclick = e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.close != null) return closeAll();
    if (t.dataset.l) { changeLine(t.dataset.l, +t.dataset.d); drawCart(); }
    if (t.dataset.rm) { const l = cart.find(x => x.key === t.dataset.rm); cart = cart.filter(x => x.key !== t.dataset.rm); saveCart(); l && refreshCards(l.id); drawCart(); }
    if (t.dataset.go != null) drawCheckout();
  };
}
function cartLines() { return cart.map(l => { const it = byId[l.id]; return `- ${qtyText(l.qty, it.u)} ${it.ar}${l.opt ? ' ' + l.opt : ''} = ${fmt(lineTotal(l))} ج`; }).join('\n'); }
function cartText() { return `السلام عليكم، ده طلبي:\n${cartLines()}\nالإجمالي: ${fmt(cartTotal())} ج`; }

function drawCheckout(errs = {}) {
  const dr = $('#drawer'), pd = preorderDates();
  const br = S.branches.find(b => b.k === ful.branch) || S.branches[0];
  dr.innerHTML = `<div class="dh"><button class="ic" data-back aria-label="رجوع">→</button><b>كمّل الطلب</b></div><div class="db"><form class="form" id="cof" novalidate>
    <h4>بياناتك</h4>
    <label class="fld"><span>الاسم</span><input name="name" value="${esc(form.name)}" autocomplete="name">${errs.name ? `<div class="err">${errs.name}</div>` : ''}</label>
    <label class="fld"><span>رقم الموبايل</span><input name="phone" value="${esc(form.phone)}" inputmode="tel" autocomplete="tel" placeholder="01xxxxxxxxx" dir="ltr" style="text-align:right">${errs.phone ? `<div class="err">${errs.phone}</div>` : ''}</label>
    <h4>توصيل ولا استلام</h4>
    <div class="radios"><label><input type="radio" name="mode" value="delivery" ${ful.mode === 'delivery' ? 'checked' : ''}><span><b>توصيل</b><small>من فرع فريال، والمصاريف بتتحدد حسب المنطقة</small></span></label>
    <label><input type="radio" name="mode" value="pickup" ${ful.mode === 'pickup' ? 'checked' : ''}><span><b>استلام من الفرع</b><small>مجاني</small></span></label></div>
    ${ful.mode === 'delivery' ? `
      <label class="fld"><span>المنطقة</span><input name="area" value="${esc(form.area)}" placeholder="مثلًا: فريال، الحمراء، أسيوط الجديدة">${errs.area ? `<div class="err">${errs.area}</div>` : ''}</label>
      <label class="fld"><span>العنوان بالتفصيل</span><input name="addr" value="${esc(form.addr)}" placeholder="الشارع والعمارة والدور">${errs.addr ? `<div class="err">${errs.addr}</div>` : ''}</label>
      <label class="fld"><span>علامة مميزة (اختياري)</span><input name="mark" value="${esc(form.mark)}"></label>` : `
      <div class="radios">${S.branches.map(b => `<label><input type="radio" name="branch" value="${b.k}" ${br.k === b.k ? 'checked' : ''}><span><b>${esc(b.ar)}</b><small>${esc(b.addr)}</small></span></label>`).join('')}</div>`}
    ${pd ? `<h4>ميعاد أصناف الحجز</h4><label class="fld"><span>${pd.pig ? 'الحمام بيتسلم الاتنين أو الخميس بس' : 'أقرب ميعاد من بكرة'}</span><select name="date">${pd.out.map(o => `<option value="${o.v}" ${form.date === o.v ? 'selected' : ''}>${o.t}</option>`).join('')}</select></label>` : ''}
    <h4>الدفع</h4>
    <div class="radios">${[['cod', 'الدفع عند الاستلام', 'كاش للمندوب أو في الفرع'], ['instapay', 'إنستاباي', 'هنبعتلك البيانات على واتساب'], ['vf', 'فودافون كاش', 'هنبعتلك الرقم على واتساب']].map(p => `<label><input type="radio" name="pay" value="${p[0]}" ${form.pay === p[0] ? 'checked' : ''}><span><b>${p[1]}</b><small>${p[2]}</small></span></label>`).join('')}</div>
    <label class="fld"><span>ملاحظة (اختياري)</span><textarea name="note">${esc(form.note)}</textarea></label>
    </form></div><div class="df"><button class="cta" data-send>ابعت الطلب على واتساب • ${fmt(cartTotal())} ج</button></div>`;
  const f = $('#cof');
  f.addEventListener('input', () => { const fd = new FormData(f); for (const [k, v] of fd) if (k in form) form[k] = v; save('mform', form); });
  f.addEventListener('change', e => { if (e.target.name === 'mode') { ful.mode = e.target.value; renderFul(); drawCheckout(); } if (e.target.name === 'branch') { ful.branch = e.target.value; renderFul(); } });
  dr.onclick = e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.back != null) return drawCart();
    if (t.dataset.send != null) send();
  };
}
function send() {
  const f = $('#cof'), fd = new FormData(f);
  for (const [k, v] of fd) if (k in form) form[k] = v;
  const errs = {};
  if (!form.name.trim()) errs.name = 'اكتب الاسم';
  if (!/^01[0125]\d{8}$/.test(form.phone.replace(/\s/g, ''))) errs.phone = 'اكتب رقم موبايل من 11 رقم يبدأ بـ 01';
  if (ful.mode === 'delivery') { if (!form.area.trim()) errs.area = 'اكتب المنطقة'; if (!form.addr.trim()) errs.addr = 'اكتب العنوان'; }
  if (Object.keys(errs).length) { save('mform', form); return drawCheckout(errs); }
  const pd = preorderDates();
  if (pd && !pd.out.some(o => o.v === form.date)) form.date = pd.out[0].v;
  save('mform', form);
  // Same unchanged cart keeps its order number; a changed cart gets a new one.
  const sig = JSON.stringify(cart.map(l => [l.key, l.qty]));
  const prev = load('morder', null);
  const no = prev && prev.sig === sig ? prev.no : 'M-' + String(Date.now()).slice(-5);
  save('morder', {sig, no});
  const br = S.branches.find(b => b.k === ful.branch) || S.branches[0];
  const pay = {cod: 'الدفع عند الاستلام', instapay: 'إنستاباي', vf: 'فودافون كاش'}[form.pay];
  const dateTxt = pd ? (pd.out.find(o => o.v === form.date) || pd.out[0]).t : '';
  const msg = [
    'السلام عليكم، طلب جديد من الموقع',
    `رقم الطلب: ${no}`,
    `الاسم: ${form.name.trim()} - ${form.phone.trim()}`,
    ful.mode === 'delivery' ? `توصيل: ${form.area.trim()} - ${form.addr.trim()}${form.mark.trim() ? ' (' + form.mark.trim() + ')' : ''}` : `استلام من: ${br.ar}`,
    pd ? `ميعاد أصناف الحجز: ${dateTxt}` : null,
    'الطلب:', cartLines(),
    `الإجمالي: ${fmt(cartTotal())} ج${ful.mode === 'delivery' ? ' + التوصيل' : ''}`,
    `الدفع: ${pay}`,
    form.note.trim() ? `ملاحظة: ${form.note.trim()}` : null
  ].filter(Boolean).join('\n');
  const link = WA + '?text=' + encodeURIComponent(msg);
  window.open(link, '_blank', 'noopener');
  // Keep the cart until the customer confirms the order was sent in WhatsApp.
  drawDone(no, msg, link);
}
function drawDone(no, msg, link) {
  const dr = $('#drawer');
  dr.innerHTML = `<div class="dh"><button class="ic" data-close aria-label="قفل">✕</button><b>تم</b></div><div class="db"><div class="done">
    <img src="${LOGO}" alt=""><h3>طلبك جاهز يا ${esc(form.name.split(' ')[0])}!</h3><div class="no">${no}</div>
    <p>فتحنالك واتساب بالطلب، دوس إرسال هناك عشان يوصلنا.</p>
    <div class="acts"><a class="b-wa" href="${link}" target="_blank" rel="noopener">${IC.wa} اطلب على واتساب</a><a class="b-call" href="tel:${S.call}">${IC.phone} اتصل الآن</a><button class="b-call" data-copy>انسخ الطلب</button></div>
    <div class="acts"><button class="cta" data-sent>الطلب اتبعت</button><button class="b-call" data-back>ارجع للسلة</button></div>
    <p style="color:var(--mute);font-size:13px;margin-top:10px">السلة محفوظة لحد ما تدوس «الطلب اتبعت».</p>
    <p style="color:var(--mute);font-size:13px;margin-top:14px">لو الواتساب مافتحش، دوس على الزرار تاني أو اتصل بينا.</p>
    <pre>${esc(msg)}</pre></div></div>`;
  dr.onclick = e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.close != null) return closeAll();
    if (t.dataset.back != null) return drawCart();
    if (t.dataset.sent != null) { cart = []; saveCart(); save('morder', null); D.items.forEach(i => refreshCards(i.id)); closeAll(); return; }
    if (t.dataset.copy != null) { (navigator.clipboard ? navigator.clipboard.writeText(msg) : Promise.reject()).then(() => toast('اتنسخ'), () => toast('انسخه من تحت')); }
  };
}

// ---------- boot ----------
renderFul(); renderMenu(); updateCartUI();
})();
