/* WhatsApp link from a phone number with country code, or a username. Empty when not set or not valid. */
window.waLink = v => {
  v = String(v || '').trim().replace(/^@/, '');
  if (/^[+\d\s()-]+$/.test(v)) { const n = v.replace(/\D/g, '').replace(/^00/, ''); return n.length > 7 ? 'https://wa.me/' + n : ''; }
  return /^[\w.]+$/.test(v) ? 'https://wa.me/' + v : '';
};
(() => {
  const driveId = u => (String(u || '').match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/) || [])[1];
  /* Guide and documentation. A sheet cell can hold: an HTML file name (docs/my-theme.html), HTML code, text with "## Heading", or a Drive PDF link.
     Every heading becomes a topic. Topics feed the search and the quick suggestions. */
  const esc = v => String(v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const split = text => {
    const topics = [{ title: '', body: '' }]; let code = false;
    String(text || '').split(/\r?\n/).forEach(l => {
      if (l.trim().startsWith('```')) code = !code;
      const h = !code && l.match(/^\s*##?\s+(.+)/);
      if (h) topics.push({ title: h[1].trim(), body: '' }); else topics.at(-1).body += l + '\n';
    });
    return topics.filter(t => t.title || t.body.trim());
  };
  const plain = t => t.replace(/```[a-z]*\n?/gi, ' ').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*|`|^\s*#{1,3}\s+|^\s*[-*]\s+/gm, '').replace(/\s+/g, ' ').trim();
  const squash = v => String(v || '').replace(/\s+/g, ' ').trim();
  /* Splits an HTML page into topics. Its own scripts, styles and menus are left out, so it takes the look of this website. */
  const fromHtml = (code, base) => {
    const doc = new DOMParser().parseFromString(code, 'text/html'), root = doc.querySelector('main') || doc.body;
    const all = q => [...root.querySelectorAll(q)];
    all('[id]').forEach(x => x.setAttribute('data-id', x.id));
    all('script,style,link,meta,noscript,template,nav,form,input,button,object,embed').forEach(x => x.remove());
    all('ul,ol').forEach(l => { const a = [...l.querySelectorAll('a')]; if (a.length && a.every(x => /^#/.test(x.getAttribute('href') || '')) && l.textContent.replace(/\s/g, '') === a.map(x => x.textContent).join('').replace(/\s/g, '')) l.remove(); });
    const swap = (el, tag) => { const n = doc.createElement(tag); n.append(...el.childNodes); el.replaceWith(n); return n; };
    all('summary').forEach(x => x.querySelector('h1,h2,h3,h4,h5,h6') ? x.replaceWith(...x.childNodes) : swap(x, 'h3'));
    all('details').forEach(x => swap(x, 'div'));
    all('*').forEach(x => {
      [...x.attributes].forEach(({ name, value }) => {
        if (/^(src|href|poster)$/.test(name) && !/^#/.test(value)) {
          let u; try { u = new URL(value, base); } catch {}
          if (u && (/^(https?|mailto|tel):$/.test(u.protocol) || (name === 'src' && /^data:image\//.test(u.href)))) return x.setAttribute(name, u.href);
        }
        if (name === 'href' && value.length > 1 && x.matches('a')) return x.setAttribute(name, new URL(value, base).href);
        if (!/^(data-id|alt|title|colspan|rowspan|start|controls|allowfullscreen|viewBox|d|fill|stroke|stroke-width|cx|cy|r|x|y|x1|x2|y1|y2|rx|ry|points|transform)$/.test(name)) x.removeAttribute(name);
      });
      if (x.matches('a[href^="http"]')) { x.target = '_blank'; x.rel = 'noopener'; }
      if (x.matches('img,iframe')) x.setAttribute('loading', 'lazy');
    });
    const level = ['h1', 'h2', 'h3', 'h4'].find(h => all(h).length > 1) || ['h2', 'h1', 'h3'].find(h => all(h).length) || 'h2';
    const heads = all(level).filter(h => squash(h.textContent)), out = [];
    const cut = (from, to, title) => {
      const ids = from && from.dataset.id ? [from.dataset.id] : [];
      const range = doc.createRange(), box = doc.createElement('div');
      from ? range.setStartAfter(from) : range.setStart(root, 0);
      to ? range.setEndBefore(to) : range.setEnd(root, root.childNodes.length);
      box.append(range.cloneContents());
      const first = box.querySelector('h1,h2,h3,h4,h5,h6');
      if (!title && first) { title = squash(first.textContent); if (first.dataset.id) ids.push(first.dataset.id); first.remove(); }
      box.querySelectorAll('[data-id]').forEach(x => { ids.push(x.dataset.id); x.removeAttribute('data-id'); });
      box.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach(h => squash(h.textContent) ? swap(h, 'h3') : h.remove());
      box.querySelectorAll('a:not([href])').forEach(a => a.replaceWith(...a.childNodes));
      const copy = box.cloneNode(true); copy.querySelectorAll('*').forEach(x => x.append(' '));
      const text = squash(copy.textContent);
      if (title || text || box.querySelector('img,iframe,video')) out.push({ title, text, html: box.innerHTML, ids });
    };
    cut(null, heads[0], '');
    heads.forEach((h, n) => cut(h, heads[n + 1], squash(h.textContent)));
    return out;
  };
  window.readDoc = async (value, format) => {
    const v = String(value || '').trim(), id = driveId(v);
    if (id) return { id, topics: [] };
    if (/^</.test(v)) return { topics: fromHtml(v, location.href) };
    if (/^[^\n<>]+\.html?$/i.test(v)) {
      try {
        const url = new URL(v, location.href), r = await fetch(url, { signal: AbortSignal.timeout(10000) });
        if (!r.ok) throw 0;
        return { url: url.href, topics: fromHtml(await r.text(), url) };
      } catch { return { topics: [], failed: true }; }
    }
    return { topics: split(v).map(t => ({ title: plain(t.title), text: plain(t.body), html: format(t.body) })) };
  };
  const missing = '<p>This page could not load. Please refresh, or send a support request.</p>';
  /* Load more: opens the full HTML page, or shows the rest here when there is no page. */
  const more = d => d.url ? `<a class="button bg-[#2f5796] text-white" href="${esc(d.url)}">Load more</a>` : '<button type="button" class="button bg-[#2f5796] text-white" data-more>Load more</button>';
  window.guideBlock = g => {
    const html = g.topics.map(t => (t.title ? `<h3 data-head>${esc(t.title)}</h3>` : '') + t.html).join('');
    const body = g.id ? `<iframe title="How-to guide PDF" src="https://drive.google.com/file/d/${g.id}/preview"></iframe>` : `<div class="doc-content">${html || (g.failed ? missing : '<p>The guide is being written.</p>')}</div>`;
    if (!g.id && !html) return body;
    return `<div class="peek">${body}</div><p class="cut">Preview ends here</p><div class="peek-actions">${more(g)}${g.id ? `<a class="button button-outline" href="https://drive.google.com/uc?export=download&id=${g.id}">Download</a>` : ''}</div>`;
  };
  const short = t => t.replace(/^\d+[.)]\s*/, '');
  let topics = [];
  window.docsBlock = (g, d) => {
    const id = d.id, docs = d.topics.map(t => ({ ...t, title: t.title || 'Overview' })), guide = g.topics.filter(t => t.title);
    topics = [...docs.map((t, n) => ({ ...t, from: 'Documentation', n, url: d.url })), ...guide.map((t, n) => ({ ...t, from: 'How-to guide', n, url: g.url }))];
    const search = topics.length ? `<div class="docs-search card" role="search"><label for="docs-q">Search the documentation</label><input id="docs-q" type="search" placeholder="Type a word, such as ${esc(short((topics.find(t => t.title !== 'Overview') || topics[0]).title).toLowerCase())}" autocomplete="off" enterkeyhint="search" aria-describedby="docs-count"><p id="docs-count" class="docs-count" role="status">Quick suggestions</p><div class="docs-found"></div></div>` : '';
    const body = id ? `<div class="docs-pdf"><iframe title="Documentation PDF" src="https://drive.google.com/file/d/${id}/preview" loading="lazy"></iframe></div>`
      : docs.length ? `<div class="docs-list">${docs.map((t, n) => `<details${n ? '' : ' open'}${n > 4 ? ' class="docs-rest"' : ''}><summary>${esc(t.title)}</summary><div class="doc-content">${t.html}</div></details>`).join('')}</div>${docs.length > 5 ? `<div class="peek-actions docs-more">${more(d)}</div>` : ''}`
      : d.failed ? `<div class="docs-empty">${missing}</div>` : `<p class="docs-empty">The full documentation is being written.${guide.length ? ' Until then, search covers the how-to guide.' : ''}</p>`;
    queueMicrotask(() => find(''));
    return search + body;
  };
  const find = q => {
    const box = document.querySelector('.docs-found'), count = document.querySelector('.docs-count');
    if (!box) return;
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) {
      count.textContent = 'Quick suggestions';
      box.innerHTML = `<div class="docs-chips">${topics.map((t, i) => ({ t, i })).filter(x => topics.length < 7 || x.t.title !== 'Overview').slice(0, 6).map(x => `<button type="button" data-topic="${x.i}">${esc(short(x.t.title))}</button>`).join('')}</div>`;
      return;
    }
    const hits = topics.map((t, i) => {
      const title = t.title.toLowerCase(), text = t.text.toLowerCase();
      return { t, i, score: words.every(w => title.includes(w) || text.includes(w)) ? 1 + words.filter(w => title.includes(w)).length * 5 : 0 };
    }).filter(h => h.score).sort((a, b) => b.score - a.score);
    const re = new RegExp('(' + words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi');
    const mark = s => s.split(re).map((x, n) => n % 2 ? `<mark>${esc(x)}</mark>` : esc(x)).join('');
    const part = s => { const at = Math.max(0, s.search(re)), from = at < 45 ? 0 : s.indexOf(' ', at - 40) + 1; return (from ? '… ' : '') + s.slice(from, from + 130) + (s.length > from + 130 ? ' …' : ''); };
    count.textContent = hits.length ? hits.length + (hits.length === 1 ? ' result' : ' results') : 'No results. Try another word, or send a support request.';
    box.innerHTML = hits.slice(0, 8).map(h => `<button type="button" class="docs-hit" data-topic="${h.i}"><strong>${mark(h.t.title)}</strong><span>${mark(part(h.t.text))}</span><small>${h.t.from}</small></button>`).join('');
  };
  const openTopic = t => {
    let el;
    if (t.from === 'Documentation') { el = document.querySelectorAll('.docs-list details')[t.n]; el.open = true; el.classList.remove('docs-rest'); }
    else {
      const guide = document.querySelector('#guide'), more = guide.querySelector('[data-more]');
      guide.classList.add('open'); if (more) more.textContent = 'Show less';
      el = guide.querySelectorAll('[data-head]')[t.n] || guide;
    }
    const focus = el.querySelector('summary') || el;
    if (focus === el) el.tabIndex = -1;
    focus.focus({ preventScroll: true });
    el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    el.classList.remove('docs-flash'); el.offsetWidth; el.classList.add('docs-flash');
  };
  addEventListener('input', e => { if (e.target.id === 'docs-q') find(e.target.value); });
  addEventListener('keydown', e => { if (e.target.id === 'docs-q' && e.key === 'Enter' && e.target.value.trim()) { e.preventDefault(); document.querySelector('.docs-hit')?.click(); } });
  /* A link from the guide to the documentation (or back) opens that topic here instead of a new tab. */
  addEventListener('click', e => {
    const a = e.target.closest('.doc-content a[href]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const [file, id] = a.href.split('#'), own = topics.filter(t => t.url === file);
    if (!own.length) return;
    e.preventDefault(); openTopic(own.find(t => id && (t.ids || []).includes(decodeURIComponent(id))) || own[0]);
  });
  addEventListener('click', e => { const b = e.target.closest('[data-topic]'); if (b) openTopic(topics[b.dataset.topic]); });
  const icons = [[/buy/i, 'M6 8h12l1 12H5zM9 8a3 3 0 016 0'], [/send/i, 'M21 3L3 11l7 3 3 7z'], [/learn|guide|load/i, 'M4 5h6a2 2 0 012 2v13a2 2 0 00-2-2H4zM20 5h-6a2 2 0 00-2 2'], [/download/i, 'M12 3v12M7 10l5 5 5-5M5 21h14'], [/support/i, 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 17h.01M9.5 9.5a2.5 2.5 0 115 0c0 2-2.5 2-2.5 4'], [/doc/i, 'M6 2h9l5 5v15H6zM9 13h8M9 17h8'], [/touch|chat|talk/i, 'M4 5h16v11H9l-5 4z'], [/./, 'M5 12h14M13 6l6 6-6 6']];
  const decorate = () => {
    document.querySelectorAll('.button').forEach(b => {
      const text = b.textContent.trim();
      if (!text || b.querySelector('svg')) return;
      b.insertAdjacentHTML('afterbegin', `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons.find(i => i[0].test(text))[1]}"/></svg>`);
    });
  };
  const zoom = () => {
    const root = document.documentElement, full = root.getBoundingClientRect().width, z = +getComputedStyle(root).zoom || 1, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelectorAll('.latest-window').forEach(el => {
      if (still || (el.matches('.latest-window') && full > 900)) return el.style.margin = '';
      const p = el.parentElement.getBoundingClientRect(), t = Math.min(1, Math.max(0, (innerHeight - el.getBoundingClientRect().top) / (innerHeight * .65)));
      el.style.marginLeft = -p.left * t / z + 'px'; el.style.marginRight = -(full - p.right) * t / z + 'px';
      el.style.width = 'auto'; el.style.maxWidth = 'none'; el.style.borderRadius = 18 * (1 - t) + 'px';
    });
  };
  addEventListener('scroll', zoom, { passive: true }); addEventListener('resize', zoom);
  addEventListener('DOMContentLoaded', () => {
    const chat = document.querySelector('.floating-chat'), wa = window.waLink(window.SITE?.whatsapp);
    if (chat && wa) { chat.href = wa; chat.innerHTML = '<i></i>WhatsApp'; }
    chat?.addEventListener('pointerdown', () => { chat.style.animation = 'none'; chat.offsetWidth; chat.style.animation = ''; });
    new MutationObserver(() => { decorate(); zoom(); }).observe(document.body, { childList: true, subtree: true });
    decorate();
  });
  addEventListener('click', e => {
    const b = e.target.closest('[data-more]');
    if (!b) return;
    const open = b.closest('section').classList.toggle('open');
    b.textContent = open ? 'Show less' : 'Load more';
  });
})();

// Keep floating boxes off the first screen (CSS applies this on desktop only)
(() => {
  const mark = () => document.body.classList.toggle('at-top', !!document.querySelector('.hero') && scrollY < innerHeight * .6);
  addEventListener('scroll', mark, { passive: true });
  addEventListener('DOMContentLoaded', mark);
})();
