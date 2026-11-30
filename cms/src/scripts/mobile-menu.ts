// Keep the native details menu accessible as a full-screen mobile panel.
const menu = document.querySelector<HTMLDetailsElement>('.mobile-menu');
const toggle = menu?.querySelector('summary');
menu?.addEventListener('toggle', () => {
  toggle?.setAttribute('aria-expanded', String(menu.open));
  toggle?.setAttribute('aria-label', menu.open ? 'Close navigation' : 'Open navigation');
});
menu?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => { menu.open = false; }));
document.addEventListener('keydown', event => {
  if (!menu?.open) return;
  if (event.key === 'Escape') { menu.open = false; toggle?.focus(); }
  if (event.key === 'Tab') {
    const controls = [document.querySelector<HTMLAnchorElement>('.header .brand'), toggle, ...menu.querySelectorAll<HTMLAnchorElement>('nav a')].filter((item): item is HTMLElement => item instanceof HTMLElement);
    const first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }
});
window.matchMedia('(max-width:800px)').addEventListener('change', event => { if (!event.matches && menu) menu.open = false; });
