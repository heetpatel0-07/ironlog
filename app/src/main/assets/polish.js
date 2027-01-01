/* IronLog redesign and motion. Loaded last. */
(() => {
  const css = document.createElement('style');
  css.textContent = `
  :root{--bg:#eef2ef;--s:#e3e9e5;--l:#dfe5e1;--card:#fff;--g:#128a47}
  body.dark{--bg:#0b0f0d;--s:#1e2521;--l:#26302a;--card:#151b18;--g:#1fa65a}
  body,body.dark{font-variant-numeric:tabular-nums;-webkit-tap-highlight-color:transparent}
  h2{font-size:28px;font-weight:800}
  h3,.dark h3{font-size:18px;font-weight:700;letter-spacing:0;text-transform:none;color:var(--t);margin:24px 0 10px}
  .c,.dark .c{background:var(--card);border:0;border-radius:22px;padding:18px;margin:12px 0;box-shadow:0 6px 18px #0b3a1f14}
  .c>.line:last-child{border:0;padding-bottom:0}
  button,.dark button{border-radius:14px;font-weight:600}
  .p,.dark .p{background:linear-gradient(135deg,#17a957,#0b6b38);color:#fff;box-shadow:0 6px 14px #128a4755}
  .row,.dark .row{background:var(--card)!important;border:0;border-radius:18px!important;padding:18px 16px;margin:8px 0;box-shadow:0 4px 12px #0b3a1f12}
  .r>button.n{width:44px;height:44px;min-width:44px;padding:0;align-self:center;border-radius:50%;background:var(--card);font-size:20px}
  .c:has(.kcal){background:linear-gradient(140deg,#17a957,#064a27);color:#fff}
  .c:has(.kcal) small{color:#d5f5e2}
  .kcal{font-size:46px;font-weight:800;margin:8px 0}
  .stats>*,.wk div{background:var(--card);border-radius:16px;padding:12px 4px}
  .stats{gap:8px}
  .wk .on{background:var(--g)}
  nav,.dark nav{background:var(--card);border:0;border-radius:24px 24px 0 0;box-shadow:0 -6px 22px #0b3a1f1f}
  nav button,.dark nav button,nav button.p,.dark nav button.p{box-shadow:none;background:none;border-radius:16px}
  nav button.p,.dark nav button.p{background:#128a4722;color:var(--g)}
  button{transition:transform .2s cubic-bezier(.2,1.6,.4,1)}
  button:active{transform:scale(.93)}
  button:focus-visible{outline:2px solid var(--g);outline-offset:2px}
  nav button.p svg{animation:hop .45s cubic-bezier(.2,1.6,.4,1)}
  @keyframes hop{40%{transform:translateY(-6px) scale(1.2)}}
  .goal{transform-origin:left;animation:grow .8s cubic-bezier(.2,0,0,1)}
  @keyframes grow{from{transform:scaleX(0)}}
  .wk .now{animation:ring 1.8s ease-out 3}
  @keyframes ring{from{box-shadow:0 0 0 0 #17a95799}to{box-shadow:0 0 0 10px #17a95700}}
  @media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
  `;
  // in <body>, so it comes after the app's own styles and wins
  document.body.append(css);

  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  let last = '';
  const base = draw;
  draw = function () {
    base();
    const view = S.at(-1)[0], changed = view !== last;
    last = view;
    if (!changed || calm.matches) return;

    // cards and rows rise in one after another
    [...document.getElementById('v').children].slice(0, 12).forEach((el, i) =>
      el.animate(
        [{ opacity: 0, transform: 'translateY(28px) scale(.97)' }, { opacity: 1, transform: 'none' }],
        { duration: 420, delay: i * 60, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));

    const el = document.querySelector('.kcal[data-n]');
    if (!el) return;
    const end = +el.dataset.n, t0 = performance.now();
    const step = t => {
      const p = Math.max(0, Math.min(1, (t - t0) / 1100));
      el.textContent = Math.round(end * (1 - (1 - p) ** 3)).toLocaleString() + ' kcal';
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  draw();
})();
