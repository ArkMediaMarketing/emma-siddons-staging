const track = document.querySelector<HTMLElement>('.about-brief .reviews__track');
if (track) {
  const slider = track.closest<HTMLElement>('.reviews__slider')!;
  const prev = slider.querySelector<HTMLButtonElement>('.reviews__arrow--prev')!;
  const next = slider.querySelector<HTMLButtonElement>('.reviews__arrow--next')!;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false, manual = false, dragging = false, startX = 0, startScroll = 0;
  const step = () => (track.querySelector<HTMLElement>('.review')?.getBoundingClientRect().width || track.clientWidth) + 18;
  const maximum = () => Math.max(0, track.scrollWidth - track.clientWidth);
  const update = () => { prev.disabled = track.scrollLeft <= 2; next.disabled = track.scrollLeft >= maximum() - 2; };
  const move = (direction: number) => {
    manual = true;
    track.scrollTo({left: Math.max(0, Math.min(maximum(), track.scrollLeft + direction * step())), behavior: motion.matches ? 'instant' : 'smooth'});
  };
  prev.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  track.addEventListener('scroll', update, {passive: true});
  new ResizeObserver(update).observe(track);
  track.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); move(event.key === 'ArrowLeft' ? -1 : 1); }
  });
  track.addEventListener('pointerdown', event => {
    manual = true;
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    dragging = true; startX = event.clientX; startScroll = track.scrollLeft;
    track.setPointerCapture(event.pointerId); track.classList.add('is-dragging'); event.preventDefault();
  });
  track.addEventListener('pointermove', event => { if (dragging) track.scrollLeft = startScroll - (event.clientX - startX); });
  const finish = () => {
    if (!dragging) return;
    dragging = false; track.classList.remove('is-dragging');
    track.scrollTo({left: Math.min(maximum(), Math.round(track.scrollLeft / step()) * step()), behavior: motion.matches ? 'instant' : 'smooth'});
  };
  track.addEventListener('pointerup', finish);
  track.addEventListener('pointercancel', finish);
  track.addEventListener('lostpointercapture', finish);
  track.setAttribute('aria-description', 'Use the arrow buttons, Left and Right keys, or drag to explore client reviews.');
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; }, {threshold: .1}).observe(track);
  window.setInterval(() => {
    if (!visible || manual || document.hidden || motion.matches || slider.matches(':hover, :focus-within')) return;
    track.scrollTo({left: track.scrollLeft >= maximum() - 2 ? 0 : Math.min(maximum(), track.scrollLeft + step()), behavior: 'smooth'});
  }, 4000);
  update();
}
