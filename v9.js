(() => {
  const driveId = u => (String(u || '').match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/) || [])[1];
  window.guideBlock = (value, html) => {
    const id = driveId(value);
    const body = id ? `<iframe title="How-to guide PDF" src="https://drive.google.com/file/d/${id}/preview"></iframe>` : `<div class="doc-content">${html || '<p>The guide is being written.</p>'}</div>`;
    return `<div class="peek">${body}</div><p class="cut">Preview ends here</p><div class="peek-actions"><button type="button" class="button bg-[#2f5796] text-white" data-more>Learn more</button>${id ? `<a class="button button-outline" href="https://drive.google.com/uc?export=download&id=${id}">Download</a>` : ''}</div>`;
  };
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  window.showPdf = async (form, data) => {
    const box = document.createElement('div'); box.className = 'pdf';
    const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
    const link = Object.assign(document.createElement('a'), { className: 'button button-outline', textContent: 'Download', download: 'documentation.pdf', href: URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })) });
    const lock = Object.assign(document.createElement('button'), { type: 'button', className: 'button button-outline', textContent: 'Lock again', onclick: () => location.reload() });
    const bar = document.createElement('div'); bar.className = 'peek-actions'; bar.append(link, lock);
    form.replaceWith(box); box.after(bar);
    try {
      const base = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
      await script(base + 'pdf.min.js');
      pdfjsLib.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.js';
      const pdf = await pdfjsLib.getDocument({ data: bytes.slice(), isEvalSupported: false }).promise;
      for (let n = 1; n <= pdf.numPages; n++) {
        const page = await pdf.getPage(n), view = page.getViewport({ scale: 2 }), c = document.createElement('canvas');
        c.width = view.width; c.height = view.height; box.append(c);
        await page.render({ canvasContext: c.getContext('2d'), viewport: view }).promise;
      }
    } catch { box.textContent = 'The preview could not load. Please use Download.'; }
  };
  const icons = [[/buy/i, 'M6 8h12l1 12H5zM9 8a3 3 0 016 0'], [/send/i, 'M21 3L3 11l7 3 3 7z'], [/learn|guide/i, 'M4 5h6a2 2 0 012 2v13a2 2 0 00-2-2H4zM20 5h-6a2 2 0 00-2 2'], [/unlock|lock/i, 'M6 11h12v10H6zM9 11V8a3 3 0 016 0'], [/download/i, 'M12 3v12M7 10l5 5 5-5M5 21h14'], [/support/i, 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 17h.01M9.5 9.5a2.5 2.5 0 115 0c0 2-2.5 2-2.5 4'], [/doc/i, 'M6 2h9l5 5v15H6zM9 13h8M9 17h8'], [/touch|chat|talk/i, 'M4 5h16v11H9l-5 4z'], [/./, 'M5 12h14M13 6l6 6-6 6']];
  const decorate = () => {
    document.querySelectorAll('.button').forEach(b => {
      const text = b.textContent.trim();
      if (!text || b.querySelector('svg')) return;
      b.insertAdjacentHTML('afterbegin', `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons.find(i => i[0].test(text))[1]}"/></svg>`);
    });
  };
  const zoom = () => {
    const full = document.documentElement.clientWidth, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelectorAll('.latest-window').forEach(el => {
      if (still || (el.matches('.latest-window') && full > 900)) return el.style.margin = '';
      const p = el.parentElement.getBoundingClientRect(), t = Math.min(1, Math.max(0, (innerHeight - el.getBoundingClientRect().top) / (innerHeight * .65)));
      el.style.marginLeft = -p.left * t + 'px'; el.style.marginRight = -(full - p.right) * t + 'px';
      el.style.width = 'auto'; el.style.maxWidth = 'none'; el.style.borderRadius = 18 * (1 - t) + 'px';
    });
  };
  addEventListener('scroll', zoom, { passive: true }); addEventListener('resize', zoom);
  addEventListener('DOMContentLoaded', () => {
    const chat = document.querySelector('.floating-chat'), number = String(window.SITE?.whatsapp || '').replace(/\D/g, '');
    if (chat && number) { chat.href = 'https://wa.me/' + number; chat.innerHTML = '<i></i>WhatsApp'; }
    chat?.addEventListener('pointerdown', () => { chat.style.animation = 'none'; chat.offsetWidth; chat.style.animation = ''; });
    new MutationObserver(() => { decorate(); zoom(); }).observe(document.body, { childList: true, subtree: true });
    decorate();
  });
  addEventListener('click', e => {
    const b = e.target.closest('[data-more]');
    if (!b) return;
    const open = b.closest('section').classList.toggle('open');
    b.textContent = open ? 'Show less' : 'Learn more';
  });
})();

// Keep floating boxes off the first screen (CSS applies this on desktop only)
(() => {
  const mark = () => document.body.classList.toggle('at-top', !!document.querySelector('.hero') && scrollY < innerHeight * .6);
  addEventListener('scroll', mark, { passive: true });
  addEventListener('DOMContentLoaded', mark);
})();
