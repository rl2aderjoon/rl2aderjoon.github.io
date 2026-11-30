(() => {
  const mobile = matchMedia('(max-width:900px)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const original = document.querySelector('.mobile-work-grid');
  const articles = [...original.querySelectorAll('a')].map(link => document.querySelector(link.hash));
  const scenes = [];
  let scheduled = false;
  const clamp = value => Math.max(0, Math.min(1, value));

  function undock(scene) {
    if (!scene.space?.isConnected) return;
    scene.page.classList.remove('page-docked');
    scene.wrap.classList.remove('card-docked');
    scene.space.remove();
  }

  function dock(scene, target, width, height) {
    const {page, wrap} = scene;
    // Reserve the original article footprint before taking it out of flow.
    if (!scene.space.isConnected) page.before(scene.space);
    scene.space.style.height = height + 'px';
    const scale = target.width / width;
    const crop = height - target.height / scale;
    page.style.setProperty('--dock-width', width + 'px');
    page.style.setProperty('--dock-left', target.left + 'px');
    page.style.setProperty('--dock-top', (target.top - crop) + 'px');
    page.style.setProperty('--return-origin', crop + 'px');
    page.style.setProperty('--return-transform', 'scale(' + scale + ')');
    page.style.setProperty('--return-opacity', '1');
    wrap.style.setProperty('--return-grid', '1');
    page.classList.add('page-docked');
    wrap.classList.add('card-docked');
  }

  // Keep the actual article in flow. Its last visible screen scales into the
  // card, so reversing the scroll restores the same nodes and reading position.
  function returnPage(scene, top, progress, nextAmount) {
    const {page, wrap, slot} = scene;
    if (!page) return;
    if (top >= 0 || wrap.getBoundingClientRect().bottom < 0) {
      undock(scene);
      page.classList.remove('page-returning');
      wrap.classList.remove('return-visible');
      return;
    }
    wrap.classList.add('return-visible');
    page.classList.add('page-returning');
    const fraction = clamp(progress / .34);
    const q = reduced.matches ? Number(fraction >= .5) : fraction * fraction * (3 - 2 * fraction);
    const target = slot.getBoundingClientRect();
    if (q === 1) {
      dock(scene, target, wrap.clientWidth, page.offsetHeight);
      return;
    }
    undock(scene);
    const screen = -parseFloat(getComputedStyle(wrap).marginTop);
    const height = page.offsetHeight;
    const width = page.offsetWidth;
    const finalScale = target.width / width;
    const scale = 1 + (finalScale - 1) * q;
    const left = wrap.getBoundingClientRect().left;
    const x = (target.left - left) * q;
    // Keep the bottom of the reading viewport as the crop moves into the card.
    const cropShift = (screen - target.height / finalScale) * q;
    const y = target.top * q - top - cropShift;
    page.style.setProperty('--return-origin', (height - screen + cropShift) + 'px');
    page.style.setProperty('--return-transform', 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')');
    page.style.setProperty('--return-opacity', 1 - nextAmount);
    wrap.style.setProperty('--return-grid', q);
  }

  function render() {
    scheduled = false;
    for (const [index, scene] of scenes.entries()) {
      const {wrap, nav, grid, cards} = scene;
      const rect = wrap.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > innerHeight) {
        if (scene.page?.classList.contains('page-returning')) returnPage(scene, rect.top, 0, 0);
        continue;
      }
      const progress = clamp((8 - rect.top) / Math.max(1, wrap.offsetHeight - nav.offsetHeight));
      const active = index;
      const fraction = clamp((progress - (index ? .55 : .18)) / (index ? .42 : .78));
      const amount = reduced.matches ? Number(fraction >= .8) : fraction * fraction * (3 - 2 * fraction);
      returnPage(scene, rect.top, progress, amount);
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
      for (const scene of scenes) {
        undock(scene);
        const {wrap, nav, cards, page} = scene;
        page?.classList.remove('page-returning');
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
      const page = articles[index - 1];
      const slot = page ? cards[index - 1].querySelector('img') : null;
      if (page) {
        wrap.classList.add('page-return');
        slot.classList.add('return-slot');
      }
      const space = page ? document.createElement('div') : null;
      scenes.push({wrap, nav, grid, cards, page, slot, space});
      nav.addEventListener('click', navigate);
    });
    render();
  }
  const layoutObserver = new ResizeObserver(schedule);
  articles.forEach(article => layoutObserver.observe(article));
  mobile.addEventListener('change', setup);
  reduced.addEventListener('change', schedule);
  window.addEventListener('resize', schedule);
  window.addEventListener('scroll', schedule, {passive:true});
  setup();
})();
