(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  /* 1. Interactive dot pattern: dots grow, turn blue and move away from the pointer; clicks send a ripple. */
  const canvas = $('.pattern');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    const GAP = 28, BIG = innerWidth > 1000, REACH = BIG ? 130 : innerWidth < 761 ? 22 : 40;
    const p = { x: -999, y: -999, tx: -999, ty: -999, power: 0, seen: false };
    let w = 0, h = 0, ripples = [], raf = 0;
    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = innerWidth; h = innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      wake();
    };
    const draw = now => {
      raf = 0;
      // Until a mouse is used (and on phones) a soft spot wanders by itself.
      if (!p.seen && !calm) {
        p.tx = w * (.5 + .38 * Math.sin(now * .00031)); p.ty = h * (.5 + .34 * Math.cos(now * .00043));
        if (p.x < -900) { p.x = p.tx; p.y = p.ty; }
      }
      const ease = calm ? 1 : .16;
      p.x += (p.tx - p.x) * ease; p.y += (p.ty - p.y) * ease;
      p.power += ((p.tx < -900 ? 0 : 1) - p.power) * .1;
      ripples = ripples.filter(r => now - r.t < 1100);
      ctx.clearRect(0, 0, w, h);
      const rest = new Path2D(), near = [];
      for (let gy = GAP / 2; gy < h + GAP; gy += GAP) for (let gx = GAP / 2; gx < w + GAP; gx += GAP) {
        const dx = gx - p.x, dy = gy - p.y, d = Math.hypot(dx, dy) || 1;
        let k = d < REACH ? (1 - d / REACH) * p.power : 0;
        let x = gx + dx / d * k * (BIG ? 22 : 13), y = gy + dy / d * k * (BIG ? 22 : 13);
        for (const r of ripples) {
          const rx = gx - r.x, ry = gy - r.y, rd = Math.hypot(rx, ry) || 1, age = (now - r.t) / 1100;
          const hit = Math.max(0, 1 - Math.abs(rd - age * 420) / 46) * (1 - age);
          if (hit) { k = Math.max(k, hit); x += rx / rd * hit * 9; y += ry / rd * hit * 9; }
        }
        if (k > .02) near.push([x, y, k]); else rest.rect(x - 1, y - 1, 2, 2);
      }
      ctx.fillStyle = 'rgba(86,108,136,.4)'; ctx.fill(rest);
      ctx.lineWidth = 1;
      for (const [x, y, k] of near) {
        if (d2(x, y) < (BIG ? 150 : 95)) { ctx.strokeStyle = `rgba(78,120,184,${k * .3})`; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(x, y); ctx.stroke(); }
        ctx.fillStyle = `rgba(62,107,176,${.4 + k * .5})`;
        ctx.beginPath(); ctx.arc(x, y, 1 + k * (BIG ? 3 : 2), 0, 7); ctx.fill();
      }
      const moving = Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) > .3 || (p.tx < -900 ? p.power > .01 : p.power < .99);
      if (ripples.length || moving || (!p.seen && !calm)) wake();
    };
    const d2 = (x, y) => Math.hypot(x - p.x, y - p.y);
    const wake = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(draw); };
    addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      if (!p.seen || p.tx < -900) { p.seen = true; p.x = e.clientX; p.y = e.clientY; }
      p.tx = e.clientX; p.ty = e.clientY; wake();
    }, { passive: true });
    root.addEventListener('mouseleave', () => { p.x = p.tx = p.y = p.ty = -999; p.power = 0; wake(); });
    addEventListener('pointerdown', e => { if (!calm) { ripples.push({ x: e.clientX, y: e.clientY, t: performance.now() }); wake(); } }, { passive: true });
    addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', wake);
    resize();
  }

  /* 2. Typewriter headline. The space is reserved first, so nothing jumps while it types. */
  const head = $('.typewrite');
  if (head) {
    const text = head.textContent.replace(/\s+/g, ' ').trim();
    const visual = document.createElement('span'), letters = [];
    visual.setAttribute('aria-hidden', 'true');
    head.childNodes.forEach(node => {
      const box = document.createElement('span');
      if (node.nodeType === 1) box.className = 'soft';
      node.textContent.trim().split(/\s+/).filter(Boolean).forEach(word => {
        const wEl = document.createElement('span'); wEl.className = 'word';
        for (const c of word) { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; wEl.append(s); letters.push(s); }
        box.append(wEl, ' ');
      });
      if (box.childNodes.length) { visual.append(box); if (node.nodeType === 3) visual.append(document.createElement('br')); }
    });
    const read = document.createElement('span'); read.className = 'sr-only'; read.textContent = text;
    head.replaceChildren(read, visual); head.classList.add('ready');
    if (calm) letters.forEach(l => l.classList.add('on'));
    else {
      let i = 0;
      const type = () => {
        letters[i - 1]?.classList.remove('cur');
        letters[i].classList.add('on', 'cur');
        const pause = letters[i].textContent === '.' ? 480 : letters[i + 1]?.parentNode !== letters[i].parentNode ? 75 : 34;
        if (++i < letters.length) setTimeout(type, pause);
      };
      setTimeout(type, 350);
    }
  }

  /* 3. Content fades in as it is reached. */
  const reveals = $$('.hero-copy,.hero-actions,.section-heading,.product-card,.about-grid,.skill-list,.contact-panel,.detail-preview,.support-grid>*,.docs-search');
  if (calm || !('IntersectionObserver' in window)) reveals.forEach(el => el.classList.add('in-view'));
  else {
    const io = new IntersectionObserver(list => list.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in-view'); io.unobserve(x.target); } }), { rootMargin: '0px 0px -35px 0px' });
    reveals.forEach(el => {
      el.classList.add('reveal');
      el.style.setProperty('--delay', `${[...el.parentNode.children].indexOf(el) % 3 * 80}ms`);
      io.observe(el);
    });
  }

  /* 3b. Product cards tilt towards a mouse pointer. */
  if (!calm) $$('.product-card').forEach(card => {
    card.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - .5) * 8}deg`);
      card.style.setProperty('--rx', `${(.5 - (e.clientY - r.top) / r.height) * 8}deg`);
      card.style.setProperty('--lift', '-6px');
    });
    card.addEventListener('pointerleave', () => ['--rx', '--ry', '--lift'].forEach(n => card.style.removeProperty(n)));
  });

  /* 4. Header shadow, scroll guide and back to top. */
  const guide = $('.scroll-guide'), stops = $$('.scroll-guide a').map(a => [a, $(a.getAttribute('href'))]).filter(s => s[1]);
  const top = $('.to-top'), header = $('.site-header');
  let quiet, active = -1, queued = false;
  const onScroll = () => {
    queued = false;
    const y = scrollY, end = root.scrollHeight - innerHeight;
    root.style.setProperty('--read', end > 0 ? Math.min(1, y / end).toFixed(3) : 0);
    header?.classList.toggle('scrolled', y > 8);
    top?.classList.toggle('show', y > 500);
    if (!stops.length) return;
    let now = stops.reduce((n, s, i) => s[1].getBoundingClientRect().top < innerHeight * .45 ? i : n, 0);
    if (end > 0 && y > end - 4) now = stops.length - 1;
    guide.style.setProperty('--read', stops.length > 1 ? now / (stops.length - 1) : 0);
    stops.forEach(([a], i) => { a.classList.toggle('active', i === now); a.classList.toggle('done', i < now); i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
    if (active !== -1 && active !== now && innerWidth > 1320) { guide.classList.add('moving'); clearTimeout(quiet); quiet = setTimeout(() => guide.classList.remove('moving'), 1300); }
    active = now;
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll, { passive: true });
  onScroll();
  top?.addEventListener('click', () => { scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); $('.brand').focus({ preventScroll: true }); });

  /* 5. Popup: arrives with a bounce, types its lines, nudges three times, then waits. */
  const popup = $('.popup');
  let inForm = false;
  const seen = { get: () => { try { return sessionStorage.getItem('popup-closed'); } catch { return null; } }, set: () => { try { sessionStorage.setItem('popup-closed', '1'); } catch {} } };
  if (popup && !seen.get()) {
    const line = $('.popup-line', popup), lines = JSON.parse(popup.dataset.lines);
    let timer, nudges = 0, n = 0, open = false;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const say = async () => {
      while (open && n < lines.length) {
        const t = lines[n++];
        if (calm) line.textContent = t; else for (let i = 1; i <= t.length && open; i++) { line.textContent = t.slice(0, i); await wait(32); }
        await wait(2100);
      }
    };
    const show = () => {
      if (inForm) { timer = setTimeout(show, 3000); return; }
      popup.hidden = false; open = true; popup.offsetWidth; popup.classList.add('show'); say();
      if (!calm) timer = setInterval(() => {
        if (popup.matches(':hover,:focus-within')) return;
        popup.classList.remove('nudge'); popup.offsetWidth; popup.classList.add('nudge');
        if (++nudges >= 3) clearInterval(timer);
      }, 7000);
    };
    const close = () => { open = false; clearInterval(timer); clearTimeout(timer); popup.classList.add('leave'); popup.classList.remove('show', 'nudge'); seen.set(); setTimeout(() => popup.hidden = true, 350); };
    timer = setTimeout(show, 4200);
    $('.popup-close', popup).addEventListener('click', close);
    $('.button', popup).addEventListener('click', seen.set);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) close(); });
    document.addEventListener('focusin', e => { if (open && e.target.matches('form input,form textarea,form select')) close(); });
  }

  /* 6. Keep floating buttons and the popup off the forms. */
  const forms = $$('.contact-form,.docs-search,.form-done');
  if (forms.length && 'IntersectionObserver' in window) {
    const inView = new Set();
    const io = new IntersectionObserver(list => {
      list.forEach(x => x.isIntersecting ? inView.add(x.target) : inView.delete(x.target));
      inForm = inView.size > 0;
      document.body.classList.toggle('in-form', inForm);
      if (popup && !popup.hidden && !popup.classList.contains('leave')) popup.classList.toggle('show', !inForm);
    }, { rootMargin: '-25% 0px -15% 0px' });
    forms.forEach(f => io.observe(f));
  }

  /* 7. Buy now opens the contact form with the product already chosen. */
  const topic = $('select[name="topic"]');
  $$('[data-buy]').forEach(btn => btn.addEventListener('click', e => {
    const option = topic && [...topic.options].find(o => o.value === 'buy:' + btn.dataset.buy);
    if (!option) return; // not on the homepage: follow the link
    e.preventDefault();
    topic.value = option.value;
    const msg = topic.form.elements.message;
    if (!msg.value.trim() || msg.value.startsWith("Hi, I'd like to buy ")) msg.value = `Hi, I'd like to buy ${option.textContent.replace('Buying ', '').trim()}.`;
    $('#contact').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
    topic.form.elements.name.focus({ preventScroll: true });
  }));

  /* 8. Forms: show progress and prevent double sending. */
  $$('form').forEach(f => f.addEventListener('submit', () => {
    const b = $('[data-busy]', f);
    if (b) setTimeout(() => { b.disabled = true; b.textContent = b.dataset.busy; });
  }));
})();
