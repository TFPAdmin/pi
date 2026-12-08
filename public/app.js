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
function pump() {
  scheduled = false;
  if (sentinel.getBoundingClientRect().top > innerHeight + 900) return;
  if (!pending.length) {
    if (!loading) { loading = true; worker.postMessage(shown); }
    return;
  }
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < 8 && pending.length; i++) {
    // Keep rows aligned across independently calculated batches.
    const take = Math.min(50 - shown % 50, pending.length);
    const chunk = pending.slice(0,take);
    pending = pending.slice(take);
    const start = shown - shown % 50;
    let row = document.getElementById('r'+start) || fragment.querySelector('#r'+start);
    if (!row) {
      row = document.createElement('div');
      row.className = 'row';
      row.id = 'r'+start;
      row.innerHTML = '<span class="range"></span><p class="numbers"></p>';
      fragment.append(row);
    }
    const numbers = row.lastElementChild;
    const digits = numbers.textContent + chunk;
    numbers.replaceChildren(...digits.match(/.{1,5}/g).map(group => {
      const span = document.createElement('span');
      span.textContent = group;
      return span;
    }));
    shown += take;
    row.firstElementChild.textContent = (start+1).toLocaleString()+' – '+shown.toLocaleString();
    if (marks.has(shown) || shown % 5000 === 0) {
      const note = document.createElement('aside');
      note.className = 'milestone';
      const label = document.createElement('small');
      label.textContent = 'DIGIT '+shown.toLocaleString();
      note.append(label, marks.get(shown) || 'Another 5,000 in the rearview.');
      fragment.append(note);
    }
  }
  rows.append(fragment);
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
let collapseTimer;
function scheduleCollapse() {
  clearTimeout(collapseTimer);
  if (!controls.open) return;
  collapseTimer = setTimeout(() => {
    if (window.CSS?.supports('selector(select:open)') && speed.matches(':open')) {
      scheduleCollapse();
      return;
    }
    const moveFocus = options.contains(document.activeElement);
    controls.open = false;
    if (moveFocus) reopen.focus({preventScroll: true});
  }, 5000);
}
controls.addEventListener('toggle', scheduleCollapse);
// A moving page can suppress the click synthesized after a touch.
reopen.addEventListener('touchend', event => {
  if (event.changedTouches.length !== 1 || event.touches.length) return;
  const touch = event.changedTouches[0];
  if (document.elementFromPoint(touch.clientX, touch.clientY) !== reopen) return;
  event.preventDefault();
  controls.open = !controls.open;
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
  if (frame) return stopScroll();
  toggle.textContent = 'Pause scroll';
  toggle.setAttribute('aria-pressed', 'true');
  let last = performance.now(), remainder = 0;
  function advance(now) {
    remainder += Math.min(100, now - last) * 0.06 * Number(speed.value);
    last = now;
    const pixels = Math.floor(remainder);
    remainder -= pixels;
    if (pixels) window.scrollBy({top: pixels, behavior: 'instant'});
    frame = requestAnimationFrame(advance);
  }
  frame = requestAnimationFrame(advance);
};
for (const event of ['touchstart', 'wheel', 'pointerdown', 'keydown']) {
  addEventListener(event, e => { if (!controls.contains(e.target)) stopScroll(); }, {passive:true});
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
