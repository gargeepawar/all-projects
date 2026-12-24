/* WhatsApp link from a phone number with country code, or a username. Empty when not set or not valid. */
window.waLink = v => {
  v = String(v || '').trim().replace(/^@/, '');
  if (/^[+\d\s()-]+$/.test(v)) { const n = v.replace(/\D/g, '').replace(/^00/, ''); return n.length > 7 ? 'https://wa.me/' + n : ''; }
  return /^[\w.]+$/.test(v) ? 'https://wa.me/' + v : '';
};
(() => {
  const driveId = u => (String(u || '').match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/) || [])[1];
  /* Guide and documentation. A sheet cell can hold: an HTML file name (docs/my-theme.html), HTML code, text with "## Heading", or a Drive PDF link.
     Every heading becomes a topic. */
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
    all('figure.dg').forEach(x => x.remove());   // diagrams are shown on the full page only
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
        if (!/^(alt|title|colspan|rowspan|start|controls|allowfullscreen|viewBox|d|fill|stroke|stroke-width|cx|cy|r|x|y|x1|x2|y1|y2|rx|ry|points|transform)$/.test(name)) x.removeAttribute(name);
      });
      if (x.matches('a[href^="http"]')) { x.target = '_blank'; x.rel = 'noopener'; }
      if (x.matches('img,iframe')) x.setAttribute('loading', 'lazy');
    });
    all('table').forEach(x => { x.tabIndex = 0; });
    const level = ['h1', 'h2', 'h3', 'h4'].find(h => all(h).length > 1) || ['h2', 'h1', 'h3'].find(h => all(h).length) || 'h2';
    const heads = all(level).filter(h => squash(h.textContent)), out = [];
    const cut = (from, to, title) => {
      const range = doc.createRange(), box = doc.createElement('div');
      from ? range.setStartAfter(from) : range.setStart(root, 0);
      to ? range.setEndBefore(to) : range.setEnd(root, root.childNodes.length);
      box.append(range.cloneContents());
      const first = box.querySelector('h1,h2,h3,h4,h5,h6');
      if (!title && first) { title = squash(first.textContent); first.remove(); }
      box.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach(h => squash(h.textContent) ? swap(h, 'h3') : h.remove());
      box.querySelectorAll('a:not([href])').forEach(a => a.replaceWith(...a.childNodes));
      const copy = box.cloneNode(true); copy.querySelectorAll('*').forEach(x => x.append(' '));
      const text = squash(copy.textContent);
      if (title || text || box.querySelector('img,iframe,video')) out.push({ title, text, html: box.innerHTML });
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
  /* A short preview of the guide or documentation, with Load more below it. */
  window.previewBlock = (d, name) => {
    let size = 0;
    const list = d.url ? d.topics.filter(t => { const show = size < 1500; size += t.text.length; return show; }) : d.topics;
    const html = list.map(t => (t.title ? `<h3>${esc(t.title)}</h3>` : '') + t.html).join('');
    if (!d.id && !html) return `<div class="doc-content">${d.failed ? missing : `<p>The ${name} is being written.</p>`}</div>`;
    const body = d.id ? `<iframe title="PDF preview: ${name}" src="https://drive.google.com/file/d/${d.id}/preview"></iframe>` : `<div class="doc-content">${html}</div>`;
    return `<div class="peek">${body}</div><p class="cut">Preview ends here</p><div class="peek-actions">${more(d)}${d.id ? `<a class="button button-outline" href="https://drive.google.com/uc?export=download&id=${d.id}">Download</a>` : ''}</div>`;
  };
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

/* Tall pictures scroll at one calm speed: on hover with a mouse, by themselves while in view on touch screens. */
(() => {
  const SPEED = 170;   // pixels per second for a large picture; smaller pictures move slower
  const boxes = '.product-image,.latest-image,.slide', touch = matchMedia('(hover:none)').matches;
  const eye = touch && 'IntersectionObserver' in window ? new IntersectionObserver(list => list.forEach(x => x.target.classList.toggle('auto', x.intersectionRatio >= .6)), { threshold: [0, .6] }) : null;
  const set = img => {
    const box = img.closest(boxes);
    if (!box) return;
    const speed = Math.min(SPEED, Math.max(55, box.clientHeight * .4));
    img.style.setProperty('--scroll', Math.min(60, Math.max(4, (img.offsetHeight - box.clientHeight) / speed)).toFixed(1) + 's');
    eye?.observe(box);
  };
  document.addEventListener('load', e => { if (e.target.tagName === 'IMG') set(e.target); }, true);
  let wait; addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => document.querySelectorAll(boxes.replace(/,|$/g, ' img$&')).forEach(set), 200); });
})();

// Keep floating boxes off the first screen (CSS applies this on desktop only)
(() => {
  const mark = () => document.body.classList.toggle('at-top', !!document.querySelector('.hero') && scrollY < innerHeight * .6);
  addEventListener('scroll', mark, { passive: true });
  addEventListener('DOMContentLoaded', mark);
})();
