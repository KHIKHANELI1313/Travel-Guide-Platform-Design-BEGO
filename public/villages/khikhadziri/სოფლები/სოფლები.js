// ============ MOBILE NAV TOGGLE ============
const topNav = document.getElementById('top-nav');
const navToggle = document.querySelector('.nav-toggle');
navToggle.addEventListener('click', () => {
  const open = topNav.classList.toggle('nav-open');
  navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
});

// ============ SCROLL-TRIGGERED REVEAL ============
const revealTargets = document.querySelectorAll('.fade-item, .village-block');

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('in-view');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });

revealTargets.forEach((el) => revealObserver.observe(el));
