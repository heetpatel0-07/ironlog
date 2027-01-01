/* UI polish and motion. Loaded last. */
(() => {
  const css = document.createElement('style');
  css.textContent = `
    body{font-variant-numeric:tabular-nums;-webkit-tap-highlight-color:transparent}
    .r>button.n{width:44px;height:44px;min-width:44px;padding:0;align-self:center;border-radius:12px;font-size:20px}
    .c,.dark .c{border-radius:16px;padding:16px}
    .c>.line:last-child{border-bottom:0;padding-bottom:0}
    .kcal{font-size:32px;font-weight:700;margin:8px 0}
    button{transition:transform .15s cubic-bezier(.2,0,0,1),background-color .2s}
    button:active{transform:scale(.96)}
    button:focus-visible{outline:2px solid var(--g);outline-offset:2px}
    nav button svg{transition:transform .25s cubic-bezier(.2,1.6,.4,1)}
    nav button.p svg{transform:translateY(-2px) scale(1.12)}
    .goal{transform-origin:left;animation:grow .5s cubic-bezier(.2,0,0,1)}
    @keyframes grow{from{transform:scaleX(0)}}
    @media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
  `;
  document.head.append(css);

  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  let last = '';
  const base = draw;
  draw = function () {
    base();
    const view = S.at(-1)[0], changed = view !== last;
    last = view;
    const el = document.querySelector('.kcal[data-n]');
    if (!el || !changed || calm.matches) return;
    const end = +el.dataset.n, t0 = performance.now();
    const step = t => {
      const p = Math.max(0, Math.min(1, (t - t0) / 600));
      el.textContent = Math.round(end * (1 - (1 - p) ** 3)).toLocaleString() + ' kcal';
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  draw();
})();
