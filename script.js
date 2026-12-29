const $ = (id) => document.getElementById(id);
const modes = document.querySelectorAll('.modes button');
let duration = 25 * 60, left = duration, timer = null, endAt = 0;

function show() {
  const m = String(Math.floor(left / 60)).padStart(2, '0');
  const s = String(left % 60).padStart(2, '0');
  $('time').textContent = `${m}:${s}`;
  document.title = `${m}:${s} - Focus Timer`;
}

function stop() {
  clearInterval(timer);
  timer = null;
  $('start').textContent = 'Start';
}

// Uses the clock, so the time stays correct in background tabs
function tick() {
  left = Math.max(0, Math.round((endAt - Date.now()) / 1000));
  show();
  if (left === 0) { stop(); alert("Time's up!"); }
}

$('start').onclick = () => {
  if (timer) return stop();
  if (left === 0) left = duration;
  endAt = Date.now() + left * 1000;
  timer = setInterval(tick, 250);
  $('start').textContent = 'Pause';
};

$('reset').onclick = () => { stop(); left = duration; show(); };

modes.forEach((btn) => btn.onclick = () => {
  modes.forEach((b) => b.classList.toggle('active', b === btn));
  duration = left = btn.dataset.min * 60;
  stop();
  show();
});

async function loadTip() {
  try {
    const res = await fetch('/api/tip');
    if (!res.ok) throw new Error();
    $('tip').textContent = (await res.json()).tip;
  } catch {
    $('tip').textContent = 'Could not load a tip.';
  }
}

$('newTip').onclick = loadTip;
loadTip();
