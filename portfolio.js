(() => {
  'use strict';
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const html = document.documentElement;
  const video = document.querySelector('.reticle video');
  const motionButtons = all('.motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let running = !reduced.matches;
  let inView = false;

  function updateVideo() {
    if (running && inView && !document.hidden) video.play().catch(() => {});
    else video.pause();
  }
  function setMotion(enabled) {
    running = enabled;
    html.classList.toggle('paused', !enabled);
    html.classList.toggle('playing', enabled);
    const label = enabled ? 'Pause' : 'Play';
    for (const btn of motionButtons) {
      btn.hidden = false;
      btn.setAttribute('aria-label', label + ' all animations');
      (btn.querySelector('span') || btn).textContent = label;
    }
    updateVideo();
  }
  motionButtons.forEach(button => button.addEventListener('click', () => setMotion(!running)));
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      updateVideo();
    }).observe(video);
  } else inView = true;
  reduced.addEventListener('change', event => setMotion(!event.matches));
  document.addEventListener('visibilitychange', updateVideo);
  setMotion(running);

  function bindButtons(group, onSelect) {
    const buttons = all('button', group);
    buttons.forEach(button => button.addEventListener('click', () => {
      buttons.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
      onSelect(button);
    }));
  }

  // Illustrative inspection counts only. No production records or internal connections.
  const toolExamples = {
    A: { runs: 50, passed: 47, detector: 2, product: 'X', affected: 2 },
    B: { runs: 80, passed: 72, detector: 3, product: 'Y', affected: 6 },
    C: { runs: 100, passed: 96, detector: 1, product: 'Z', affected: 3 },
    D: { runs: 75, passed: 66, detector: 4, product: 'X', affected: 7 }
  };

  for (const visual of all('.case .visual')) {
    const output = visual.querySelector('.outcome');
    bindButtons(visual.querySelector('.switch'), button => {
      const view = button.dataset.view;
      visual.dataset.choice = view;
      if (visual.classList.contains('micro')) {
        const text = view === 'reference' ? 'The lines in the magnified reference pattern are separated.' :
          'A narrow bridge connects two lines in the magnified area.';
        visual.querySelector('.mask').setAttribute('aria-label', text);
        output.textContent = text;
      }
      if (visual.classList.contains('logview')) {
        const { runs, passed, detector, product, affected } = toolExamples[view];
        const failures = runs - passed;
        visual.querySelector('.fpsr-tool').textContent = button.textContent;
        visual.querySelector('.fpsr-rate').textContent = (100 * passed / runs).toFixed(0) + '%';
        visual.querySelector('.fpsr-count').textContent = passed + ' of ' + runs + ' passed';
        const sensor = document.createElement('b');
        const item = document.createElement('b');
        sensor.textContent = 'Detector ' + detector;
        item.textContent = 'Product ' + product;
        output.replaceChildren(affected + ' of ' + failures + ' first-pass failures involved ',
          sensor, ' during inspections of ', item, '.');
      }
      if (visual.classList.contains('scheduler')) {
        const start = Number(view);
        const end = start + 2;
        const inspection = [9, 11];
        const overlaps = Math.min(end, inspection[1]) > Math.max(start, inspection[0]);
        const staffed = [[8, 12], [14, 16]].some(([a, b]) => a <= start && end <= b);
        visual.querySelector('.slot').style.left = ((start - 8) / 8 * 100) + '%';
        const status = document.createElement('b');
        const [headline, message] = overlaps ?
          ['Conflict.', 'The first hour overlaps an inspection that ends at 11:00.'] : staffed ?
          ['Candidate window.', '14:00–16:00 is clear and staffed. An engineer decides whether to book it.'] :
          ['Coverage unconfirmed.', '12:00–14:00 looks clear, but the schedule lists no certified staff.'];
        status.textContent = headline;
        output.replaceChildren(status, ' ' + message);
      }
    });
  }
  const lab = document.querySelector('.qlab');
  const values = [[.82, .37, .16], [.3, .69, .28], [.12, .43, .75]];
  bindButtons(lab.querySelector('.switch'), button => {
    const state = Number(button.dataset.state);
    const q = values[state];
    const best = q.indexOf(Math.max(...q));
    const rows = all('.qrow', lab);
    rows.forEach((row, i) => {
      row.querySelector('i').style.width = (100 * q[i]) + '%';
      row.querySelector('b').textContent = q[i].toFixed(2);
      row.classList.toggle('best', i === best);
    });
    const action = rows[best].querySelector('span').textContent;
    lab.querySelector('.qanswer').textContent = 'In state ' + 'ABC'[state] + ', the greedy policy selects ' +
      action + ' (Q = ' + q[best].toFixed(2) + ').';
  });

  const header = document.querySelector('.mast');
  const anchors = all('nav a').map(a => [a,document.querySelector(a.hash)]);
  let queued = false;
  function highlight() {
    queued = false;
    let current;
    for (const [link, section] of anchors) {
      if (section.getBoundingClientRect().top <= header.offsetHeight + 32) current = link;
    }
    if (window.scrollY + innerHeight >= html.scrollHeight - 5) current = anchors[anchors.length - 1][0];
    anchors.forEach(([a]) => {
      if (a === current) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }
  function scheduleHighlight() {
    if (!queued) requestAnimationFrame(highlight);
    queued = true;
  }
  addEventListener('scroll', scheduleHighlight, {passive:true});
  addEventListener('resize', scheduleHighlight);
  addEventListener('pageshow', scheduleHighlight);
  highlight();
})();
