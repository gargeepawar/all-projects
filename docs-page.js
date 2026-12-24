/* Search for the guide and documentation pages. Every heading is a topic; the first six are the quick suggestions. */
(() => {
  const input = document.querySelector('.find input'), panel = document.querySelector('.find-panel'), main = document.querySelector('main');
  if (!input || !panel || !main) return;
  const esc = v => String(v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const squash = v => v.replace(/\s+/g, ' ').trim();
  const heads = [...main.querySelectorAll('h3,h4')];
  const topics = heads.map((h, i) => {
    const range = document.createRange(); range.setStartAfter(h);
    heads[i + 1] ? range.setEndBefore(heads[i + 1]) : range.setEnd(main, main.childNodes.length);
    const box = document.createElement('div'); box.append(range.cloneContents());
    box.querySelectorAll('.dg').forEach(x => x.remove());
    box.querySelectorAll('*').forEach(x => x.append(' '));
    return { h, title: squash(h.textContent).replace(/^\d+\.\s*/, ''), text: squash(box.textContent) };
  });
  const other = document.querySelector('.cover .top a:not([aria-current])[href$=".html"]:not([href*="support"])');
  let shown = [];
  const render = () => {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) {
      shown = topics.filter(t => t.h.tagName === 'H3').slice(0, 6);
      panel.innerHTML = '<p class="find-note" role="status">Quick suggestions</p>' + shown.map((t, i) => `<button type="button" data-i="${i}">${esc(t.title)}</button>`).join('');
      return;
    }
    const score = t => { const a = t.title.toLowerCase(), b = t.text.toLowerCase(); return words.every(w => a.includes(w) || b.includes(w)) ? 1 + 5 * words.filter(w => a.includes(w)).length : 0; };
    const hits = topics.map(t => ({ t, s: score(t) })).filter(x => x.s).sort((a, b) => b.s - a.s);
    shown = hits.slice(0, 8).map(x => x.t);
    const re = new RegExp('(' + words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi');
    const mark = s => s.split(re).map((x, n) => n % 2 ? `<mark>${esc(x)}</mark>` : esc(x)).join('');
    const part = s => { const at = Math.max(0, s.search(re)), from = at < 40 ? 0 : s.indexOf(' ', at - 35) + 1; return (from ? '… ' : '') + s.slice(from, from + 110) + (s.length > from + 110 ? ' …' : ''); };
    const none = `No results. Try another word${other ? `, or look in the <a href="${esc(other.getAttribute('href'))}">${esc(other.textContent)}</a>` : ''}.`;
    panel.innerHTML = `<p class="find-note" role="status">${hits.length ? hits.length + (hits.length === 1 ? ' result' : ' results') : none}</p>` + shown.map((t, i) => `<button type="button" data-i="${i}">${mark(t.title)}<span>${mark(part(t.text))}</span></button>`).join('');
  };
  const show = open => { if (open) render(); panel.hidden = !open; };
  const go = t => {
    show(false); input.blur();
    t.h.tabIndex = -1; t.h.focus({ preventScroll: true }); t.h.scrollIntoView();
    t.h.classList.remove('find-hit'); t.h.offsetWidth; t.h.classList.add('find-hit');
  };
  input.addEventListener('focus', () => show(true));
  input.addEventListener('click', () => show(true));
  input.addEventListener('input', () => show(true));
  panel.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) go(shown[b.dataset.i]); });
  document.querySelector('.find').addEventListener('keydown', e => {
    const list = [...panel.querySelectorAll('button')], at = list.indexOf(document.activeElement);
    if (e.key === 'Escape') { input.focus(); show(false); }
    else if (e.key === 'Enter' && e.target === input) { e.preventDefault(); if (input.value.trim() && shown[0]) go(shown[0]); }
    else if (e.key === 'ArrowDown' && list.length) { e.preventDefault(); list[Math.min(at + 1, list.length - 1)].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); at > 0 ? list[at - 1].focus() : input.focus(); }
  });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.find')) show(false); });
  document.addEventListener('focusin', e => { if (!e.target.closest('.find')) show(false); });
})();
document.querySelectorAll('[data-year]').forEach(e => { e.textContent = new Date().getFullYear(); });
