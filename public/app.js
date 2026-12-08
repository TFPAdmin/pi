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
    if (!loading) { loading = true; worker.postMessage('more'); }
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
function failed() {
  worker?.terminate();
  worker = null;
  sentinel.textContent = 'Your browser stopped generating digits. Refresh to start again.';
}
try {
  worker = new Worker('worker.js');
  worker.onmessage = ({data}) => { pending += data; loading = false; schedule(); };
  worker.onerror = failed;
  schedule();
} catch { failed(); }
addEventListener('scroll',update,{passive:true});
addEventListener('resize',update);
