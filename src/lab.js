import { createScene } from './scene.js';
window.lab = (o) => { const c = document.createElement('canvas'); document.body.replaceChildren(c); c.style.cssText = `width:${o.w}px;height:${o.h}px;display:block`; const s = createScene(c, { still: true }); s.size(o.w, o.h, o.dpr || 1); s.setTime(o.t); s.setView(o.v || {}); s.setPush(o.push || 0); s.render(o.s || 12); s.render(o.s || 12); };
