(() => {
  const mobile = matchMedia('(max-width:900px)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const original = document.querySelector('.mobile-work-grid');
  const articles = [...original.querySelectorAll('a')].map(link => document.querySelector(link.hash));
  const scenes = [];
  let scheduled = false;
  const clamp = value => Math.max(0, Math.min(1, value));

  function render() {
    scheduled = false;
    for (const [index, scene] of scenes.entries()) {
      const {wrap, nav, grid, cards} = scene;
      const rect = wrap.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > innerHeight) continue;
      const progress = clamp((8 - rect.top) / Math.max(1, wrap.offsetHeight - nav.offsetHeight));
      const returning = index > 0 && progress < .32;
      const active = returning ? index - 1 : index;
      const fraction = returning ? 1 - clamp(progress / .32) : clamp((progress - (index ? .55 : .18)) / (index ? .42 : .78));
      const amount = reduced.matches ? Number(fraction >= .8) : fraction * fraction * (3 - 2 * fraction);
      cards.forEach((card, i) => {
        const selected = i === active;
        card.style.opacity = selected ? 1 : 1 - amount;
        card.inert = !selected && amount > .9;
        card.style.zIndex = selected ? 1 : 0;
        if (selected) {
          const scale = 1 + (grid.clientWidth / card.offsetWidth - 1) * amount;
          card.style.transform = 'translate(' + (-card.offsetLeft * amount) + 'px,' + (-card.offsetTop * amount) + 'px) scale(' + scale + ')';
          card.querySelector('b').style.transform = 'scale(' + (1 / scale) + ')';
        } else {
          card.style.transform = '';
          card.querySelector('b').style.transform = '';
        }
      });
    }
  }

  function schedule() {
    if (!scheduled && scenes.length) {
      scheduled = true;
      requestAnimationFrame(render);
    }
  }

  function navigate(event) {
    const link = event.target.closest('a');
    if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || reduced.matches) return;
    const index = articles.findIndex(article => '#' + article.id === link.hash);
    if (index < 0) return;
    event.preventDefault();
    const {wrap, nav} = scenes[index];
    const start = wrap.getBoundingClientRect().top + scrollY - 8;
    const travel = wrap.offsetHeight - nav.offsetHeight;
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    window.scrollTo({top:start + travel * (index ? .46 : .1),behavior:'instant'});
    render();
    const heading = articles[index].querySelector('h2');
    heading.tabIndex = -1;
    heading.focus({preventScroll:true});
    window.scrollTo({top:start + travel + nav.offsetHeight * .4,behavior:'smooth'});
  }

  function setup() {
    if (scenes.length) {
      scenes[0].wrap.before(original);
      for (const {wrap, nav, cards} of scenes) {
        nav.removeEventListener('click', navigate);
        for (const card of cards) {
          card.removeAttribute('style');
          card.inert = false;
          card.querySelector('b').removeAttribute('style');
        }
        wrap.remove();
      }
      scenes.length = 0;
    }
    if (!mobile.matches) return;
    articles.forEach((article, index) => {
      const nav = index ? original.cloneNode(true) : original;
      const heading = nav.querySelector('h2');
      if (index) {
        heading.removeAttribute('id');
        nav.removeAttribute('aria-labelledby');
        nav.setAttribute('aria-label', '대표 작업');
      }
      const wrap = document.createElement('div');
      wrap.className = 'case-transition';
      (index ? article : original).before(wrap);
      wrap.append(nav);
      const grid = nav.querySelector('.mi-grid');
      const cards = [...grid.querySelectorAll('a')];
      scenes.push({wrap, nav, grid, cards});
      nav.addEventListener('click', navigate);
    });
    render();
  }
  mobile.addEventListener('change', setup);
  reduced.addEventListener('change', schedule);
  window.addEventListener('resize', schedule);
  window.addEventListener('scroll', schedule, {passive:true});
  setup();
})();
