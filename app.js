(async () => {
  const S = window.SITE || {}, $ = s => document.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const web = u => /^https?:\/\//i.test(u || '') ? u : '';
  /* Turns a sheet cell into an address a browser can show: Drive and GitHub page links, old repo links and file names with spaces. */
  const img = v => {
    let u = String(v || '').split(',')[0].trim()
      .replace(/^https?:\/\/gargeepawar\.github\.io\/(all-projects\/|gargeepawar\.github\.io\/)?/i, '')
      .replace(/^(\.?\/)?(all-projects\/|assets\/)?/i, '')
      .replace(/^https?:\/\/github\.com\/([^/]+\/[^/]+)\/blob\/([^?]+).*$/i, 'https://raw.githubusercontent.com/$1/$2');
    const id = u.match(/drive\.google\.com\/(?:file\/d\/|(?:open|uc)\?(?:[^#]*&)?id=)([\w-]+)/);
    if (id) u = 'https://drive.google.com/thumbnail?id=' + id[1] + '&sz=w2000';
    return esc(web(u) || (/^[\w./ ()%-]+$/.test(u) ? u : 'project-placeholder.svg'));
  };
  const page = p => 'product.html?slug=' + encodeURIComponent(p.slug);
  /* Buy now appears only when the buy_url cell has a link, such as the Shopify Theme Store page. */
  const buy = (p, cls, none = '') => web(p.buy_url) ? `<a class="${cls}" href="${esc(p.buy_url)}" target="_blank" rel="noopener">Buy now</a>` : none;
  const post = async data => (await fetch(S.scriptUrl, { method: 'POST', body: JSON.stringify(data) })).json();

  /* Projects come only from the Projects tab of the Google Sheet. */
  let list = [], failed = false;
  try {
    if (!S.scriptUrl) throw 0;
    const r = await (await fetch(S.scriptUrl + '?action=projects', { signal: AbortSignal.timeout(15000) })).json();
    if (!r.ok) throw 0;
    list = r.projects;
  } catch { failed = true; }

  const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  const format = text => String(text || '').split('```').map((part, n) => n % 2 ? `<pre><code>${esc(part.replace(/^[a-z]+\r?\n/i, '').trim())}</code></pre>` :
    part.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
      let m;
      if ((m = l.match(/^#{1,3}\s+(.+)/))) return `<h3>${inline(m[1])}</h3>`;
      if ((m = l.match(/^[-*]\s+(.+)/))) return `<ul><li>${inline(m[1])}</li></ul>`;
      if ((m = l.match(/^\d+[.)]\s+(.+)/))) return `<ol><li>${inline(m[1])}</li></ol>`;
      return `<p>${inline(l).replace(/`([^`]+)`/g, '<code>$1</code>')}</p>`;
    }).join('').replace(/<\/ul><ul>|<\/ol><ol>/g, '')).join('');
  const fields = label => `<div class="hp" aria-hidden="true"><input name="website" tabindex="-1" autocomplete="off"></div><div class="field-row grid grid-cols-2 gap-4"><label>Your name<input name="name" required maxlength="80"></label><label>Email address<input name="email" type="email" required></label></div><label>Store URL (optional)<input name="store" inputmode="url" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="200" placeholder="your-store.myshopify.com"></label><label>${label}<textarea name="message" rows="5" required maxlength="5000"></textarea></label><label>Screenshots (optional)<input class="file" name="images" type="file" accept="image/png,image/jpeg,image/webp" multiple aria-describedby="file-note"><small id="file-note">Up to 3 images that show the problem.</small></label><button class="button button-dark inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer bg-[#111519] text-white rounded-md" data-busy="Sending…">Send</button>`;

  document.querySelectorAll('[data-year]').forEach(e => { e.textContent = new Date().getFullYear(); });
  /* Breadcrumbs: [label, link] for each step; the last one is the current page. */
  const crumbs = (...steps) => `<nav class="crumbs" aria-label="Breadcrumb"><ol>${[['Home', 'index.html'], ...steps].map(([t, u]) => u ? `<li><a href="${u}">${esc(t)}</a></li>` : `<li aria-current="page">${esc(t)}</li>`).join('')}</ol></nav>`;

  const slug = new URLSearchParams(location.search).get('slug');
  const host = $('[data-product]');
  if (host) {
    /* product.html?slug=deccee/deccee-docs.html opens that product's own guide or documentation page. */
    const [name, file] = String(slug).split(/\/(.+)/), p = list.find(x => x.slug === name);
    if (p && file && /^[\w./ -]+\.html?$/i.test(file) && [p.guide, p.documentation].includes(file)) return location.replace(encodeURI(file));
    if (!p) host.innerHTML = `<section class="detail wrap py-16 w-[min(100%-var(--gutter)*2,var(--max))] mx-auto">${crumbs(['Projects', 'index.html#work'], ['Not found'])}<div class="empty-state">${failed ? 'This project could not load. Please refresh the page.' : 'That project was not found.'} <a href="index.html#work">See all projects</a></div></section>`;
    else {
      const [guide, docs] = await Promise.all([window.readDoc(p.guide, format), window.readDoc(p.documentation, format)]);
      document.title = p.title + ' - Gargee Pawar';
      $('meta[name=description]').content = p.description;
      $('link[rel=canonical]').href += '?slug=' + encodeURIComponent(p.slug);
      host.innerHTML = `<section id="overview" class="detail wrap py-16 w-[min(100%-var(--gutter)*2,var(--max))] mx-auto">${crumbs(['Projects', 'index.html#work'], [p.title])}<div class="detail-top grid grid-cols-[minmax(0,1fr)_270px] gap-10 items-end"><div><span class="tag inline-block text-xs font-bold text-[#2f5796] bg-[#e8eef6] rounded-full px-3 py-1"><span style="text-transform:capitalize">${esc(String(p.type).toLowerCase())}</span></span><h1>${esc(p.title)}<span class="brand-dot">.</span></h1><p class="detail-lead">${esc(p.description)}</p></div><div class="detail-buy">${p.price ? `<p class="price price-big">${esc(p.price)}</p>` : ''}${buy(p, 'button button-blue button-big inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer bg-[#2f5796] text-white rounded-md')}<div class="card-actions flex flex-wrap gap-2.5"><a class="button inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer button-outline bg-white rounded-[14px]" href="#support">Support</a><a class="button inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer button-outline bg-white rounded-[14px]" href="#docs">Docs</a></div></div></div>
<div class="detail-preview slider"><div class="slides">${String(p.image || '').split(',').map(x => `<div class="slide"><img src="${img(x)}" alt="${esc(p.title)} preview"></div>`).join('')}</div>${String(p.image).includes(',') ? '<button type="button" class="slide-btn prev" aria-label="Previous image">←</button><button type="button" class="slide-btn next" aria-label="Next image">→</button>' : ''}</div>
<div class="detail-bottom grid grid-cols-[minmax(0,1fr)_270px] gap-x-20 gap-y-10"><div><h2>About this product</h2><p class="section-help">What it is and what it is built with.</p><p>${esc(p.about || p.description)}</p><div class="skill-list flex flex-wrap gap-2 mt-8">${String(p.technologies || '').split(',').filter(t => t.trim()).map(t => `<span>${esc(t.trim())}</span>`).join('')}</div></div><div class="product-actions grid gap-2.5 content-start">${buy(p, 'button inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer button-dark bg-[#111519] text-white rounded-md')}<a class="button inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 text-sm font-bold button-outline bg-white rounded-[14px] border" href="#support">Support</a><a class="button inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 text-sm font-bold button-outline bg-white rounded-[14px] border" href="#docs">Docs</a>${web(p.theme_url) && web(p.buy_url) ? `<a class="button inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer button-outline bg-white rounded-[14px]" href="${esc(p.theme_url)}" target="_blank" rel="noopener">Shopify theme page</a>` : ''}${web(p.live_url) ? `<a class="button button-outline inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer bg-white border-[#cfd3d1] rounded-[14px]" href="${esc(p.live_url)}" target="_blank" rel="noopener">View live site</a>` : ''}</div></div><p class="section-note">Preview shown for reference. Your store content and branding make it yours.</p></section>
<section class="support wrap w-[min(100%-var(--gutter)*2,var(--max))] mx-auto" id="support"><div class="section-heading flex flex-wrap justify-between items-end gap-3.5 mb-9"><h2>How can I help?</h2><p class="section-help">Send a question, or open the guide or documentation.</p></div><div class="support-grid"><form class="contact-form card grid gap-4 content-start min-w-0" data-form data-product-title="${esc(p.title)}"><div class="form-head"><h3>Send a support request</h3><p>Tell me what happened and I’ll reply by email within two business days.</p></div>${fields('What do you need help with?')}</form><div class="help-links"><a class="help-card" href="#guide"><strong>How-to guide</strong><span>Set it up step by step. Open to everyone.</span><em>Read the guide ↓</em></a><a class="help-card help-dark" href="#docs"><strong>Documentation</strong><span>Every section and setting explained. Open to everyone.</span><em>Read the documentation ↓</em></a></div></div><p class="section-note">Include your store link and what you expected to happen, so I can help faster.</p></section>
<section class="guide wrap w-[min(100%-var(--gutter)*2,var(--max))] mx-auto" id="guide"><div class="section-heading flex flex-wrap justify-between items-end gap-3.5 mb-9"><h2>How-to guide</h2><p class="section-help">Follow these steps to set up your product.</p></div>${window.previewBlock(guide, 'guide')}<p class="section-note">Stuck on a step? Send a support request and mention where you stopped.</p></section>
<section class="docs wrap w-[min(100%-var(--gutter)*2,var(--max))] mx-auto" id="docs"><div class="section-heading flex flex-wrap justify-between items-end gap-3.5 mb-9"><h2>Documentation</h2><p class="section-help">What every section and setting does.</p></div>${window.previewBlock(docs, 'documentation')}<p class="section-note">Can’t find the answer? <a href="#support">Send a support request</a>.</p></section>
`;
    }
  } else if ($('[data-support]')) {
    $('[data-support]').innerHTML = `<section class="form-page wrap w-[min(100%-var(--gutter)*2,var(--max))] mx-auto">${crumbs(['Support'])}<div class="eyebrow">Product support</div><h1>How can I help you?</h1><p class="detail-lead">Share the issue or question and I will reply within two business days.</p><div class="support-grid"><form class="contact-form card grid gap-4 content-start" data-form data-product-title="General question"><label>Product<select name="topic"><option value="">General question</option>${list.map(p => `<option value="item:${esc(p.slug)}"${p.slug === new URLSearchParams(location.search).get('product') ? ' selected' : ''}>${esc(p.title)}</option>`).join('')}</select></label>${fields('How can I help?')}</form><div class="help-links">${list.map(p => `<a class="help-card" href="${page(p)}#guide"><strong>${esc(p.title)}</strong><span>How-to guide and documentation</span></a>`).join('')}</div></div><p class="section-note">Choose your product above so your question has the right context.</p></section>`;
  } else {
    const l = [...list].sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')))[0];
    if (l) {
      $('.latest').innerHTML = `<a class="latest-window" href="${page(l)}"><span class="latest-bar" aria-hidden="true"><i></i><i></i><i></i></span><span class="latest-image"><img src="${img(l.image)}" alt="${esc(l.title)} preview"></span></a><div class="latest-info"><div class="latest-head"><h2><a href="${page(l)}">${esc(l.title)}</a></h2><span class="pill">Latest project</span></div><div class="latest-row"><p>${esc(String(l.description || '').split(' ').slice(0, 9).join(' ').replace(/[.,;:]+$/, ''))}…</p>${buy(l, 'button bg-[#2f5796] text-white', `<a class="button bg-[#2f5796] text-white" href="${page(l)}">View project</a>`)}</div></div>`;
      document.body.insertAdjacentHTML('beforeend', `<aside class="popup" aria-label="Latest project" data-lines="${esc(JSON.stringify(['Hey, you made it here!', `Meet ${l.title}.`, 'Want a quick look?']))}" hidden><button class="popup-close" type="button" aria-label="Close">×</button><span class="popup-thumb"><img src="${img(l.image)}" alt=""><i></i></span><div><strong class="popup-line">Meet ${esc(l.title)}.</strong><small>Latest project</small></div><a class="button button-blue button-small inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer bg-[#2f5796] text-white rounded-md" href="${page(l)}">See it</a></aside>`);
    } else $('.latest').remove();
    $('.work-count').textContent = list.length + (list.length === 1 ? ' project' : ' projects');
    let rows = '';
    for (let i = 0; i < list.length; i += 3) {
      const row = list.slice(i, i + 3);
      rows += `<div class="product-row count-${row.length}">` + row.map(p => `<article class="product-card"><a class="product-image" href="${page(p)}" tabindex="-1" aria-hidden="true"><img src="${img(p.image)}" alt=""><span class="card-type"><span style="text-transform:capitalize">${esc(String(p.type).toLowerCase())}</span></span></a><div class="product-info flex-1 flex flex-col p-5"><div class="product-title flex flex-wrap justify-between items-baseline gap-x-3.5 gap-y-1"><h3><a href="${page(p)}">${esc(p.title)}</a></h3>${p.price ? `<span class="price">${esc(p.price)}</span>` : ''}</div><p>${esc(p.description)}</p><div class="card-actions flex flex-wrap gap-2.5">${buy(p, 'button button-dark inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer bg-[#111519] text-white rounded-md')}<a class="button button-outline inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer bg-white border-[#cfd3d1] rounded-[14px]" href="${page(p)}">Explore</a></div></div></article>`).join('') + '</div>';
    }
    $('.product-grid').innerHTML = rows || `<div class="empty-state">${failed ? 'Projects could not load. Please refresh the page.' : 'New projects are on the way.'}</div>`;
    const sel = $('select[name=topic]');
    list.forEach(p => sel.add(new Option('A question about ' + p.title, 'item:' + p.slug), sel.options.length - 1));
    const chat = $('.floating-chat');
    if (window.waLink(S.whatsapp)) chat.href = window.waLink(S.whatsapp);
    if (S.email) $('.contact-links').innerHTML = `<a href="mailto:${esc(S.email)}">${esc(S.email)}</a>`;
  }

  /* Makes a screenshot smaller before sending, and removes hidden data such as location. */
  const shrink = async file => {
    let pic; try { pic = await createImageBitmap(file); } catch { throw new Error(`“${file.name}” could not be read. Please use a JPG, PNG or WebP image.`); }
    const k = Math.min(1, 2000 / Math.max(pic.width, pic.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(pic.width * k)); c.height = Math.max(1, Math.round(pic.height * k));
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(pic, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', .85).split(',')[1];
  };

  document.addEventListener('submit', async e => {
    const f = e.target; e.preventDefault();
    const b = f.querySelector('button'), label = b.dataset.label || (b.dataset.label = b.textContent);
    const d = Object.fromEntries(new FormData(f));
    f.querySelector('.notice')?.remove();
    const say = t => (f.insertAdjacentHTML('afterbegin', `<div class="notice" role="alert">${esc(t)}</div>`), f.querySelector('.notice').scrollIntoView({ block: 'center' }));
    b.disabled = true;
    try {
      await new Promise(done => setTimeout(done));   // lets the Sending… state show first
      if (!S.scriptUrl) throw new Error('This form is not connected yet.');
      const topic = d.topic || '';
      const item = list.find(p => 'item:' + p.slug === topic), files = [...(f.elements.images?.files || [])];
      if (files.length > 3) throw new Error('Please choose up to 3 images.');
      const images = []; for (const x of files) images.push(await shrink(x));
      const r = await post({ action: 'form', kind: f.dataset.productTitle ? 'Support request' : 'New enquiry', product: item?.title || f.dataset.productTitle || (topic === 'role' ? 'Job or role' : ''), store: d.store || '', images, name: d.name, email: d.email, message: d.message, website: d.website });
      if (!r.ok) throw new Error(r.error);
      f.outerHTML = '<div class="form-done" role="status"><b>✓</b><h3>Message sent.</h3><p>I will reply to your email address.</p></div>';
    } catch (x) { say(x instanceof TypeError ? 'Could not connect. Please try again.' : x.message); }
    b.disabled = false; b.textContent = label;
  });

  /* Shop-style bottom bar on phones. */
  const current = host && list.find(p => p.slug === String(slug).split('/')[0]);
  const wa = window.waLink(S.whatsapp) || 'index.html#contact';
  const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const item = (href, label, d, cls = '') => `<a class="${cls}" href="${esc(href)}">${icon(d)}<span>${label}</span></a>`;
  /* Header: text menu, with the current page underlined. */
  $('.header-nav').innerHTML = '<a href="index.html">Home</a><a href="index.html#work">Projects</a><a href="index.html#about">About</a><a href="support.html">Support</a>';
  const links = [...document.querySelectorAll('.header-nav a')];
  const mark = n => links.forEach((a, i) => i === n ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (host) mark(1);
  else if ($('[data-support]')) mark(3);
  else {
    const spy = () => {
      const passed = id => $(id).getBoundingClientRect().top < innerHeight * .45;
      mark(passed('#contact') ? -1 : passed('#about') ? 2 : passed('#work') ? 1 : 0);
    };
    addEventListener('scroll', spy, { passive: true });
    addEventListener('resize', spy);
    spy();
  }
  const cta = $('.header-inner > .button');
  cta.outerHTML = `<a class="talk" href="${host ? 'index.html#contact' : '#contact'}">Let's talk <b>→</b></a>`;
  if ($('[data-support]')) $('.talk').href = 'index.html#contact';

  document.body.insertAdjacentHTML('beforeend', '<nav class="bottom-nav" aria-label="Quick links">'
    + item('index.html', 'Home', 'M3 11l9-8 9 8M5 10v10h14V10')
    + item('index.html#work', 'Shop', 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z')
    + (current && web(current.buy_url) ? item(current.buy_url, 'Buy', 'M6 8h12l1 12H5zM9 8a3 3 0 016 0', 'buy') : '')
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
      const glow = $('.pointer-glow'), z = +getComputedStyle(document.documentElement).zoom || 1;
      addEventListener('pointermove', e => { glow.style.translate = `${e.clientX / z}px ${e.clientY / z}px`; }, { passive: true });
    }
  }

  const slider = $('.slider');
  if (slider) {
    const track = slider.querySelector('.slides');
    slider.querySelectorAll('.slide-btn').forEach(b => b.addEventListener('click', () => {
      const n = track.children.length, at = Math.round(track.scrollLeft / track.clientWidth);
      track.scrollTo({ left: (at + (b.matches('.next') ? 1 : n - 1)) % n * track.clientWidth, behavior: 'smooth' });
    }));

  }
  /* Keep the loader long enough to read the quote, then start the page animations. */
  if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
  await new Promise(done => setTimeout(done, Math.max(0, 1600 - performance.now())));
  $('.loader')?.classList.add('done');
  const s = document.createElement('script'); s.src = 'script.js?v=14'; document.body.append(s);
})();
