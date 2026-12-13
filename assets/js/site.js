import { initNavigation } from './navigation.js?v=20261213.2';
import { initPlaces } from './places.js?v=20261213';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function initPortrait() {
  const portrait = document.querySelector('.hero-portrait img');
  function useFallback() {
    portrait.removeEventListener('error', useFallback);
    portrait.src = portrait.dataset.fallback;
  }
  portrait.addEventListener('error', useFallback);
  // The eager image can finish loading before this module executes.
  if (portrait.complete && !portrait.naturalWidth) useFallback();
}

function initRoles() {
  const words = ['Educator', 'Teacher', 'Pedagogist', 'Researcher'];
  const nodes = [...document.querySelectorAll('.role-changing')];
  let index = 0;
  let timer;
  let animations = [];

  function animate(visible, frames, timing) {
    animations = visible.map(node => node.animate(frames, timing));
    return Promise.all(animations.map(animation => animation.finished));
  }

  async function rotate() {
    const visible = nodes.filter(node => node.getClientRects().length && node.animate);
    try {
      await animate(visible, [
        { opacity: 1, transform: 'translateY(0)' },
        { opacity: 0, transform: 'translateY(-.24em)' }
      ], { duration: 180, easing: 'ease-in' });

      if (document.hidden || reducedMotion.matches) return;
      index = (index + 1) % words.length;
      for (const node of nodes) {
        node.textContent = words[index];
        node.dataset.role = words[index];
      }

      await animate(visible, [
        { opacity: 0, transform: 'translateY(.27em)' },
        { opacity: 1, transform: 'translateY(0)' }
      ], { duration: 450, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    } catch (error) {
      if (error.name !== 'AbortError') throw error;
    } finally {
      animations = [];
    }
  }

  function syncPlayback() {
    window.clearInterval(timer);
    for (const animation of animations) animation.cancel();
    if (reducedMotion.matches) {
      index = words.indexOf('Researcher');
      for (const node of nodes) {
        node.textContent = words[index];
        node.dataset.role = words[index];
      }
    } else if (!document.hidden) {
      timer = window.setInterval(rotate, 2800);
    }
  }

  reducedMotion.addEventListener('change', syncPlayback);
  document.addEventListener('visibilitychange', syncPlayback);
  syncPlayback();
}

function initReveals() {
  if (!('IntersectionObserver' in window)) return;
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      if (!reducedMotion.matches) entry.target.classList.add('motion-enter');
      reveal.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -9% 0px' });
  const targets = [
    '.section-head', '.project', '.publication', '.entry', '.education-row',
    '.teaching article', '.badge-course',
    '.poster-gallery article', '.section > .intro', '.cols', '.map-controls',
    '.map-layout', '.sub', '.section > .affiliations', '.contact'
  ];
  document.querySelectorAll(targets.join(',')).forEach(element => reveal.observe(element));
}

document.documentElement.classList.add('js');
initPortrait();
initNavigation(reducedMotion);
initPlaces();
initRoles();
initReveals();
