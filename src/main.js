const root = document.documentElement, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const calm = root.classList.contains('calm'), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };

// opening
const opened = new Promise((done) => {
  if (!root.classList.contains('intro')) return done();
  const evs = ['keydown', 'wheel', 'touchmove', 'pointerdown']; let over = false;
  const end = () => { if (over) return; over = true; root.classList.remove('intro', 'op-skip'); evs.forEach((n) => removeEventListener(n, skip)); done(); };
  const skip = () => { root.classList.add('op-skip'); setTimeout(end, 250); };
  evs.forEach((n) => addEventListener(n, skip, { passive: true })); $('.op-x').addEventListener('click', skip); setTimeout(end, 3560);
});

// menu
const mb = $('.mbtn'), menu = (o) => { root.classList.toggle('menu', o); mb.setAttribute('aria-expanded', o); $('span', mb).textContent = o ? 'Close' : 'Menu'; };
mb.addEventListener('click', () => menu(!root.classList.contains('menu'))); $$('.top nav a').forEach((a) => a.addEventListener('click', () => menu(false)));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('menu')) { menu(false); mb.focus(); } });

// photos wipe down as they arrive
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px 4% 0px', threshold: 0 });
$$('.rv').forEach((e) => io.observe(e));

// real sun and real hours for each store
const STORES = { mlb: [28.1181, -80.628], jax: [30.2461, -81.7426] };
function sun([la, lo], day = new Date()) {
  const R = Math.PI / 180, n = Math.round(day / 864e5 + 2440587.5 - 2451545) - lo / 360, M = (357.5291 + .98560028 * n) % 360, C = 1.9148 * Math.sin(M * R) + .02 * Math.sin(2 * M * R), L = (M + C + 282.9372) % 360, tr = 2451545 + n + .0053 * Math.sin(M * R) - .0069 * Math.sin(2 * L * R), dec = Math.asin(Math.sin(L * R) * Math.sin(23.44 * R)), w = Math.acos((Math.sin(-.833 * R) - Math.sin(la * R) * Math.sin(dec)) / (Math.cos(la * R) * Math.cos(dec))) / R;
  const d = (j) => new Date((j - 2440587.5) * 864e5); return { rise: d(tr - w / 360), set: d(tr + w / 360) };
}
const tz = 'America/New_York', hm = (d) => d.toLocaleTimeString('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' });
const noonET = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date()).map((x) => [x.type, +x.value])); return new Date(Date.UTC(p.year, p.month - 1, p.day, 17)); };
$$('[data-sun]').forEach((e) => { const s = sun(STORES[e.dataset.sun], noonET()); e.textContent = `Up at ${hm(s.rise)}, down at ${hm(s.set)} today`; });
function hours() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value])), m = +p.hour * 60 + +p.minute, su = p.weekday === 'Sun', o = su ? 540 : 510, c = su ? 1020 : 1050;
  const txt = m >= o && m < c ? `Open now until ${su ? '5' : '5:30'}` : m < o ? `Closed, opens at ${su ? '9' : '8:30'} this morning` : `Closed, opens at ${p.weekday === 'Sat' ? '9' : '8:30'} tomorrow`;
  $$('.state').forEach((e) => { e.textContent = txt; e.classList.toggle('is', m >= o && m < c); e.classList.toggle('no', !(m >= o && m < c)); });
}
hours(); setInterval(hours, 60000);

// scroll: header, day line, hero push, aisles
const top = $('.top'), hero = $('.hero'), aisles = $('.aisles'), track = $('.track'), bar = $('.callbar'), wide = matchMedia('(min-width:900px)');
let world = null, push = 0, userT = null, vh = innerHeight, tick = false;
function layout() { vh = innerHeight; if (aisles && !calm) { if (wide.matches) { aisles.style.height = track.scrollWidth - innerWidth + vh + 'px'; } else { aisles.style.height = ''; track.style.transform = ''; } } scroll(); }
function scroll() {
  tick = false; const y = scrollY, max = root.scrollHeight - vh; top.classList.toggle('on', hero && !calm ? y > vh * 1.02 : y > 40);
  root.style.setProperty('--p', clamp(y / max).toFixed(4)); bar.classList.toggle('on', y > vh * .8 && y < max - vh * .4);
  if (hero && !calm) {
    push = clamp(y / (vh * 1.4)); const a = $('.hero-a'), g = 1 - ease(.04, .24, push); a.style.opacity = g; a.style.transform = `translateY(${-push * 220}px)`; a.style.visibility = g < .02 ? 'hidden' : '';
    const d = $('.doors'); d.style.opacity = ease(.2, .32, push) * (1 - ease(.5, .62, push)); d.style.transform = `translateY(${(1 - ease(.2, .5, push)) * 50}px)`;
    $('.flood').style.opacity = ease(.66, .88, push);
  }
  if (aisles && !calm && wide.matches) { const r = aisles.getBoundingClientRect(), k = clamp(-r.top / (r.height - vh)); track.style.transform = `translate3d(${-k * (track.scrollWidth - innerWidth)}px,0,0)`; aisles.style.backgroundColor = `color-mix(in srgb,var(--fog) ${Math.round(ease(0, .3, k) * 100)}%,var(--lamp))`; }
  pick();
}
addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(scroll); } }, { passive: true });
addEventListener('resize', layout); addEventListener('load', layout); document.fonts?.ready.then(layout);

