// Deep-link support: #history, #hotels, etc. jump straight to that section.
// Captured and stripped from the URL immediately (before the browser gets a
// chance to native-scroll to the fragment, which fights our own transform-
// based positioning) — the rest of the page then reads initialHashId instead
// of window.location.hash.
const initialHashId = window.location.hash.slice(1);
if (initialHashId) {
  history.replaceState(null, '', window.location.pathname + window.location.search);
}

// ============ LOADER ============
window.addEventListener('load', () => {
  setTimeout(() => {
    document.getElementById('loader').classList.add('hidden');

    const targetIdx = [...sections].findIndex((s) => s.id === initialHashId);

    if (targetIdx > 0) {
      currentIdx = targetIdx;
      wrapper.style.transform = `translateY(-${targetIdx * 100}%)`;
      sections[0].classList.remove('active');
      sections[targetIdx].classList.add('active');
      dots.forEach((d, i) => {
        const active = i === targetIdx;
        d.classList.toggle('active', active);
        d.setAttribute('aria-current', active ? 'true' : 'false');
      });
      topNavLinks.forEach((link, i) => {
        const active = i === targetIdx;
        link.classList.toggle('active', active);
        link.setAttribute('aria-current', active ? 'true' : 'false');
      });
      topNav.classList.add('hidden');
    } else {
      // Trigger initial hero animation
      document.querySelector('.section.active').classList.remove('active');
      setTimeout(() => {
        sections[0].classList.add('active');
      }, 100);
    }
  }, 2800);
});

// ============ FULL-PAGE SCROLL ============
const sections = document.querySelectorAll('.section');
const wrapper = document.getElementById('sections-wrapper');
const dots = document.querySelectorAll('.nav-dot');
// Only the in-page scroll buttons carry data-idx; the plain "მდებარეობა"
// link to მდებარეობა/მდებარეობა.html is excluded so it isn't wired into goToSection.
const topNavLinks = document.querySelectorAll('.top-nav-link[data-idx]');
const topNav = document.getElementById('top-nav');
let currentIdx = 0;
let isAnimating = false;

function goToSection(idx) {
  if (isAnimating || idx < 0 || idx >= sections.length || idx === currentIdx) return;
  isAnimating = true;

  // fade-out current
  sections[currentIdx].classList.remove('active');
  sections[currentIdx].classList.add('exiting');

  // scroll wrapper (percentage of its own height, so it always matches
  // the actual rendered section height even where 100vh != 100dvh, e.g.
  // on mobile browsers with a collapsing address bar)
  wrapper.style.transform = `translateY(-${idx * 100}%)`;

  // update dots and top nav
  dots.forEach((d, i) => {
    const active = i === idx;
    d.classList.toggle('active', active);
    d.setAttribute('aria-current', active ? 'true' : 'false');
  });
  topNavLinks.forEach((link, i) => {
    const active = i === idx;
    link.classList.toggle('active', active);
    link.setAttribute('aria-current', active ? 'true' : 'false');
  });
  topNav.classList.toggle('hidden', idx !== 0);

  setTimeout(() => {
    sections[currentIdx].classList.remove('exiting');
    currentIdx = idx;
    sections[currentIdx].classList.add('active');
  }, 600);

  setTimeout(() => {
    isAnimating = false;
  }, 1300);
}

// Wheel event
let wheelTimeout = null;
window.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (isAnimating || wheelTimeout) return;
  // Only arm the debounce when a navigation actually fires, otherwise
  // small trackpad deltas below the threshold would block real scrolls
  // for 900ms without ever moving to a section.
  if (e.deltaY > 30) {
    wheelTimeout = setTimeout(() => { wheelTimeout = null; }, 900);
    goToSection(currentIdx + 1);
  } else if (e.deltaY < -30) {
    wheelTimeout = setTimeout(() => { wheelTimeout = null; }, 900);
    goToSection(currentIdx - 1);
  }
}, { passive: false });

// Keyboard
window.addEventListener('keydown', (e) => {
  if (['ArrowDown', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); goToSection(currentIdx + 1); }
  else if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); goToSection(currentIdx - 1); }
  else if (e.key === 'Home') goToSection(0);
  else if (e.key === 'End') goToSection(sections.length - 1);
});

// Touch
let touchStartY = 0;
window.addEventListener('touchstart', (e) => { touchStartY = e.touches[0].clientY; });
window.addEventListener('touchend', (e) => {
  const dy = touchStartY - e.changedTouches[0].clientY;
  if (Math.abs(dy) < 50) return;
  if (dy > 0) goToSection(currentIdx + 1);
  else goToSection(currentIdx - 1);
});

// Dot navigation
dots.forEach((d, i) => d.addEventListener('click', () => goToSection(i)));

// Top nav navigation
topNavLinks.forEach((link, i) => link.addEventListener('click', () => {
  goToSection(i);
  topNav.classList.remove('nav-open');
}));
document.querySelector('.top-nav-brand').addEventListener('click', () => goToSection(0));

// Scroll hint click
document.querySelector('.scroll-hint').addEventListener('click', () => goToSection(1));

// Mobile nav toggle (menu holds the "მდებარეობა" link to its own page)
const navToggle = document.querySelector('.nav-toggle');
navToggle.addEventListener('click', () => {
  const open = topNav.classList.toggle('nav-open');
  navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
});

// Parallax mouse effect on hero
const parallaxLayer = document.querySelector('.parallax-layer');
document.getElementById('hero').addEventListener('mousemove', (e) => {
  if (currentIdx !== 0) return;
  const x = (e.clientX / window.innerWidth - 0.5) * 20;
  const y = (e.clientY / window.innerHeight - 0.5) * 20;
  parallaxLayer.style.transform = `translate(${x}px, ${y}px)`;
});
