/* VEXORA FX — hero background, 3D tilt, scroll reveal */
(function(){
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hero = document.querySelector('.hero');
  const stage = document.getElementById('shoeStage');
  const bg = document.getElementById('heroBg');
  const copy = document.querySelector('.hero-copy');
  const cv = document.getElementById('heroFx');
  if (!hero || !cv) return;
  const ctx = cv.getContext('2d');

  /* ---- pointer over hero (normalised -1..1) ---- */
  let mx = 0, my = 0, lastMove = -1e9, tx = 0, ty = 0;
  hero.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = hero.getBoundingClientRect();
    mx = ((e.clientX - r.left) / r.width - .5) * 2;
    my = ((e.clientY - r.top) / r.height - .5) * 2;
    lastMove = performance.now();
  });
  hero.addEventListener('pointerleave', () => { lastMove = -1e9; });

  /* ---- particles: dust, embers and bokeh ---- */
  let W = 0, H = 0, DPR = 1, parts = [];
  const COLORS = ['198,243,106','198,243,106','198,243,106','255,255,235','255,120,90'];
  function build() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * DPR; cv.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const n = Math.round(Math.min(95, (W * H) / 14000) * (innerWidth < 700 ? .6 : 1));
    parts = Array.from({ length: n }, () => {
      const z = Math.random();
      const bokeh = z > .86;
      return {
        x: Math.random() * W, y: Math.random() * H, z,
        r: bokeh ? 6 + Math.random() * 9 : .6 + z * 2.2,
        a: bokeh ? .12 : .25 + z * .5,
        vx: (Math.random() - .5) * .12,
        vy: -(.05 + z * .28),
        tw: Math.random() * 6,
        c: COLORS[(Math.random() * COLORS.length) | 0]
      };
    });
  }
  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy;
      if (p.y < -20) { p.y = H + 20; p.x = Math.random() * W; }
      if (p.x < -20) p.x = W + 20; else if (p.x > W + 20) p.x = -20;
      const px = p.x + tx * p.z * 34, py = p.y + ty * p.z * 22;
      const a = p.a * (.6 + .4 * Math.sin(t * .002 + p.tw));
      const rad = p.r * 3;
      const g = ctx.createRadialGradient(px, py, 0, px, py, rad);
      g.addColorStop(0, 'rgba(' + p.c + ',' + a + ')');
      g.addColorStop(1, 'rgba(' + p.c + ',0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(px, py, rad, 0, 6.2832); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  /* ---- main loop: 3D tilt + parallax + particles ---- */
  let running = false, heroVisible = true, raf = 0;
  function frame(t) {
    if (!running) return;
    const active = fine && t - lastMove < 2200;
    const targetX = active ? mx : Math.sin(t / 2600) * .55;
    const targetY = active ? my : Math.cos(t / 3400) * .35;
    tx += (targetX - tx) * .07;
    ty += (targetY - ty) * .07;
    if (stage) stage.style.transform = 'rotateX(' + (-ty * 8).toFixed(2) + 'deg) rotateY(' + (tx * 13).toFixed(2) + 'deg)';
    if (copy) copy.style.transform = 'translate3d(' + (-tx * 6).toFixed(1) + 'px,' + (-ty * 4).toFixed(1) + 'px,0)';
    const sy = Math.min(window.scrollY, hero.offsetHeight) * .2;
    if (bg) bg.style.transform = 'translate3d(' + (-tx * 14).toFixed(1) + 'px,' + (-ty * 10 + sy).toFixed(1) + 'px,0)';
    draw(t);
    raf = requestAnimationFrame(frame);
  }
  function start() { if (reduce || running || !heroVisible || document.hidden) return; running = true; raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  build();
  if (reduce) { draw(0); }
  new ResizeObserver(() => { build(); if (reduce) draw(0); }).observe(hero);
  new IntersectionObserver(es => { heroVisible = es[0].isIntersecting; heroVisible ? start() : stop(); }).observe(hero);
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
  start();

  /* ---- hero price card opens the product ---- */
  const hp = document.getElementById('heroPrice');
  if (hp) hp.addEventListener('click', () => { if (typeof openProduct === 'function') openProduct(1); });

  /* ---- 3D tilt for product cards and the modal image ---- */
  function tilt(root, sel, max) {
    if (!root || !fine || reduce) return;
    root.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const el = e.target.closest(sel); if (!el) return;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      el.classList.add('tilting');
      el.style.setProperty('--ry', ((px - .5) * 2 * max).toFixed(2) + 'deg');
      el.style.setProperty('--rx', ((.5 - py) * 2 * max).toFixed(2) + 'deg');
      el.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
      el.style.setProperty('--my', (py * 100).toFixed(1) + '%');
    });
    root.addEventListener('pointerout', e => {
      const el = e.target.closest(sel);
      if (!el || el.contains(e.relatedTarget)) return;
      el.classList.remove('tilting');
      el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg');
    });
  }
  tilt(document.getElementById('productGrid'), '.product-card', 9);
  tilt(document.getElementById('modalContent'), '.modal-product img', 8);

  /* ---- scroll reveal ---- */
  if (!reduce && 'IntersectionObserver' in window) {
    const targets = document.querySelectorAll('.section-head, .value-grid article, .feature-copy, .newsletter > *');
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: .12 });
    targets.forEach((el, i) => { el.classList.add('reveal'); el.style.transitionDelay = (i % 3) * 90 + 'ms'; io.observe(el); });
  }
})();
