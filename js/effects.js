/* EduNex — visual effects: particles, spotlight, tilt, reveal, counters, marquee */
(function () {
  'use strict';

  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- Scroll reveal (IntersectionObserver) ---------- */
  function initReveal() {
    const items = $$('.reveal');
    if (!('IntersectionObserver' in window)) return items.forEach(el => el.classList.add('in'));
    const io = new IntersectionObserver(entries => {
      entries.filter(e => e.isIntersecting).forEach((entry, i) => {
        const el = entry.target;
        el.style.setProperty('--delay', `${i * 0.09}s`);
        el.classList.add('in');
        io.unobserve(el);
        // drop the class afterwards so hover transforms are never blocked
        el.addEventListener('animationend', function done(ev) {
          if (ev.target !== el || ev.animationName !== 'blur-fade') return;
          el.classList.remove('reveal', 'in');
          el.removeEventListener('animationend', done);
        });
      });
    }, { threshold: 0.12 });
    items.forEach(el => io.observe(el));
  }

  /* ---------- Number ticker ---------- */
  function initCounters() {
    if (calm || !('IntersectionObserver' in window)) return;
    const nums = $$('[data-count]');
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        const el = entry.target;
        const target = Number(el.dataset.count);
        const start = performance.now();
        const tick = now => {
          const p = Math.min((now - start) / 1800, 1);
          el.textContent = Math.round(target * (1 - Math.pow(1 - p, 4))).toLocaleString('en-US');
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.6 });
    nums.forEach(el => { el.textContent = '0'; io.observe(el); });
  }

  /* ---------- Quiet particles that drift and move away from the cursor ---------- */
  function initParticles() {
    const canvas = document.querySelector('.particles');
    if (!canvas || calm) return;
    const ctx = canvas.getContext('2d');
    const mouse = { x: -999, y: -999 };
    let w = 0, h = 0, bits = [], frame = null, visible = true;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bits = Array.from({ length: Math.min(36, Math.floor(w * h / 34000)) }, () => ({
        x: Math.random() * w, y: Math.random() * h, size: 2 + Math.random() * 3,
        speed: .08 + Math.random() * .18
      }));
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      const color = getComputedStyle(document.documentElement).getPropertyValue('--purple').trim();
      bits.forEach(b => {
        b.y -= b.speed;
        if (b.y < -12) { b.y = h + 12; b.x = Math.random() * w; }
        const d = Math.hypot(b.x - mouse.x, b.y - mouse.y);
        if (d > 1 && d < 110) { b.x += (b.x - mouse.x) / d * 2; b.y += (b.y - mouse.y) / d * 2; }
        ctx.globalAlpha = .28; ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.size / 2, 0, Math.PI * 2); ctx.fill();
      });
      frame = requestAnimationFrame(draw);
    }

    const toggle = () => {
      const run = visible && !document.hidden;
      if (run && !frame) draw();
      if (!run && frame) { cancelAnimationFrame(frame); frame = null; }
    };
    resize();
    window.addEventListener('resize', resize);
    document.querySelector('.hero').addEventListener('pointermove', e => {
      const box = canvas.getBoundingClientRect();
      mouse.x = e.clientX - box.left; mouse.y = e.clientY - box.top;
    });
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; toggle(); }).observe(canvas);
    document.addEventListener('visibilitychange', toggle);
    toggle();
  }

  /* ---------- Text generate effect ---------- */
  function initTextGenerate() {
    const el = document.querySelector('[data-generate]');
    if (!el || calm) return;
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    words.forEach((word, i) => {
      const span = document.createElement('span');
      span.textContent = word;
      span.className = 'pending';
      el.append(span, ' ');
      setTimeout(() => span.classList.remove('pending'), 600 + i * 55);
    });
  }

  /* ---------- Spotlight, 3D tilt, magnetic buttons, parallax ---------- */
  function initPointerEffects() {
    $$('.beam').forEach(el => {
      const ring = document.createElement('span');
      ring.className = 'beam-ring';
      ring.setAttribute('aria-hidden', 'true');
      el.appendChild(ring);
    });

    // the pointer position drives the glowing card border
    $$('.spot').forEach(el => el.addEventListener('pointermove', e => {
      const box = el.getBoundingClientRect();
      el.style.setProperty('--x', `${e.clientX - box.left}px`);
      el.style.setProperty('--y', `${e.clientY - box.top}px`);
    }));

    if (calm || !finePointer) return;

    $$('.tilt').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5;
        const y = (e.clientY - r.top) / r.height - .5;
        el.style.setProperty('--rx', `${(-y * 8).toFixed(2)}deg`);
        el.style.setProperty('--ry', `${(x * 8).toFixed(2)}deg`);
      });
      el.addEventListener('pointerleave', () => {
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      });
    });

    $$('.magnetic').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${(e.clientX - r.left - r.width / 2) * .12}px`);
        el.style.setProperty('--my', `${(e.clientY - r.top - r.height / 2) * .2}px`);
      });
      el.addEventListener('pointerleave', () => { el.style.removeProperty('--mx'); el.style.removeProperty('--my'); });
    });

    const hero = document.querySelector('.hero');
    const layers = $$('[data-depth]');
    hero.addEventListener('pointermove', e => {
      const x = e.clientX / window.innerWidth - .5;
      const y = e.clientY / window.innerHeight - .5;
      layers.forEach(l => {
        const depth = Number(l.dataset.depth);
        l.style.setProperty('--px', `${(x * depth).toFixed(1)}px`);
        l.style.setProperty('--py', `${(y * depth).toFixed(1)}px`);
      });
    });

  }

  /* ---------- Seamless marquee: repeat content, then mirror it ---------- */
  function initMarquees() {
    $$('.marquee-track').forEach(track => {
      const originals = Array.from(track.children);
      const addCopies = list => list.forEach(node => {
        const copy = node.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        track.appendChild(copy);
      });
      // make one half wider than any screen
      let guard = 0;
      while (track.scrollWidth < 2200 && guard++ < 4) addCopies(originals);
      addCopies(Array.from(track.children));
    });
  }

  initMarquees();
  initReveal();
  initCounters();
  initTextGenerate();
  initParticles();
  initPointerEffects();
})();
