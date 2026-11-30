
import { MEALS, istDay, cutoffTime, isOpen, eating } from './logic.js';
import { connect, watchMine, watchDay, setSkip } from './firebase.js';

const $ = id => document.getElementById(id);
let skipped = new Set();
let ready = false;        // True once this user's skips have loaded.
const counts = {};        // Skips per meal, for each watched day.
const stops = {};         // Functions that stop each day's listener.
const pending = new Set();

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

const dayName = day => new Date(day + 'T00:00:00Z').toLocaleDateString('en-IN',
  { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' });

const closing = (day, meal) => new Date(cutoffTime(day, meal)).toLocaleString('en-IN',
  { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });

const title = text => text[0].toUpperCase() + text.slice(1);
const days = () => [0, 1, 2, 3, 4].map(i => istDay(Date.now(), i));

function renderStudent() {
  $('days').replaceChildren(...days().map(day => {
    const card = el('div', undefined, 'card');
    card.append(el('h3', dayName(day)));

    for (const meal of MEALS) {
      const key = `${day}_${meal}`;
      const open = isOpen(day, meal, Date.now());
      const row = el('div', undefined, 'meal');
      const info = el('div', title(meal));
      info.append(el('small', open ? `Change before ${closing(day, meal)}` : 'Closed'));

      const button = el('button', skipped.has(key) ? 'Skipped ✓' : 'Skip');
      button.setAttribute('aria-pressed', skipped.has(key));
      button.setAttribute('aria-label', `Skip ${meal} on ${dayName(day)}`);
      button.disabled = !open || !ready || pending.has(key);

      button.onclick = () => toggle(day, meal);

      row.append(info, button);
      card.append(row);
    }
    return card;
  }));
}

async function toggle(day, meal) {
  const key = `${day}_${meal}`;
  if (!isOpen(day, meal, Date.now())) {
    $('message').textContent = 'This meal has just closed.';
    render();
    return;
  }
  const skip = !skipped.has(key);
  pending.add(key);
  $('message').textContent = 'Saving…';
  renderStudent();
  try {
    await setSkip(day, meal, skip);
    $('message').textContent = skip
      ? `Saved. You're skipping ${meal}. Tap again to undo.`
      : `Saved. You're counted for ${meal}.`;
  } catch (error) {
    console.error(error);
    $('message').textContent = 'Could not save. Check your connection and device time, then try again.';
  }
  pending.delete(key);
  render();
}

// Keep one live listener for each day on screen.
function followDays() {
  if (!ready) return;
  for (const day of Object.keys(stops)) {
    if (!days().includes(day)) {
      stops[day]();
      delete stops[day];
      delete counts[day];
    }
  }
  for (const day of days()) {
    if (stops[day]) continue;
    stops[day] = watchDay(day, result => {
      counts[day] = result;
      renderCook();
    }, fail);
  }
}

function fail(error) {
  console.error(error);
  ready = false;
  for (const day of Object.keys(counts)) delete counts[day];
  $('message').textContent = 'Could not connect to the database. Check your connection and refresh.';
  render();
}

const number = id => Math.max(0, Math.floor(Number($(id).value) || 0));
const plates = (day, meal) => counts[day] ? eating(number('strength'), counts[day][meal]) : null;

function bar(label, value, max) {
  const line = el('div', undefined, 'line');
  const track = el('div', undefined, 'track');
  const fill = el('span', undefined, 'fill');
  fill.style.width = `${max && value !== null ? value / max * 100 : 0}%`;
  track.append(fill);
  line.append(el('span', label), track, el('strong', value === null ? '…' : String(value)));
  return line;
}

function renderCook() {
  const day = $('date').value;

  $('counts').replaceChildren(...MEALS.map(meal => {
    const value = plates(day, meal);
    const card = el('div', undefined, 'card');
    card.append(
      el('h3', title(meal)),
      el('div', value === null ? '…' : String(value), 'big'),
      el('div', value === null ? 'Loading' : `expected to eat · ${counts[day][meal]} skipping`),
      el('small', isOpen(day, meal, Date.now())
        ? `May change until ${closing(day, meal)}` : 'Changes closed')
    );
    return card;
  }));

  $('forecast').replaceChildren(...days().map(d => {
    const total = counts[d] ? MEALS.reduce((sum, meal) => sum + plates(d, meal), 0) : null;
    return bar(dayName(d).split(',')[0].slice(0, 3) + ' ' + Number(d.slice(8)),
      total, number('strength') * MEALS.length);
  }));

  $('estimate').replaceChildren(...['lunch', 'dinner'].map(meal => {
    const n = plates(day, meal);
    const kg = id => (n * number(id) / 1000).toFixed(1);
    return el('p', n === null ? `${title(meal)}: loading`
      : `${title(meal)}: ${kg('rice')} kg rice · ${kg('dal')} kg dal · ${n * number('roti')} rotis`);
  }));
  $('share').disabled = !counts[day];
}

const openMeals = () => days().flatMap(day => MEALS
  .filter(meal => isOpen(day, meal, Date.now()))
  .map(meal => ({ day, meal })));

function renderSummary() {
  const next = openMeals().sort((a, b) => cutoffTime(a.day, a.meal) - cutoffTime(b.day, b.meal))[0];
  const minutes = Math.max(0, Math.floor((cutoffTime(next.day, next.meal) - Date.now()) / 60000));
  $('nextMeal').textContent = `${title(next.meal)}, ${dayName(next.day)}`;
  $('countdown').textContent = `Closes in ${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  $('myCount').textContent = ready
    ? openMeals().filter(x => skipped.has(`${x.day}_${x.meal}`)).length : '…';
}

function fillDates(id, fallback) {
  const selected = $(id).value;
  $(id).replaceChildren(...days().map(d => new Option(dayName(d), d)));
  $(id).value = days().includes(selected) ? selected : days()[fallback];
}

function render() {
  fillDates('date', 1);
  fillDates('from', 1);
  fillDates('to', 2);
  followDays();
  renderSummary();
  renderStudent();
  renderCook();
  $('away').querySelector('button').disabled = !ready;
}

// Skip all open meals in a date range.
$('away').onsubmit = async event => {
  event.preventDefault();
  const from = $('from').value;
  const to = $('to').value;
  if (from > to) {
    $('message').textContent = '"From" must be on or before "To".';
    return;
  }
  const list = openMeals().filter(({ day, meal }) => day >= from && day <= to
    && !skipped.has(`${day}_${meal}`) && !pending.has(`${day}_${meal}`));
  if (!list.length) {
    $('message').textContent = 'No open meals left to skip in these dates.';
    return;
  }
  if (!confirm(`Skip ${list.length} meal(s)?`)) return;
  list.forEach(({ day, meal }) => pending.add(`${day}_${meal}`));
  $('message').textContent = 'Saving…';
  render();
  const results = await Promise.allSettled(list.map(({ day, meal }) => setSkip(day, meal, true)));
  list.forEach(({ day, meal }) => pending.delete(`${day}_${meal}`));
  const failed = results.filter(r => r.status === 'rejected').length;
  render();
  $('message').textContent = failed
    ? `Saved ${list.length - failed}; ${failed} could not be saved. Try again.`
    : `Saved. You're skipping ${list.length} more meal(s). Tap any meal to undo.`;
};

$('share').onclick = async () => {
  const day = $('date').value;
  if (!counts[day]) return;
  const text = [`MessCount: ${dayName(day)}`,
    ...MEALS.map(meal => `${title(meal)}: ${plates(day, meal)} expected (${counts[day][meal]} skipping)`),
    'Demo data. Counts can change until each cutoff.'].join('\n');
  try {
    await navigator.clipboard.writeText(text);
    $('message').textContent = 'Summary copied. Paste it into your kitchen group.';
  } catch (error) {
    prompt('Copy this summary:', text);
  }
};

// Theme and portion sizes are remembered on this device only.
function remember(key, value) {
  try { localStorage.setItem(key, value); } catch (error) {}
}
function recall(key) {
  try { return localStorage.getItem(key); } catch (error) { return null; }
}

document.documentElement.dataset.theme = recall('theme')
  || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
$('theme').onclick = () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  remember('theme', next);
};

for (const id of ['strength', 'rice', 'dal', 'roti']) {
  if (recall(id) !== null) $(id).value = recall(id);
  $(id).oninput = () => {
    remember(id, $(id).value);
    renderCook();
  };
}

function show(view) {
  for (const name of ['student', 'cook']) {
    $(name).hidden = name !== view;
    $(name + 'Tab').setAttribute('aria-pressed', name === view);
  }
  $('message').textContent = '';
}

$('studentTab').onclick = () => show('student');
$('cookTab').onclick = () => show('cook');
$('date').onchange = renderCook;

render();
setInterval(render, 60000);

$('message').textContent = 'Connecting…';
connect().then(() => {
  watchMine(mine => {
    skipped = mine;
    if (!ready) {
      ready = true;
      $('message').textContent = '';
    }
    render();
  }, fail);
}).catch(fail);
