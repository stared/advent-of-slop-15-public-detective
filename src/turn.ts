// Wrap both faces around one shallow arc. The strips share endpoints, so
// the edge catches light even when the centre faces away from the viewer.
export function turnSheet(hand: HTMLElement, article: HTMLElement, direction: number, reveal: () => void) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    reveal();
    return;
  }
  const front = article.cloneNode(true) as HTMLElement;
  const width = article.offsetWidth;
  const height = article.offsetHeight;
  const scroll = article.scrollTop;
  const frontPadding = getComputedStyle(article).padding;
  reveal();
  const backHeight = article.offsetHeight;
  const backPadding = getComputedStyle(article).padding;
  const leaf = document.createElement('div');
  leaf.className = 'turning';
  leaf.inert = true;
  const count = 12,
    step = width / count;
  const strips = Array.from({ length: count }, (_, i) => {
    const part = document.createElement('div');
    part.className = 'segment';
    part.style.width = step + 0.65 + 'px';
    for (const reverse of [false, true]) {
      const face = document.createElement('div');
      face.className = 'side';
      if (reverse) face.style.transform = 'rotateY(180deg)';
      const page = (reverse ? article : front).cloneNode(true) as HTMLElement;
      page.removeAttribute('autofocus');
      const offset = reverse ? count - 1 - i : i;
      page.style.cssText = `width:${width}px;height:${reverse ? backHeight : height}px;left:${-step * offset}px;position:absolute;padding:${reverse ? backPadding : frontPadding};transform:none;box-shadow:none;`;
      face.append(page);
      part.append(face);
    }
    leaf.append(part);
    return part;
  });
  hand.append(leaf);
  hand.classList.add('in-motion');
  if (scroll) for (const part of strips) part.querySelector('article')!.scrollTop = scroll;
  const start = performance.now();
  function draw(time: number) {
    const t = Math.max(0, Math.min(1, (time - start) / 570));
    const progress = t * t * (3 - 2 * t);
    const lift = Math.sin(progress * Math.PI);
    const bend = lift * (article.dataset.paper === 'photo' ? 0.57 : 0.97);
    // Integrate the tangents from the middle towards the two free edges.
    const yaw = direction * progress * Math.PI;
    leaf.style.height = height + (backHeight - height) * progress + 'px';
    leaf.style.transform = `translate(-50%,-50%) rotateZ(${direction * lift * 11}deg) rotateX(${-lift * 15}deg) scale(${1 - 0.14 * lift})`;
    for (const side of [-1, 1]) {
      let x = 0,
        z = 0;
      for (let j = 0; j < count / 2; j++) {
        const i = side === 1 ? count / 2 + j : count / 2 - 1 - j;
        const angle = yaw + (side * bend * (2 * j + 1)) / count;
        const dx = step * Math.cos(angle),
          dz = -step * Math.sin(angle);
        const part = strips[i]!;
        part.style.transform = `translate3d(${x + (side * dx) / 2}px,0,${z + (side * dz) / 2}px) rotateY(${angle}rad)`;
        part.style.setProperty('--shade', String(lift * (0.08 + 0.31 * (1 - Math.abs(Math.cos(angle))))));
        x += side * dx;
        z += side * dz;
      }
    }
    if (t < 1 && hand.closest('dialog[open]')) frame = requestAnimationFrame(draw);
    else finish();
  }
  function finish() {
    cancelAnimationFrame(frame);
    hand.classList.remove('in-motion');
    leaf.remove();
  }
  let frame = 0;
  draw(start);
  return finish;
}
