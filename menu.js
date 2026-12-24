/* Adds the hamburger button to the header and opens the side menu. */
(() => {
  const bar = document.querySelector('.header-inner');
  if (!bar || !window.HTMLDialogElement) return;
  const page = location.pathname.split('/').pop() || 'index.html';
  const links = [['Home', 'index.html'], ['Projects', 'index.html#work'], ['About', 'index.html#about'], ['Support', 'support.html']];
  const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  bar.insertAdjacentHTML('beforeend', `<button class="menu-btn" type="button" aria-label="Open menu" aria-haspopup="dialog">${icon('M4 7h16M4 12h16M4 17h16')}</button>`);
  document.body.insertAdjacentHTML('beforeend', `<dialog class="menu" aria-label="Menu"><div class="menu-top"><span>Gargee Pawar<i>.</i></span><button type="button" aria-label="Close menu">${icon('M6 6l12 12M18 6L6 18')}</button></div><nav aria-label="Menu">${links.map(([t, u]) => `<a href="${u}"${u === page ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav><a class="menu-talk" href="index.html#contact">Let's talk</a></dialog>`);
  const menu = document.querySelector('.menu'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const close = () => {
    if (!menu.open || menu.classList.contains('closing')) return;
    const end = () => { menu.classList.remove('closing'); menu.close(); };
    if (calm.matches) return end();
    menu.classList.add('closing'); setTimeout(end, 220);
  };
  bar.querySelector('.menu-btn').addEventListener('click', () => menu.showModal());
  menu.addEventListener('cancel', e => { e.preventDefault(); close(); });
  menu.addEventListener('click', e => { if (e.target === menu || e.target.closest('button')) close(); else if (e.target.closest('a')) menu.close(); });
  matchMedia('(min-width:761px)').addEventListener('change', e => { if (e.matches && menu.open) menu.close(); });
})();
