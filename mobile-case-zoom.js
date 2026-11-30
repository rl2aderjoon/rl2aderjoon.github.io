(() => {
  const mobile = matchMedia('(max-width:900px)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const grid = document.querySelector('.mi-grid');
  let entries = [];
  let pending = false;
  let flight;

  function render() {
    pending = false;
    for (const { photo, section, tile, right } of entries) {
      const top = section.getBoundingClientRect().top + photo.offsetTop;
      const progress = reduced.matches ? 1 : Math.max(0, Math.min(1, (innerHeight - top) / (innerHeight * .52)));
      const small = tile.offsetWidth / photo.offsetWidth;
      const scale = small + (1 - small) * progress;
      const offset = right ? (1 - scale) * photo.offsetWidth : 0;
      photo.style.transform = 'translateX(' + offset + 'px) scale(' + scale + ')';
    }
  }
  function schedule() {
    if (entries.length && !pending) {
      pending = true;
      requestAnimationFrame(render);
    }
  }
  function setup() {
    flight?.cancel();
    for (const {photo} of entries) photo.remove();
    entries = [];
    if (!mobile.matches) return;
    entries = [...grid.querySelectorAll('a')].map((link, index) => {
      const section = document.querySelector(link.hash);
      const tile = link.querySelector('img');
      const photo = tile.cloneNode();
      photo.className = 'mobile-case-photo';
      photo.loading = 'lazy';
      section.prepend(photo);
      return {link, tile, section, photo, right:index % 2 === 1};
    });
    render();
  }

  grid.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || reduced.matches) return;
    const entry = entries.find(({link}) => link === event.target.closest('a'));
    if (!entry) return;
    event.preventDefault();
    const from = entry.tile.getBoundingClientRect();
    flight?.cancel();
    if (location.hash !== entry.link.hash) history.pushState(null, '', entry.link.hash);
    entry.section.scrollIntoView({behavior:'instant',block:'start'});
    const heading = entry.section.querySelector('h2');
    heading.tabIndex = -1;
    heading.focus({preventScroll:true});
    render();
    const to = entry.photo.getBoundingClientRect();
    const startScale = from.width / to.width;
    flight = entry.photo.animate([
      {transform:'translate(' + (from.left-to.left) + 'px,' + (from.top-to.top) + 'px) scale(' + startScale + ')', height:(from.height/startScale) + 'px'},
      {transform:'none',height:to.height + 'px'}
    ], {duration:490,easing:'cubic-bezier(.22,.75,.2,1)'});
  });
  mobile.addEventListener('change', setup);
  reduced.addEventListener('change', () => { flight?.cancel(); schedule(); });
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  setup();
})();
