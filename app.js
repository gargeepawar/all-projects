(async () => {
  const S = window.SITE || {}, $ = s => document.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const web = u => /^https?:\/\//i.test(u || '') ? u : '';
  const img = v => { const u = String(v || '').split(',')[0].trim().replace(/^assets\//, ''); return esc(web(u) || (/^[\w./-]+$/.test(u || '') ? u : 'project-placeholder.svg')); };
  const page = p => 'product.html?slug=' + encodeURIComponent(p.slug);
  const buy = (p, cls) => `<a class="${cls}" href="${esc(web(p.buy_url) || web(p.theme_url) || 'index.html?buy=' + encodeURIComponent(p.slug) + '#contact')}">Buy now</a>`;
  const post = async data => (await fetch(S.scriptUrl, { method: 'POST', body: JSON.stringify(data) })).json();

  /* Projects come from the Google Sheet; the JSON file is the backup. */
  let list = [];
  try {
    if (!S.scriptUrl) throw 0;
    const r = await (await fetch(S.scriptUrl + '?action=projects', { signal: AbortSignal.timeout(6000) })).json();
    if (!r.ok || !r.projects.length) throw 0;
    list = r.projects;
  } catch { try { list = await (await fetch('products.json')).json(); } catch {} }

  const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  const format = text => String(text || '').split('```').map((part, n) => n % 2 ? `<pre><code>${esc(part.trim())}</code></pre>` :
    part.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
      let m;
      if ((m = l.match(/^#{1,3}\s+(.+)/))) return `<h3>${inline(m[1])}</h3>`;
      if ((m = l.match(/^[-*]\s+(.+)/))) return `<ul><li>${inline(m[1])}</li></ul>`;
      if ((m = l.match(/^\d+[.)]\s+(.+)/))) return `<ol><li>${inline(m[1])}</li></ol>`;
      return `<p>${inline(l).replace(/`([^`]+)`/g, '<code>$1</code>')}</p>`;
    }).join('').replace(/<\/ul><ul>|<\/ol><ol>/g, '')).join('');
  const fields = label => `<div class="hp" aria-hidden="true"><input name="website" tabindex="-1" autocomplete="off"></div><div class="field-row grid grid-cols-2 gap-4"><label>Your name<input name="name" required maxlength="80"></label><label>Email address<input name="email" type="email" required></label></div><label>${label}<textarea name="message" rows="5" required maxlength="5000"></textarea></label><button class="button button-dark inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer bg-[#111519] text-white rounded-md" data-busy="Sending…">Send</button>`;

  const slug = new URLSearchParams(location.search).get('slug');
  const host = $('[data-product]');
  if (host) {
    const p = list.find(x => x.slug === slug);
    if (!p) host.innerHTML = '<section class="detail wrap py-16 w-[min(100%-var(--gutter)*2,var(--max))] mx-auto"><div class="empty-state">That project was not found. <a href="index.html#work">See all projects</a></div></section>';
    else {
      document.title = p.title + ' — Gargee Pawar';
      host.innerHTML = `<section id="overview" class="detail wrap py-16 w-[min(100%-var(--gutter)*2,var(--max))] mx-auto"><div class="detail-top grid grid-cols-[minmax(0,1fr)_270px] gap-10 items-end"><div><span class="tag inline-block text-xs font-bold text-[#2f5796] bg-[#e8eef6] rounded-full px-3 py-1"><span style="text-transform:capitalize">${esc(String(p.type).toLowerCase())}</span></span><h1>${esc(p.title)}<span class="brand-dot">.</span></h1><p class="detail-lead">${esc(p.description)}</p></div><div class="detail-buy">${p.price ? `<p class="price price-big">${esc(p.price)}</p>` : ''}${buy(p, 'button button-blue button-big inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer bg-[#2f5796] text-white rounded-md')}<div class="card-actions flex flex-wrap gap-2.5"><a class="button inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer button-outline bg-white rounded-[14px]" href="#support">Support</a><a class="button inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer button-outline bg-white rounded-[14px]" href="#docs">Docs</a></div></div></div>
<div class="detail-preview slider"><div class="slides">${String(p.image || '').split(',').map(x => `<div class="slide"><img src="${img(x)}" alt="${esc(p.title)} preview"></div>`).join('')}</div>${String(p.image).includes(',') ? '<button type="button" class="slide-btn prev" aria-label="Previous image">←</button><button type="button" class="slide-btn next" aria-label="Next image">→</button>' : ''}</div>
<div class="detail-bottom grid grid-cols-[minmax(0,1fr)_270px] gap-x-20 gap-y-10"><div><h2>About this product</h2><p class="section-help">What it is and what it is built with.</p><p>${esc(p.about || p.description)}</p><div class="skill-list flex flex-wrap gap-2 mt-8">${String(p.technologies || '').split(',').filter(t => t.trim()).map(t => `<span>${esc(t.trim())}</span>`).join('')}</div></div><div class="product-actions grid gap-2.5 content-start">${buy(p, 'button inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer button-dark bg-[#111519] text-white rounded-md')}<a class="button inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 text-sm font-bold button-outline bg-white rounded-[14px] border" href="#support">Support</a><a class="button inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 text-sm font-bold button-outline bg-white rounded-[14px] border" href="#docs">Docs</a>${web(p.theme_url) && web(p.buy_url) ? `<a class="button inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer button-outline bg-white rounded-[14px]" href="${esc(p.theme_url)}" target="_blank" rel="noopener">Shopify theme page</a>` : ''}${web(p.live_url) ? `<a class="button button-outline inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer bg-white border-[#cfd3d1] rounded-[14px]" href="${esc(p.live_url)}" target="_blank" rel="noopener">View live site</a>` : ''}</div></div><p class="section-note">Preview shown for reference. Your store content and branding make it yours.</p></section>
<section class="support wrap w-[min(100%-var(--gutter)*2,var(--max))] mx-auto" id="support"><div class="section-heading flex flex-wrap justify-between items-end gap-3.5 mb-9"><h2>How can I help?</h2><p class="section-help">Send a question, or open the guide or documentation.</p></div><div class="support-grid"><form class="contact-form card grid gap-4 content-start min-w-0" data-form data-product-title="${esc(p.title)}">${fields('What do you need help with?')}</form><div class="help-links"><a class="help-card" href="#guide"><strong>How-to guide</strong><span>Set it up step by step. Open to everyone.</span><em>Read the guide ↓</em></a><a class="help-card help-dark" href="#docs"><strong>Documentation</strong><span>For buyers. The password is in your theme folder.</span><em>Unlock documentation ↓</em></a></div></div><p class="section-note">Include your store link and what you expected to happen, so I can help faster.</p></section>
<section class="guide wrap w-[min(100%-var(--gutter)*2,var(--max))] mx-auto" id="guide"><div class="section-heading flex flex-wrap justify-between items-end gap-3.5 mb-9"><h2>How-to guide</h2><p class="section-help">Follow these steps to set up your product.</p></div><div class="doc-content">${format(p.guide) || '<p>The guide is being written.</p>'}</div><p class="section-note">Stuck on a step? Send a support request and mention where you stopped.</p></section>
<section class="docs wrap w-[min(100%-var(--gutter)*2,var(--max))] mx-auto" id="docs"><div class="section-heading flex flex-wrap justify-between items-end gap-3.5 mb-9"><h2>Documentation</h2><p class="section-help">Enter your buyer password to open the technical details.</p></div></div><form class="docs-lock card grid grid-cols-2 gap-x-14 gap-y-6 items-center" data-docs><div><h3>For buyers</h3><p>Your password is in the theme folder you bought.</p></div><div class="docs-field"><label>Password<input type="password" name="password" required></label><button class="button button-dark inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer bg-[#111519] text-white rounded-md" data-busy="Checking…">Unlock</button></div></form><p class="section-note">Documentation is for buyers. Please keep your password private.</p></section>
`;
    }
  } else if ($('[data-support]')) {
    $('[data-support]').innerHTML = `<section class="form-page wrap w-[min(100%-var(--gutter)*2,var(--max))] mx-auto"><div class="eyebrow">Product support</div><h1>How can I help you?</h1><p class="detail-lead">Share the issue or question and I will get back to you.</p><div class="support-grid"><form class="contact-form card grid gap-4 content-start" data-form data-product-title="General question"><label>Product<select name="topic"><option value="">General question</option>${list.map(p => `<option value="buy:${esc(p.slug)}">${esc(p.title)}</option>`).join('')}</select></label>${fields('How can I help?')}</form><div class="help-links">${list.map(p => `<a class="help-card" href="${page(p)}#guide"><strong>${esc(p.title)}</strong><span>How-to guide and documentation</span></a>`).join('')}</div></div><p class="section-note">Choose your product above so your question has the right context.</p></section>`;
  } else {
    const l = [...list].sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')))[0];
    if (l) {
      $('.latest').innerHTML = `<a class="latest-window" href="${page(l)}"><span class="latest-bar" aria-hidden="true"><i></i><i></i><i></i></span><span class="latest-image"><img src="${img(l.image)}" alt="${esc(l.title)} preview"></span></a><div class="latest-info"><div><span class="tag inline-block text-xs font-bold text-[#2f5796] bg-[#e8eef6] rounded-full px-3 py-1">Latest project</span><h2>${esc(l.title)}</h2></div><div class="card-actions flex flex-wrap gap-2.5">${buy(l, 'button button-blue button-small inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer bg-[#2f5796] text-white rounded-md')}<a class="button button-outline button-small inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer bg-white border-[#cfd3d1] rounded-[14px]" href="${page(l)}">Explore</a></div></div>`;
      document.body.insertAdjacentHTML('beforeend', `<aside class="popup" aria-label="Latest project" data-lines="${esc(JSON.stringify(['Hey, you made it here!', `Meet ${l.title}.`, 'Want a quick look?']))}" hidden><button class="popup-close" type="button" aria-label="Close">×</button><span class="popup-thumb"><img src="${img(l.image)}" alt=""><i></i></span><div><strong class="popup-line">Meet ${esc(l.title)}.</strong><small>Latest project</small></div><a class="button button-blue button-small inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer bg-[#2f5796] text-white rounded-md" href="${page(l)}">See it</a></aside>`);
    } else $('.latest').remove();
    $('.work-count').textContent = list.length + (list.length === 1 ? ' project' : ' projects');
    let rows = '';
    for (let i = 0; i < list.length; i += 3) {
      const row = list.slice(i, i + 3);
      rows += `<div class="product-row count-${row.length}">` + row.map(p => `<article class="product-card"><a class="product-image" href="${page(p)}" tabindex="-1" aria-hidden="true"><img src="${img(p.image)}" alt=""><span class="card-type"><span style="text-transform:capitalize">${esc(String(p.type).toLowerCase())}</span></span></a><div class="product-info flex-1 flex flex-col p-5"><div class="product-title flex flex-wrap justify-between items-baseline gap-x-3.5 gap-y-1"><h3><a href="${page(p)}">${esc(p.title)}</a></h3>${p.price ? `<span class="price">${esc(p.price)}</span>` : ''}</div><p>${esc(p.description)}</p><div class="card-actions flex flex-wrap gap-2.5">${buy(p, 'button button-dark inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer bg-[#111519] text-white rounded-md')}<a class="button button-outline inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer bg-white border-[#cfd3d1] rounded-[14px]" href="${page(p)}">Explore</a></div></div></article>`).join('') + '</div>';
    }
    $('.product-grid').innerHTML = rows || '<div class="empty-state">New projects are on the way.</div>';
    const sel = $('select[name=topic]'), wanted = new URLSearchParams(location.search).get('buy');
    list.forEach(p => sel.add(new Option('Buying ' + p.title, 'buy:' + p.slug, false, p.slug === wanted), sel.options.length - 1));
    const bought = list.find(p => p.slug === wanted);
    if (bought) $('textarea[name=message]').value = `Hi, I'd like to buy ${bought.title}.`;
    const chat = $('.floating-chat');
    if (S.whatsapp) chat.href = 'https://wa.me/' + S.whatsapp.replace(/\D/g, '');
    if (S.email) $('.contact-links').innerHTML = `<a href="mailto:${esc(S.email)}">${esc(S.email)}</a>`;
  }

  document.addEventListener('submit', async e => {
    const f = e.target; e.preventDefault();
    const b = f.querySelector('button'), label = b.dataset.label || (b.dataset.label = b.textContent);
    const d = Object.fromEntries(new FormData(f));
    f.querySelector('.notice')?.remove();
    const say = t => f.insertAdjacentHTML('afterbegin', `<div class="notice" role="alert">${esc(t)}</div>`);
    b.disabled = true;
    try {
      if (!S.scriptUrl) throw new Error('This form is not connected yet.');
      if (f.matches('[data-docs]')) {
        const r = await post({ action: 'docs', slug, password: d.password });
        if (!r.ok) throw new Error(r.error);
        f.outerHTML = `<div class="doc-content">${format(r.content) || '<p>Documentation is being written.</p>'}</div><p><button type="button" class="button inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer button-outline bg-white rounded-[14px]" onclick="location.reload()">Lock again</button></p>`;
        return;
      }
      const topic = d.topic || '';
      const bought = list.find(p => 'buy:' + p.slug === topic);
      const r = await post({ action: 'form', kind: f.dataset.productTitle ? 'Support request' : bought ? 'Purchase request' : 'New enquiry', product: bought?.title || f.dataset.productTitle || '', name: d.name, email: d.email, message: d.message, website: d.website });
      if (!r.ok) throw new Error(r.error);
      f.outerHTML = '<div class="form-done" role="status"><b>✓</b><h3>Message sent.</h3><p>I will reply to your email address.</p></div>';
    } catch (x) { say(x instanceof TypeError ? 'Could not connect. Please try again.' : x.message); }
    b.disabled = false; b.textContent = label;
  });

  /* Shop-style bottom bar on phones. */
  const current = host && list.find(p => p.slug === slug);
  const wa = S.whatsapp ? 'https://wa.me/' + S.whatsapp.replace(/\D/g, '') : 'index.html#contact';
  const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const item = (href, label, d, cls = '') => `<a class="${cls}" href="${esc(href)}">${icon(d)}<span>${label}</span></a>`;
  /* Header: centred menu with icons, and Let's talk on the right. */
  const paths = { Projects: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', About: 'M12 8a4 4 0 100-8 4 4 0 000 8zM4 22a8 8 0 0116 0', Support: 'M12 22a10 10 0 100-20 10 10 0 000 20zM9 9a3 3 0 116 0c0 2-3 2-3 4M12 17h.01', Docs: 'M6 2h9l5 5v15H6zM14 2v6h6M9 13h8M9 17h8' };
  $('.header-nav').innerHTML = '<a href="index.html#work">Projects</a><a href="index.html#about">About</a><a href="support.html">Support</a>';
  document.querySelectorAll('.header-nav a').forEach(a => a.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[a.textContent.trim()] || paths.Projects}"/></svg>`));
  const cta = $('.header-inner > .button');
  cta.outerHTML = `<a class="talk" href="${host ? 'index.html#contact' : '#contact'}">Let's talk <b>→</b></a>`;
  if ($('[data-support]')) $('.talk').href = 'index.html#contact';

  document.body.insertAdjacentHTML('beforeend', '<nav class="bottom-nav" aria-label="Quick links">'
    + item('index.html', 'Home', 'M3 11l9-8 9 8M5 10v10h14V10')
    + item('index.html#work', 'Shop', 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z')
    + (current ? item(web(current.buy_url) || web(current.theme_url) || 'index.html?buy=' + encodeURIComponent(current.slug) + '#contact', 'Buy', 'M6 8h12l1 12H5zM9 8a3 3 0 016 0', 'buy') : '')
    + item(current ? '#support' : 'support.html', 'Support', 'M12 21a9 9 0 100-18 9 9 0 000 18zM9.5 9.5a2.5 2.5 0 115 0c0 2-2.500 2-2.500 4M12 17h.01')
    + item(wa, 'Chat', 'M4 5h16v11H9l-5 4z') + '</nav>');

  /* Hello note and soft cursor light from the starter design. */
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    if (!host && !$("[data-support]")) {
      document.body.insertAdjacentHTML('beforeend', '<div class="micro-toast" role="status">✳ Thoughtful by design. Built to work.</div>');
      const t = $('.micro-toast');
      setTimeout(() => t.classList.add('show'), 1800); setTimeout(() => t.classList.remove('show'), 6200);
    }
    if (matchMedia('(pointer: fine)').matches) {
      document.body.insertAdjacentHTML('beforeend', '<div class="pointer-glow" aria-hidden="true"></div>');
      const glow = $('.pointer-glow');
      addEventListener('pointermove', e => { glow.style.translate = `${e.clientX}px ${e.clientY}px`; }, { passive: true });
    }
  }

  const slider = $('.slider');
  if (slider) {
    const track = slider.querySelector('.slides');
    slider.querySelectorAll('.slide-btn').forEach(b => b.addEventListener('click', () => {
      const n = track.children.length, at = Math.round(track.scrollLeft / track.clientWidth);
      track.scrollTo({ left: (at + (b.matches('.next') ? 1 : n - 1)) % n * track.clientWidth, behavior: 'smooth' });
    }));
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const zoom = () => {
        const r = slider.getBoundingClientRect(), t = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)));
        slider.style.setProperty('--zoom', (1 + t * .25).toFixed(3));
      };
      addEventListener('scroll', zoom, { passive: true }); zoom();
    }
  }
  setTimeout(() => $('.loader')?.classList.add('done'), Math.max(0, 1300 - performance.now()));

  /* Animations start once the content exists. */
  const s = document.createElement('script'); s.src = 'script.js?v=8'; document.body.append(s);
  if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
})();