// which open section is on screen decides the hour and the camera
const opens = $$('.open'), portrait = () => innerWidth <= 760 || innerWidth / innerHeight <= 1; let cur = null, seen = false, snap = true, want = null; const now = {};
const VIEWS = JSON.parse($('#views').textContent), poster = $('.stage img');
function pick() {
  let best = null, area = 0; for (const s of opens) { const r = s.getBoundingClientRect(), h = Math.min(r.bottom, vh) - Math.max(r.top, 0); if (h > area) { area = h; best = s; } }
  if (!best) snap = true; seen = !!best; if (best && best !== cur) { cur = best; apply(); }
}
function apply() {
  const v = VIEWS[cur.dataset.view], m = portrait();
  want = { yaw: 0, h: 7, ...v, ...(m ? v.m : {}) }; delete want.m; if (cur === hero && userT !== null) want.t = userT;
  if (world) { if (calm) { world.setView(want); world.setTime(want.t); } }
  else { const s = $('.stage source'); const n = `img/scene-${cur.dataset.view}`; if (s) s.srcset = `${n}-m.webp`; if (!poster.src.endsWith(`${n}.webp`)) poster.src = `${n}.webp`; }
}
// Later scenes open on sky, then the camera tips down to the water as the section ends. Neighbouring scenes blend hour into hour.
function aim(w) {
  const to = { ...want }; if (cur.classList.contains('rise')) { const q = clamp(1 - (cur.getBoundingClientRect().bottom - vh) / (vh * .95)); to.y = want.y + .85 * (1 - ease(0, 1, q)); }
  for (const k in to) now[k] = snap || !(k in now) ? to[k] : now[k] + (to[k] - now[k]) * (k === 't' ? .035 : .09); snap = false; w.setView(now); w.setTime(now.t);
}
layout();

// ten departments: a look at the shelf under the pointer
const peek = $('.peek'); if (peek && matchMedia('(hover:hover) and (min-width:900px)').matches) {
  let px = 0, py = 0, x = 0, y = 0, on = false; const go = () => { x += (px - x) * .16; y += (py - y) * .16; peek.style.transform = `translate3d(${x}px,${y}px,0)`; if (on) requestAnimationFrame(go); };
  $$('.dl a').forEach((a) => { a.addEventListener('pointerenter', () => { const im = $(`i[data-k="${a.dataset.k}"]`, peek); $$('i', peek).forEach((i) => i.classList.toggle('on', i === im)); if (im && !im.style.backgroundImage) im.style.backgroundImage = `url(${im.dataset.src})`; peek.classList.toggle('on', !!im); }); });
  const dl = $('.dl'); dl.addEventListener('pointermove', (e) => { px = Math.min(e.clientX + 30, innerWidth - 390); py = clamp(e.clientY - 135, 90, innerHeight - 290); if (!on) { on = true; x = px; y = py; go(); } }); dl.addEventListener('pointerleave', () => { on = false; peek.classList.remove('on'); });
}

