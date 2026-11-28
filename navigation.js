(() => {
  const header = document.querySelector('body > header');
  if (!header) return;
  const root = document.documentElement;
  const sections = [...header.querySelectorAll('nav a[href^="#"]')]
    .map(link => ({link, section: document.getElementById(link.hash.slice(1))}))
    .filter(item => item.section);
  let height = 0, frame = 0, current = null;

  function updateLocation() {
    frame = 0;
    if (!sections.length) return;
    let next = null;
    const edge = height + 12;
    for (const {link, section} of sections) {
      if (section.getBoundingClientRect().top <= edge) next = link;
    }
    if (window.scrollY > 0 && window.scrollY + root.clientHeight >= root.scrollHeight - 2) {
      next = sections[sections.length - 1].link;
    }
    if (next === current) return;
    if (current) current.removeAttribute('aria-current');
    if (next) next.setAttribute('aria-current', 'location');
    current = next;
  }

  function schedule() {
    if (sections.length && !frame) frame = requestAnimationFrame(updateLocation);
  }
  function measure() {
    const measured = Math.ceil(header.getBoundingClientRect().height);
    if (height !== measured) {
      height = measured;
      root.style.setProperty('--header-height', height + 'px');
    }
    schedule();
  }
  measure();
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(header);
  window.addEventListener('resize', measure);
  if (sections.length) {
    window.addEventListener('scroll', schedule, {passive: true});
    window.addEventListener('pageshow', schedule);
  }
})();
