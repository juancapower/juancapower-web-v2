const root = document.querySelector<HTMLElement>('[data-experience-reel]');
if (root) {
  const track = root.querySelector<HTMLElement>('#experience-reel')!;
  const slides = [...track.querySelectorAll<HTMLElement>('[data-reel-slide]')];
  const thumbs = [...root.querySelectorAll<HTMLButtonElement>('[data-reel-thumb]')];
  const previews = [...root.querySelectorAll<HTMLButtonElement>('[data-offset]')];
  const previous = root.querySelector<HTMLButtonElement>('[data-reel-prev]')!;
  const next = root.querySelector<HTMLButtonElement>('[data-reel-next]')!;
  const counter = root.querySelector<HTMLElement>('[data-reel-index]')!;
  const strip = root.querySelector<HTMLElement>('.reel-thumbnails')!;
  const expand = root.querySelector<HTMLButtonElement>('.reel-expand')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let active = -1;
  let pending = false;

  function move(index: number, animate = true) {
    const target = Math.max(0, Math.min(slides.length - 1, index));
    track.scrollTo({left: slides[target].offsetLeft, behavior: animate && !reduced.matches ? 'smooth' : 'instant'});
  }

  function centerThumbnail() {
    const thumb = thumbs[active];
    strip.scrollTo({left: thumb.offsetLeft - strip.clientWidth / 2 + thumb.clientWidth / 2, behavior:'instant'});
  }

  function update() {
    pending = false;
    const index = Math.round(track.scrollLeft / track.clientWidth);
    if (index === active || !slides[index]) return;
    active = index;
    counter.textContent = String(active + 1).padStart(2, '0');
    previous.disabled = active === 0;
    next.disabled = active === slides.length - 1;
    thumbs.forEach((thumb, i) => thumb.setAttribute('aria-pressed', String(i === active)));
    centerThumbnail();
    for (const button of previews) {
      const target = (active + Number(button.dataset.offset)) % slides.length;
      const slide = slides[target];
      const photo = slide.querySelector('img')!;
      const preview = button.querySelector('img')!;
      button.dataset.target = String(target);
      button.querySelector('span')!.textContent = slide.querySelector('h3')!.textContent;
      preview.src = photo.dataset.preview!;
      preview.style.objectPosition = photo.style.objectPosition;
    }
  }

  const keys = (key: string, index: number, length: number) => {
    switch (key) {
      case 'ArrowRight': return index + 1;
      case 'ArrowLeft': return index - 1;
      case 'Home': return 0;
      case 'End': return length - 1;
    }
  };
  root.dataset.enhanced = 'true';
  root.querySelectorAll<HTMLElement>('[data-reel-controls]').forEach(el => el.hidden = false);
  previous.addEventListener('click', () => move(active - 1));
  next.addEventListener('click', () => move(active + 1));
  thumbs.forEach((thumb, i) => thumb.addEventListener('click', () => move(i)));
  previews.forEach(button => button.addEventListener('click', () => move(Number(button.dataset.target), false)));
  track.addEventListener('scroll', () => {
    if (!pending) { pending = true; requestAnimationFrame(update); }
  }, {passive:true});
  track.addEventListener('keydown', event => {
    const target = keys(event.key, active, slides.length);
    if (target === undefined) return;
    event.preventDefault();
    move(target);
  });
  update();
  window.addEventListener('resize', () => { move(active, false); centerThumbnail(); }, {passive:true});

  const dialog = document.querySelector<HTMLDialogElement>('.photo-viewer')!;
  const portraits = [...document.querySelectorAll<HTMLElement>('.stage-frame')];
  const image = dialog.querySelector('img')!;
  const status = dialog.querySelector('[role=status]')!;
  const [back, forward] = dialog.querySelectorAll<HTMLButtonElement>('.viewer-controls button');
  let collection = slides;
  let current = 0;
  function show(index: number) {
    current = (index + collection.length) % collection.length;
    const frame = collection[current];
    const source = frame.querySelector('img')!;
    image.src = source.dataset.large || source.src;
    image.alt = source.alt;
    const caption = frame.querySelector('h3')?.textContent ??
      [...frame.querySelectorAll('figcaption > *')].map(part => part.textContent).join(' · ');
    status.textContent = `${current + 1} / ${collection.length} · ${caption}`;
    if (collection === slides) move(current, false);
  }
  function open(frames: HTMLElement[], index: number) {
    collection = frames;
    show(index);
    dialog.showModal();
  }
  if (typeof dialog.showModal === 'function') {
    expand.addEventListener('click', () => open(slides, active));
    track.addEventListener('click', () => open(slides, active));
    track.addEventListener('keydown', event => {
      if (event.key === 'Enter') open(slides, active);
    });
    portraits.forEach((portrait, index) => {
      const button = portrait.querySelector('button')!;
      button.hidden = false;
      button.addEventListener('click', () => open(portraits, index));
    });
  } else expand.hidden = true;
  dialog.querySelector('.viewer-close')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  back.addEventListener('click', () => show(current - 1));
  forward.addEventListener('click', () => show(current + 1));
  dialog.addEventListener('keydown', event => {
    const target = keys(event.key, current, collection.length);
    if (target === undefined) return;
    event.preventDefault();
    show(target);
  });
  let startX = 0, startY = 0;
  image.addEventListener('touchstart', event => {
    startX = event.touches[0].clientX;
    startY = event.touches[0].clientY;
  }, {passive:true});
  image.addEventListener('touchend', event => {
    const dx = event.changedTouches[0].clientX - startX;
    const dy = event.changedTouches[0].clientY - startY;
    if (!event.touches.length && Math.abs(dx) > Math.max(50, Math.abs(dy))) show(current - Math.sign(dx));
  });
}
export {};