// ask form: opens the visitor's own text or email app
const form = $('form'); if (form) {
  const FIELDS = [['name', 'Add your name so the counter knows who to ask for.'], ['phone', 'Add a phone number with area code.'], ['need', 'Tell us what you need.']];
  const bad = (n) => { const v = form[n].value.trim(); return n === 'phone' ? v.replace(/\D/g, '').length < 10 : !v; };
  const mark = (n, msg) => { const b = bad(n); form[n].setAttribute('aria-invalid', b); $(`#e-${n}`).textContent = b ? msg : ''; return b; };
  FIELDS.forEach(([n, m]) => form[n].addEventListener('input', () => { if (form[n].getAttribute('aria-invalid') === 'true') mark(n, m); }));
  form.addEventListener('submit', (e) => {
    e.preventDefault(); const errs = FIELDS.filter(([n, m]) => mark(n, m)); if (errs.length) return form[errs[0][0]].focus();
    const by = e.submitter?.value || 'text', body = `${form.store.value} store\nName: ${form.name.value.trim()}\nPhone: ${form.phone.value.trim()}\nNeed: ${form.need.value.trim()}${form.engine.value.trim() ? `\nEngine or boat: ${form.engine.value.trim()}` : ''}`;
    location.href = by === 'email' ? `mailto:Summer@BoathouseDiscountMarine.com?subject=${encodeURIComponent('Request for the ' + form.store.value + ' store')}&body=${encodeURIComponent(body)}` : `sms:+13213021114?&body=${encodeURIComponent(body)}`;
    $('.done').textContent = `Your ${by} app should be open with the message filled in. Press send there to finish. If nothing opened, call the store.`;
  });
}

// the living scene, after the page has painted
async function start() {
  if (navigator.connection?.saveData) return;
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
  const probe = document.createElement('canvas').getContext('webgl2'); if (!probe) return; const info = probe.getExtension('WEBGL_debug_renderer_info'), name = info ? probe.getParameter(info.UNMASKED_RENDERER_WEBGL) : ''; probe.getExtension('WEBGL_lose_context')?.loseContext();
  if (/swiftshader|llvmpipe|software|basic render/i.test(name)) return; // no graphics chip: keep the still picture
  const { createScene } = await import('./scene.js'); const small = innerWidth < 800, stage = $('.stage'); stage.append(cv);
  const w = createScene(cv, { small }); let q = Math.min(devicePixelRatio, small ? 2 : 1.75), lw = 0, lh = 0;
  const fit = (f) => { const W = stage.clientWidth, H = stage.clientHeight; if (!f && W === lw && Math.abs(H - lh) < 130) return; lw = W; lh = H; w.size(W, H, q); if (cur) apply(); };
  world = w; fit(true); snap = true; addEventListener('resize', () => { fit(); if (calm) w.render(12); });
  const range = $('.sunset input'), lab = $('.sunset output'), word = (v) => (v < .06 ? 'Sunrise' : v < .2 ? 'Morning' : v < .45 ? 'Midday' : v < .62 ? 'Afternoon' : v < .82 ? 'Sunset' : 'Night');
  if (range) {
    const set = (v) => { userT = v; want.t = v; now.t = v; range.value = v; lab.textContent = word(v); range.setAttribute('aria-valuetext', word(v)); w.setTime(v); if (calm) w.render(12); };
    range.addEventListener('input', () => set(+range.value));
    $('.sunset button').addEventListener('click', () => { const s = sun(STORES.mlb, noonET()), k = (Date.now() - s.rise) / (s.set - s.rise), to = k < -.04 || k > 1.05 ? 1 : k < .5 ? clamp(k, 0) * .66 : .33 + (clamp(k) - .5) * .74, from = +range.value, t0 = performance.now(); const go = (n) => { const e = ease(0, 1, (n - t0) / 1400); set(from + (to - from) * e); if (e < 1) requestAnimationFrame(go); }; calm ? set(to) : requestAnimationFrame(go); });
  }
  if (calm) { w.render(12); root.classList.add('gl'); const again = () => w.render(12); addEventListener('scroll', () => requestAnimationFrame(again), { passive: true }); return; }
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') w.pointer(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); }, { passive: true });
  let last = 0, slow = 0, n = 0, shown = false;
  const loop = (ms) => {
    requestAnimationFrame(loop); if (!seen || document.hidden) { last = 0; return; }
    if (last && shown) { const dt = ms - last; if (dt < 200) { slow += dt; if (++n === 45) { if (slow / n > 24 && q > .8) { q = Math.max(.75, q * .8); fit(true); } slow = n = 0; } } } last = ms;
    aim(w); if (cur === hero) { if (push > .985) return; w.setPush(clamp(push / .96)); } else w.setPush(0);
    w.render(ms / 1000 + 12); if (!shown) { shown = true; root.classList.add('gl'); }
  };
  requestAnimationFrame(loop);
}
const idle = () => start().catch((e) => console.warn('Scene not started:', e.message));
document.readyState === 'complete' ? idle() : addEventListener('load', idle);
