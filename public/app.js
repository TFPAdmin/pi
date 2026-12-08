const rows = document.querySelector('#rows');
const sentinel = document.querySelector('#sentinel');
const position = document.querySelector('#position');
const marks = new Map([
  [100, 'A century of decimals.'], [500, 'Five hundred and counting.'],
  [1000, 'Welcome to the thousands.'], [10000, 'Five figures deep.'],
  [100000, 'One hundred thousand places from the point.'],
  [1000000, 'A million digits under your feet.']
]);
let pending = '', shown = 0, loading = false, scheduled = false;
let worker;
// Keep 2,000-digit sections as compact strings when they are far from view.
const sectionSize = 2000;
const sections = new WeakMap();
let tail;
function renderRow(section, start, digits) {
  const end = start + digits.length;
  let row = section.lastElementChild;
  if (!row || row.id !== 'r'+start) {
    row = document.createElement('div');
    row.className = 'row';
    row.id = 'r'+start;
    row.innerHTML = '<span class="range"></span><p class="numbers"></p>';
    section.append(row);
  }
  row.firstElementChild.textContent = (start+1).toLocaleString()+' – '+end.toLocaleString();
  row.lastElementChild.replaceChildren(...digits.match(/.{1,5}/g).map(group => {
    const span = document.createElement('span');
    span.textContent = group;
    return span;
  }));
  if (marks.has(end) || end % 5000 === 0) {
    const note = document.createElement('aside');
    note.className = 'milestone';
    const label = document.createElement('small');
    label.textContent = 'DIGIT '+end.toLocaleString();
    note.append(label, marks.get(end) || 'Another 5,000 in the rearview.');
    section.append(note);
  }
}
const nearby = new IntersectionObserver(entries => {
  for (const {target, isIntersecting} of entries) {
    const {start, digits} = sections.get(target);
    if (isIntersecting && !target.firstChild) {
      for (let i = 0; i < digits.length; i += 50) {
        renderRow(target, start+i, digits.slice(i,i+50));
      }
      target.style.height = '';
    } else if (!isIntersecting && target.firstChild && digits.length === sectionSize) {
      target.style.height = target.getBoundingClientRect().height+'px';
      target.replaceChildren();
    }
  }
}, {rootMargin: '2000px'});
function pump() {
  scheduled = false;
  if (sentinel.getBoundingClientRect().top > innerHeight + 900) return;
  if (!pending.length) {
    if (!loading) { loading = true; worker.postMessage(shown); }
    return;
  }
  for (let i = 0; i < 8 && pending.length; i++) {
    if (shown % sectionSize === 0) {
      tail = document.createElement('div');
      tail.className = 'digit-section';
      sections.set(tail, {start: shown, digits: ''});
      rows.append(tail);
      nearby.observe(tail);
    }
    const data = sections.get(tail);
    const start = shown - shown % 50;
    const take = Math.min(50 - shown % 50, pending.length);
    data.digits += pending.slice(0,take);
    pending = pending.slice(take);
    shown += take;
    renderRow(tail, start, data.digits.slice(start-data.start));
  }
  schedule();
}
function schedule() {
  if (!scheduled && worker) { scheduled = true; requestAnimationFrame(pump); }
}
function update() {
  const y = document.querySelector('header').offsetHeight + 8;
  const row = document.elementFromPoint(innerWidth/2,y)?.closest('.row');
  if (row) position.textContent = (Number(row.id.slice(1))+1).toLocaleString();
  else if (rows.getBoundingClientRect().top >= y) position.textContent = '0';
  schedule();
}
const toggle = document.querySelector('#auto');
const controls = document.querySelector('#scroll-controls');
const speed = document.querySelector('#speed');
const options = document.querySelector('#scroll-options');
const reopen = document.querySelector('#reopen');
const speeds = document.querySelector('#speeds');
let rate = 1;
function showSpeeds(open) {
  speeds.hidden = !open;
  speed.setAttribute('aria-expanded', String(open));
  scheduleCollapse();
}
let collapseTimer;
function scheduleCollapse() {
  clearTimeout(collapseTimer);
  if (!controls.open || !speeds.hidden) return;
  collapseTimer = setTimeout(() => {
    const moveFocus = options.contains(document.activeElement);
    controls.open = false;
    if (moveFocus) reopen.focus({preventScroll: true});
  }, 5000);
}
controls.addEventListener('toggle', () => {
  if (!controls.open) showSpeeds(false);
  scheduleCollapse();
});
speed.onclick = () => showSpeeds(speeds.hidden);
speeds.onclick = event => {
  const choice = event.target.closest('button[data-rate]');
  if (!choice) return;
  rate = Number(choice.dataset.rate);
  speed.textContent = 'Speed ' + choice.textContent;
  for (const button of speeds.children) button.setAttribute('aria-pressed', String(button === choice));
  showSpeeds(false);
  speed.focus({preventScroll:true});
};
controls.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !speeds.hidden) {
    showSpeeds(false);
    speed.focus({preventScroll:true});
  }
});
// A moving page can suppress the click synthesized after a touch.
controls.addEventListener('touchend', event => {
  if (event.changedTouches.length !== 1 || event.touches.length) return;
  const touch = event.changedTouches[0];
  const target = event.target.closest('button, summary');
  if (!target || !target.contains(document.elementFromPoint(touch.clientX, touch.clientY))) return;
  event.preventDefault();
  target.click();
}, {passive: false});
for (const event of ['pointerdown', 'keydown', 'focusin', 'click', 'change']) {
  controls.addEventListener(event, scheduleCollapse);
}
scheduleCollapse();
let frame = 0;
function stopScroll() {
  cancelAnimationFrame(frame);
  frame = 0;
  toggle.textContent = 'Auto-scroll ↓';
  toggle.setAttribute('aria-pressed', 'false');
}
toggle.onclick = () => {
  if (!speeds.hidden) showSpeeds(false);
  if (frame) return stopScroll();
  toggle.textContent = 'Pause scroll';
  toggle.setAttribute('aria-pressed', 'true');
  let last = performance.now(), remainder = 0;
  let reached = window.scrollY;
  function advance(now) {
    if (speeds.hidden) remainder += Math.min(100, now - last) * 0.06 * rate;
    last = now;
    const pixels = Math.floor(remainder);
    remainder -= pixels;
    if (pixels) {
      // Recover the last reached offset if a layout or focus change resets the viewport.
      window.scrollTo({top: Math.max(reached, window.scrollY) + pixels, behavior: 'instant'});
      reached = window.scrollY;
    }
    frame = requestAnimationFrame(advance);
  }
  frame = requestAnimationFrame(advance);
};
for (const event of ['touchstart', 'wheel', 'pointerdown', 'keydown']) {
  addEventListener(event, e => { if (!controls.contains(e.target)) { if (!speeds.hidden) showSpeeds(false); stopScroll(); } }, {passive:true});
}
document.addEventListener('visibilitychange', () => { if (document.hidden) stopScroll(); });
function failed() {
  worker?.terminate();
  worker = null;
  loading = false;
  stopScroll();
  sentinel.textContent = 'More digits could not load. ';
  const retry = document.createElement('button');
  retry.textContent = 'Retry here';
  retry.onclick = startWorker;
  sentinel.append(retry);
}
function startWorker() {
  sentinel.textContent = 'Finding more digits…';
  try {
    worker = new Worker('worker.js?v=3');
    worker.onmessage = ({data}) => {
      if (!data) return failed();
      pending += data;
      loading = false;
      schedule();
    };
    worker.onerror = failed;
    schedule();
  } catch { failed(); }
}
startWorker();
addEventListener('scroll',update,{passive:true});
addEventListener('resize',update);
