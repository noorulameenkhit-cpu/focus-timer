const $ = (id) => document.getElementById(id);
const modes = document.querySelectorAll('.modes button');
let duration = 25 * 60, left = duration, timer = null, endAt = 0, audio;

const load = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const save = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
};

let tasks = load('tasks', []);
let stats = load('stats', { day: '', count: 0, mins: 0 });

function show() {
  const m = String(Math.floor(left / 60)).padStart(2, '0');
  const s = String(left % 60).padStart(2, '0');
  $('time').textContent = `${m}:${s}`;
  $('ring').style.strokeDashoffset = 100 - (left / duration) * 100;
  document.title = `${m}:${s} - Focus Timer`;
}

function showStats() {
  const today = new Date().toDateString();
  if (stats.day !== today) stats = { day: today, count: 0, mins: 0 };
  $('count').textContent = stats.count;
  $('mins').textContent = stats.mins;
}

function showTasks() {
  $('tasks').replaceChildren(...tasks.map((task, i) => {
    const li = document.createElement('li');
    li.className = task.done ? 'done' : '';
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = task.done;
    box.onchange = () => { task.done = box.checked; update(); };
    const text = document.createElement('span');
    text.textContent = task.text;
    const del = document.createElement('button');
    del.textContent = '×';
    del.ariaLabel = 'Delete task';
    del.onclick = () => { tasks.splice(i, 1); update(); };
    li.append(box, text, del);
    return li;
  }));
}

function update() { save('tasks', tasks); showTasks(); }

function beep() {
  [0, 0.25, 0.5].forEach((delay) => {
    const start = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.2, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(start + 0.2);
  });
}

function stop() {
  clearInterval(timer);
  timer = null;
  $('start').textContent = 'Start';
}

function setMode(btn) {
  modes.forEach((b) => b.classList.toggle('active', b === btn));
  duration = left = btn.dataset.min * 60;
  stop();
  show();
}

function finish() {
  stop();
  beep();
  const wasFocus = duration === 25 * 60;
  if (wasFocus) {
    showStats();
    stats.count += 1;
    stats.mins += 25;
    save('stats', stats);
    showStats();
  }
  // Move to the next mode: long break after every 4th focus session
  setMode(modes[wasFocus ? (stats.count % 4 === 0 ? 2 : 1) : 0]);
}

// Uses the clock, so the time stays correct in background tabs
function tick() {
  left = Math.max(0, Math.round((endAt - Date.now()) / 1000));
  show();
  if (left === 0) finish();
}

$('start').onclick = () => {
  if (timer) return stop();
  audio ??= new AudioContext();
  audio.resume();
  endAt = Date.now() + left * 1000;
  timer = setInterval(tick, 250);
  $('start').textContent = 'Pause';
};

$('reset').onclick = () => { stop(); left = duration; show(); };
modes.forEach((btn) => btn.onclick = () => setMode(btn));

$('form').onsubmit = (e) => {
  e.preventDefault();
  const text = $('task').value.trim();
  if (!text) return;
  tasks.push({ text, done: false });
  $('task').value = '';
  update();
};

document.onkeydown = (e) => {
  if (e.target.closest('input, button') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Space') { e.preventDefault(); $('start').click(); }
  if (e.key.toLowerCase() === 'r') $('reset').click();
};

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
show();
showStats();
showTasks();
loadTip();
