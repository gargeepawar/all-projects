(async () => {
  const S = window.SITE || {}, $ = s => document.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const web = u => /^https?:\/\//i.test(u || '') ? u : '';
  const img = v => { const u = String(v || '').replace(/^assets\//, ''); return esc(web(u) || (/^[\w./-]+$/.test(u || '') ? u : 'project-placeholder.svg')); };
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
  const format = text => String(text || '').split(/\n/).map(l => l.trim()).filter(Boolean).map(l => {
    let m;
    if ((m = l.match(/^#{1,3}\s+(.+)/))) return `<h3>${inline(m[1])}</h3>`;
    if ((m = l.match(/^(?:[-*]|\d+[.)])\s+(.+)/))) return `<ul><li>${inline(m[1])}</li></ul>`;
    return `<p>${inline(l)}</p>`;
  }).join('').replace(/<\/ul><ul>/g, '');
  const fields = label => `<div class="hp" aria-hidden="true"><input name="website" tabindex="-1" autocomplete="off"></div><div class="field-row grid grid-cols-2 gap-4"><label>Your name<input name="name" required maxlength="80"></label><label>Email address<input name="email" type="email" required></label></div><label>${label}<textarea name="message" rows="5" required maxlength="5000"></textarea></label><button class="button button-dark inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer bg-[#111519] text-white rounded-md" data-busy="Sending…">Send</button>`;

  const slug = new URLSearchParams(location.search).get('slug');
  const host = $('[data-product]');
  if (host) {
    const p = list.find(x => x.slug === slug);
    if (!p) host.innerHTML = '<section class="detail wrap py-16 w-[min(100%-var(--gutter)*2,var(--max))] mx-auto"><div class="empty-state">That project was not found. <a href="index.html#work">See all projects</a></div></section>';
    else {
      document.title = p.title + ' — Gargee Pawar';
      host.innerHTML = `<section class="detail wrap py-16 w-[min(100%-var(--gutter)*2,var(--max))] mx-auto"><div class="detail-top grid grid-cols-[minmax(0,1fr)_270px] gap-10 items-end"><div><span class="tag inline-block text-xs font-bold text-[#2f5796] bg-[#e8eef6] rounded-full px-3 py-1">${esc(p.type)}</span><h1>${esc(p.title)}</h1><p class="detail-lead">${esc(p.description)}</p></div><div class="detail-buy">${p.price ? `<p class="price price-big">${esc(p.price)}</p>` : ''}${buy(p, 'button button-blue button-big inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer bg-[#2f5796] text-white rounded-md')}</div></div>
<div class="detail-preview"><img src="${img(p.image)}" alt="${esc(p.title)} preview"></div>
<div class="detail-bottom grid grid-cols-[minmax(0,1fr)_270px] gap-x-20 gap-y-10"><div><h2>About this product</h2><p>${esc(p.about || p.description)}</p></div><div class="product-actions grid gap-2.5 content-start">${web(p.live_url) ? `<a class="button button-outline inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer bg-white border-[#cfd3d1] rounded-[14px]" href="${esc(p.live_url)}" target="_blank" rel="noopener">View live site</a>` : ''}<a class="button button-outline inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer bg-white border-[#cfd3d1] rounded-[14px]" href="#support">Get support</a></div></div></section>
<section class="guide wrap w-[min(100%-var(--gutter)*2,var(--max))] mx-auto" id="guide"><div class="section-heading flex flex-wrap justify-between items-end gap-3.5 mb-9"><h2>How-to guide</h2></div><div class="doc-content">${format(p.guide) || '<p>The guide is being written.</p>'}</div></section>
<section class="docs wrap w-[min(100%-var(--gutter)*2,var(--max))] mx-auto" id="docs"><div class="section-heading flex flex-wrap justify-between items-end gap-3.5 mb-9"><h2>Documentation</h2></div><form class="docs-lock card grid grid-cols-2 gap-x-14 gap-y-6 items-center" data-docs><div><h3>For buyers</h3><p>Your password is in the theme folder you bought.</p></div><div class="docs-field"><label>Password<input type="password" name="password" required></label><button class="button button-dark inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer bg-[#111519] text-white rounded-md" data-busy="Checking…">Unlock</button></div></form></section>
<section class="support wrap w-[min(100%-var(--gutter)*2,var(--max))] mx-auto" id="support"><div class="section-heading flex flex-wrap justify-between items-end gap-3.5 mb-9"><h2>Support</h2></div><form class="contact-form card grid gap-4 content-start min-w-0" data-form data-product-title="${esc(p.title)}">${fields('What do you need help with?')}</form></section>`;
    }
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
      rows += `<div class="product-row count-${row.length}">` + row.map(p => `<article class="product-card"><a class="product-image" href="${page(p)}" tabindex="-1" aria-hidden="true"><img src="${img(p.image)}" alt=""><span class="card-type">${esc(p.type)}</span></a><div class="product-info flex-1 flex flex-col p-5"><div class="product-title flex flex-wrap justify-between items-baseline gap-x-3.5 gap-y-1"><h3><a href="${page(p)}">${esc(p.title)}</a></h3>${p.price ? `<span class="price">${esc(p.price)}</span>` : ''}</div><p>${esc(p.description)}</p><div class="card-actions flex flex-wrap gap-2.5">${buy(p, 'button button-dark inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer bg-[#111519] text-white rounded-md')}<a class="button button-outline inline-flex justify-center items-center min-h-[46px] px-5 py-2.5 border border-transparent text-sm font-bold text-center cursor-pointer bg-white border-[#cfd3d1] rounded-[14px]" href="${page(p)}">Explore</a></div></div></article>`).join('') + '</div>';
    }
    $('.product-grid').innerHTML = rows || '<div class="empty-state">New projects are on the way.</div>';
    const sel = $('select[name=topic]'), wanted = new URLSearchParams(location.search).get('buy');
    list.forEach(p => sel.add(new Option('Buying ' + p.title, 'buy:' + p.slug, false, p.slug === wanted), sel.options.length - 1));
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
        f.outerHTML = `<div class="doc-content">${format(r.content) || '<p>Documentation is being written.</p>'}</div>`;
        return;
      }
      const topic = d.topic || '';
      const bought = list.find(p => 'buy:' + p.slug === topic);
      const r = await post({ action: 'form', kind: f.dataset.productTitle ? 'Support request' : bought ? 'Purchase request' : 'New enquiry', product: f.dataset.productTitle || bought?.title || '', name: d.name, email: d.email, message: d.message, website: d.website });
      if (!r.ok) throw new Error(r.error);
      f.outerHTML = '<div class="form-done" role="status"><b>✓</b><h3>Message sent.</h3><p>I will reply to your email address.</p></div>';
    } catch (x) { say(x instanceof TypeError ? 'Could not connect. Please try again.' : x.message); }
    b.disabled = false; b.textContent = label;
  });

  /* Animations start once the content exists. */
  const s = document.createElement('script'); s.src = 'script.js'; document.body.append(s);
  if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
})();
