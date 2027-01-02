/* IronLog polish: calorie size + Liquid Glass with edge refraction. */
(() => {
  const css = document.createElement('style');
  css.textContent = `
.kcal{font-size:28px;margin:8px 0}
:root{--bg:#f2f3f5;--s:#fff;--l:#11182714;--t:#0f1216;--m:#626a76;--g:#0e7a4b;--glass:#ffffffa8;--rim:#fff}
body.dark{--bg:#101216;--s:#1a1d23;--l:#ffffff12;--t:#f4f5f7;--m:#969daa;--g:#2fbf7a;--glass:#262a32a8;--rim:#ffffff30}
body,body.dark{background:var(--bg);color:var(--t);padding:20px 20px 140px;-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
h2{font-size:30px;font-weight:700;letter-spacing:-.8px;margin:2px 0 20px}
h3,.dark h3{text-transform:none;letter-spacing:-.2px;font-size:17px;font-weight:650;color:var(--t);margin:32px 0 12px}
button,input,select,textarea,.dark button,.dark input,.dark select,.dark textarea{background:var(--s);border-radius:14px;min-height:48px;box-shadow:inset 0 0 0 1px var(--l)}
.p,.dark .p{background:var(--g);color:#fff;box-shadow:none;font-weight:650}
body.dark .p{color:#06210f}
.w{min-height:54px;margin-top:12px}
.c,.dark .c{background:var(--s);border:0;border-radius:20px;padding:16px;box-shadow:inset 0 0 0 1px var(--l)}
.wk{gap:4px;background:var(--s);padding:8px;border-radius:22px;box-shadow:inset 0 0 0 1px var(--l)}
.wk div{background:none;border-radius:14px;color:var(--m);font-size:12px}.wk div b{display:block;font-size:16px;color:var(--t);margin-top:4px}
.wk .on,.wk .on b{color:#fff}.wk .on{background:var(--g)}.wk .now{outline:0;box-shadow:inset 0 0 0 1.5px var(--g)}
.stats{background:var(--s);border-radius:22px;padding:18px 0;margin:12px 0;box-shadow:inset 0 0 0 1px var(--l)}
.stats>*+*{border-left:1px solid var(--l)}.stats b{font-size:28px;letter-spacing:-1px;margin-bottom:2px}
.row{min-height:56px;box-shadow:none!important}
.tabs button,.dark .tabs button{box-shadow:none}
body nav,body.dark nav,body #rest,body.dark #rest{left:16px;right:16px;gap:2px;padding:6px;border:0;border-radius:32px;background:var(--glass);
 -webkit-backdrop-filter:blur(20px) saturate(180%);backdrop-filter:blur(20px) saturate(180%);box-shadow:inset 0 1px 0 var(--rim),inset 0 0 0 1px var(--l),0 12px 32px #0003}
body nav{bottom:calc(12px + env(safe-area-inset-bottom,0px))}
body #rest{bottom:calc(90px + env(safe-area-inset-bottom,0px));z-index:6}
body nav button,body.dark nav button{border-radius:26px;box-shadow:none;background:none;min-height:52px}
body nav button.p,body.dark nav button.p{background:var(--l);color:var(--g)}
body #sheet>div,body.dark #sheet>div{background:var(--glass);border:0;border-radius:32px 32px 0 0;padding:20px;backdrop-filter:blur(30px) saturate(180%);-webkit-backdrop-filter:blur(30px) saturate(180%);box-shadow:inset 0 1px 0 var(--rim)}
@media (prefers-reduced-transparency:reduce){body nav,body.dark nav,body #rest,body.dark #rest,body #sheet>div,body.dark #sheet>div{background:var(--s);backdrop-filter:none;-webkit-backdrop-filter:none}}
`;
  document.body.append(css);

  const NS = 'http://www.w3.org/2000/svg', made = new Map();
  const svg = document.createElementNS(NS, 'svg');
  svg.style.cssText = 'position:absolute;width:0;height:0';
  document.body.append(svg);

  /* A displacement map: flat in the middle, bending hard at the rim. */
  function filter(w, h, r) {
    const key = `lg${w}x${h}x${r}`;
    if (made.has(key)) return key;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'), img = x.createImageData(w, h), bez = Math.min(22, h / 2);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const px = i + .5 - w / 2, py = j + .5 - h / 2;
      const qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r);
      const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
      const depth = r - out - Math.min(Math.max(qx, qy), 0);
      let nx = 0, ny = 0;
      if (out > 0) { nx = Math.max(qx, 0) / out; ny = Math.max(qy, 0) / out; }
      else if (qx > qy) nx = 1; else ny = 1;
      const k = Math.max(0, 1 - depth / bez) ** 2, o = (j * w + i) * 4;
      img.data[o] = 128 - Math.sign(px) * nx * k * 127;
      img.data[o + 1] = 128 - Math.sign(py) * ny * k * 127;
      img.data[o + 2] = 128; img.data[o + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    const f = document.createElementNS(NS, 'filter');
    Object.entries({ id: key, x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' })
      .forEach(([a, v]) => f.setAttribute(a, v));
    f.innerHTML = `<feImage href="${c.toDataURL()}" width="${w}" height="${h}" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="32" xChannelSelector="R" yChannelSelector="G"/>`;
    svg.append(f); made.set(key, f);
    return key;
  }

  const size = new ResizeObserver(list => list.forEach(({ target: el }) => {
    const w = el.offsetWidth, h = el.offsetHeight;
    if (w && h) el.style.backdropFilter = `url(#${filter(w, h, Math.min(32, h / 2))}) blur(8px) saturate(180%)`;
  }));
  if (!matchMedia('(prefers-reduced-transparency: reduce)').matches)
    document.querySelectorAll('#nav,#rest').forEach(el => size.observe(el));
})();

/* Minimal "Fitness" theme: grouped surfaces, lime accent, weekly ring. */
(() => {
  const css = document.createElement('style');
  css.textContent = `
:root{--g:#3f7d00;--s:#fff;--bg:#f2f2f7;--l:#3c3c4314}
body.dark{--g:#a8f531;--s:#1c1c1e;--bg:#000;--l:#ffffff14;--m:#98989f}
h2{font-size:34px;letter-spacing:-1px}h3,.dark h3{font-size:21px;font-weight:700;letter-spacing:-.4px}
button,input,select,textarea,.dark button,.dark input,.dark select,.dark textarea,.c,.dark .c,.wk,.stats{box-shadow:none}
.p,.dark .p{border-radius:28px}body.dark .p{color:#000}body.dark .wk .on,body.dark .wk .on b{color:#000}
.row{background:var(--s)!important;border:0;border-radius:18px!important;padding:16px!important;margin-top:8px}
.line{background:var(--s);border:0;border-radius:16px;padding:10px 12px;margin:8px 0}.line button{background:none}
.ring{display:flex;align-items:center;gap:20px;background:var(--s);border-radius:24px;padding:20px;margin:12px 0}
.ring svg{width:120px;height:120px;flex:none;transform:rotate(-90deg)}
.ring circle{fill:none;stroke-width:12;stroke:var(--g);stroke-linecap:round}.ring circle:first-child{opacity:.18}
.ring b{display:block;font-size:32px;color:var(--g);letter-spacing:-1px;line-height:1.1;margin-bottom:10px}.ring b+small{display:block}
.ring div b:last-of-type{color:var(--t);font-size:24px;margin:10px 0 0}
a[data-n]{font-size:19px;font-weight:700}
.r input{text-align:center;font-size:20px;font-weight:650;background:var(--s)}
.done,.dark .done{background:#a8f5311f;border-radius:16px}
.tiles button{min-height:84px;flex-direction:column;align-items:flex-start;justify-content:center;border-radius:20px;padding:14px}
.tiles .ic{color:var(--g)}`;
  document.body.append(css);

  const ring = () => {
    const stats = document.querySelector('#v .stats');
    if (!stats) return;
    const [streak, week, volume] = [...stats.querySelectorAll('b')].map(b => b.textContent);
    const [done, goal] = week.split('/').map(Number), C = 2 * Math.PI * 50;
    const card = document.createElement('div');
    card.className = 'ring';
    card.innerHTML = `<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="50"/>${done ? `<circle cx="60" cy="60" r="50" stroke-dasharray="${C * Math.min(1, done / goal)} ${C}"/>` : ''}</svg><div><small>Workouts this week</small><b></b><small></small></div>`;
    const a = card.querySelector('b'), z = card.querySelector('small:last-of-type');
    a.textContent = week; z.textContent = `Week streak: ${streak} · Volume: ${volume} ${D.set.unit}`;
    stats.replaceWith(card);
  };
  const prev = draw;
  draw = function () { prev(); ring(); };
  ring();
})();
