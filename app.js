
import { MEALS, istDay, cutoffTime, isOpen, eating } from './logic.js';

const $ = id => document.getElementById(id);
const skipped = new Set();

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
      button.disabled = !open;

      button.onclick = () => {
        if (!isOpen(day, meal, Date.now())) {
          $('message').textContent = 'This meal has just closed.';
        } else {
          skipped.has(key) ? skipped.delete(key) : skipped.add(key);
          $('message').textContent = skipped.has(key)
            ? `You're skipping ${meal}. Tap again to undo.`
            : `You're counted for ${meal}.`;
        }
        render();
      };

      row.append(info, button);
      card.append(row);
    }
    return card;
  }));
}

function renderCook() {
  const day = $('date').value;
  const strength = Math.max(0, Math.floor(Number($('strength').value) || 0));

  $('counts').replaceChildren(...MEALS.map(meal => {
    const skips = skipped.has(`${day}_${meal}`) ? 1 : 0;
    const card = el('div', undefined, 'card');

    card.append(
      el('h3', title(meal)),
      el('div', String(eating(strength, skips)), 'big'),
      el('div', `expected to eat · ${skips} skipping`),
      el('small',
        isOpen(day, meal, Date.now())
          ? `May change until ${closing(day, meal)}`
          : 'Changes closed',
        'muted')
    );
    return card;
  }));
}

function render() {
  const selected = $('date').value;

  $('date').replaceChildren(...days().map(d => new Option(dayName(d), d)));
  $('date').value = days().includes(selected) ? selected : days()[1];

  renderStudent();
  renderCook();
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
$('strength').oninput = renderCook;

render();
setInterval(render, 60000);
