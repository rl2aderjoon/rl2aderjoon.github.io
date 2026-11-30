(() => {
  const intro = document.querySelector('.mobile-work-grid');
  const mobile = matchMedia('(max-width:900px)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const cover = intro.querySelector('.mi-cover');
  const work = intro.querySelector('.mi-work');
  const cards = [...work.querySelectorAll('a')];
  const button = intro.querySelector('button');
  const pin = intro.querySelector('.mi-pin');
  const clamp = value => Math.max(0, Math.min(1, value));
  function render() {
    if (intro.hidden) return;
    const distance = intro.offsetHeight - pin.offsetHeight;
    const progress = clamp(-intro.getBoundingClientRect().top / Math.max(1, distance * .82));
    const fade = clamp(progress * 5);
    cover.style.opacity = 1 - fade;
    cover.style.visibility = fade === 1 ? 'hidden' : 'visible';
    cover.style.transform = reduced.matches ? '' : 'scale(' + (1 - fade * .07) + ')';
    work.style.opacity = fade;
    work.inert = !fade;
    cards.forEach((card, index) => {
      const amount = clamp((progress - .12 - index * .175) / .25);
      card.style.opacity = amount;
      card.style.transform = reduced.matches ? '' : 'scale(' + (.83 + amount * .17) + ')';
      card.inert = amount < .5;
    });
    button.textContent = progress >= .99 ? '첫 프로젝트 보기 ↓' : '대표 작업 보기 ↓';
  }
  function resize() {
    intro.hidden = !mobile.matches;
    render();
  }
  button.addEventListener('click', () => {
    const top = intro.getBoundingClientRect().top + scrollY;
    const end = top + (intro.offsetHeight - pin.offsetHeight) * .82;
    window.scrollTo({ top: scrollY >= end - 2 ? top + intro.offsetHeight : Math.ceil(end), behavior: reduced.matches ? 'instant' : 'smooth' });
  });
  mobile.addEventListener('change', resize);
  window.addEventListener('resize', resize);
  window.addEventListener('scroll', render, {passive:true});
  resize();
})();
