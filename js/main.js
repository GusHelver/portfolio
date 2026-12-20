// Resolve alternate URLs against the site's actual host and installation path.
if (location.protocol === 'https:' || location.protocol === 'http:') {
  document.querySelectorAll('link[rel="alternate"][hreflang]').forEach(link => {
    link.setAttribute('href', link.href);
  });
}

const danish = document.documentElement.lang === 'da';
const labels = danish
  ? { show: 'Vis ', view: 'Se projekt – ', of: ' af ', play: 'Afspil film', pause: 'Sæt filmen på pause' }
  : { show: 'Show ', view: 'View case for ', of: ' of ', play: 'Play film', pause: 'Pause film' };

// Keep the section when changing language from a deep link.
function syncLanguageLinks() {
  const section = ['#work', '#about', '#contact'].includes(location.hash) ? location.hash : '';
  document.querySelectorAll('.languages a').forEach(link => { link.hash = section; });
}
syncLanguageLinks();
window.addEventListener('hashchange', syncLanguageLinks);

const menu = document.querySelector('.menu');
const nav = document.querySelector('#navlinks');
const header = document.querySelector('.nav');

header.classList.add('enhanced');
// Reserve room for the actual header, including larger text.
if ('ResizeObserver' in window) {
  const sizeObserver = new ResizeObserver(() => {
    document.documentElement.style.setProperty('--offset', (header.offsetHeight + 36) + 'px');
  });
  sizeObserver.observe(header);
}
const mobile = matchMedia('(max-width: 760px)');
mobile.onchange = () => setMenu(false);

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}

menu.onclick = () => setMenu(!nav.classList.contains('open'));
nav.onclick = () => setMenu(false);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
for (const type of ['click', 'focusin']) {
  document.addEventListener(type, event => {
    if (!header.contains(event.target)) setMenu(false);
  });
}

// A keyboard jump above the viewport can otherwise land behind the glass.
document.addEventListener('focusin', event => {
  const target = event.target;
  if (header.contains(target) || target.matches('.skip, main')) return;
  if (target.getBoundingClientRect().top < header.getBoundingClientRect().bottom + 10) {
    target.scrollIntoView({block: 'center', behavior: 'instant'});
  }
});

const showcase = document.querySelector('.showcase');
if (showcase) {
  const links = [...nav.querySelectorAll(':scope > a')];
  function markSection() {
    const bottom = window.scrollY + innerHeight >= document.body.scrollHeight - 2;
    const active = bottom ? links.at(-1) : links.filter(link =>
      document.querySelector(link.hash).getBoundingClientRect().top <= header.offsetHeight + 48
    ).at(-1);
    for (const link of links) {
      if (link === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  window.addEventListener('scroll', markSection, { passive: true });
  window.addEventListener('resize', markSection);
  markSection();

  const stage = showcase.querySelector('.stage');
  const cards = [...stage.querySelectorAll('a')];
  const view = document.querySelector('#view-case');
  const title = document.querySelector('#project-title');
  let current = 0;

  function show(index) {
    const count = cards.length;
    current = (index + count) % count;
    cards.forEach((card, i) => {
      const offset = (i - current + count) % count;
      const state = ['active', 'after', 'back', 'before'][offset];
      card.className = 'project-card ' + state;
      card.hidden = state === 'back';
      card.setAttribute('aria-label', (offset ? labels.show : labels.view) + card.dataset.title);
      if (offset) card.setAttribute('role', 'button');
      else card.removeAttribute('role');
    });
    const card = cards[current];
    title.textContent = card.dataset.title;
    title.href = view.href = card.href;
    view.setAttribute('aria-label', labels.view + card.dataset.title);
    document.querySelector('#project-role').textContent = card.dataset.role;
    document.querySelector('#counter').textContent = (current + 1) + labels.of + count;
  }

  stage.classList.add('ready');
  view.hidden = false;
  showcase.querySelector('.showcase-controls').hidden = false;
  show(0);
  document.querySelector('#prev').onclick = () => show(current - 1);
  document.querySelector('#next').onclick = () => show(current + 1);
  cards.forEach((card, index) => {
    card.onclick = event => {
      if (index !== current) {
        event.preventDefault();
        show(index);
      }
    };
    card.onkeydown = event => {
      if (event.key === ' ' && index !== current) {
        event.preventDefault();
        show(index);
      }
    };
  });
  showcase.onkeydown = event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const moveFocus = stage.contains(event.target);
    show(current + (event.key === 'ArrowRight' ? 1 : -1));
    if (moveFocus) cards[current].focus();
  };

  let start;
  stage.ontouchstart = event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  };
  stage.ontouchend = event => {
    if (!start) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(end.clientY - start.clientY)) {
      if (event.cancelable) event.preventDefault();
      show(current + (dx < 0 ? 1 : -1));
    }
  };
}

if (!showcase) {
  const work = nav.querySelector('a');
  const contact = nav.querySelector('.contact-link');
  function markCaseSection() {
    const atEnd = window.scrollY + innerHeight >= document.body.scrollHeight - 2;
    work.setAttribute('aria-current', String(!atEnd));
    contact.setAttribute('aria-current', atEnd ? 'location' : 'false');
  }
  window.addEventListener('scroll', markCaseSection, {passive: true});
  markCaseSection();
}

const film = document.querySelector('#film');
if (film) {
  const description = document.querySelector('.film details');
  description.addEventListener('keydown', event => {
    if (event.key === 'Escape' && description.open) {
      description.open = false;
      description.querySelector('summary').focus();
    }
  });
  const toggle = document.querySelector('#film-toggle');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function updateLabel() {
    toggle.textContent = film.paused ? labels.play : labels.pause;
  }
  function playFilm() {
    if (!film.src) film.src = film.dataset.src;
    film.play().catch(updateLabel);
  }
  film.onplay = film.onpause = updateLabel;
  film.onerror = () => {
    toggle.hidden = true;
    film.hidden = true;
    document.querySelector('#fallback').hidden = false;
  };
  toggle.onclick = () => film.paused ? playFilm() : film.pause();
  toggle.hidden = false;
  updateLabel();
  if (!reduced.matches && !navigator.connection?.saveData) playFilm();
  reduced.onchange = () => {
    if (reduced.matches) film.pause();
  };
}
