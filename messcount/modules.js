// Extra hostel modules. Demo only: records stay in this browser.
const KEY = 'messcount-demo-v1';
const today = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);

const MODULES = {
  complaints: {
    tab: '🛠️ Complaints', heading: 'Maintenance and Wi-Fi complaints', button: 'Submit complaint',
    fields: [
      ['category', 'Category', ['Water leakage', 'Plumbing', 'Electricity', 'Fan', 'AC', 'Furniture', 'Cleaning', 'Wi-Fi', 'Pest control', 'Other']],
      ['room', 'Room or location', 'text'],
      ['priority', 'Priority', ['Normal', 'High', 'Urgent', 'Low']],
      ['details', 'Description', 'text']
    ],
    next: { Submitted: ['Assigned', 'Rejected'], Assigned: ['In Progress'], 'In Progress': ['Resolved'] },
    first: 'Submitted',
    sample: { category: 'Wi-Fi', room: 'Block A, Room 12', priority: 'High', details: 'Weak signal since morning' }
  },
  laundry: {
    tab: '🧺 Laundry', heading: 'Laundry booking', button: 'Book laundry',
    fields: [
      ['items', 'Number of items', 'number'],
      ['date', 'Pickup date', 'date'],
      ['slot', 'Pickup slot', ['8–10 AM', '12–2 PM', '5–7 PM']],
      ['note', 'Special instructions (optional)', 'text', true]
    ],
    next: { Requested: ['Pickup Scheduled'], 'Pickup Scheduled': ['Collected'], Collected: ['Washing'], Washing: ['Ready'], Ready: ['Delivered'] },
    first: 'Requested',
    sample: { items: '8', date: today(), slot: '5–7 PM', note: 'Wash colours separately' }
  },
  leave: {
    tab: '🗓️ Leave', heading: 'Leave and outpass', button: 'Request leave',
    fields: [
      ['from', 'Leave starts', 'date'],
      ['to', 'Return date', 'date'],
      ['reason', 'Reason', 'text']
    ],
    next: { Pending: ['Approved', 'Rejected'] },
    first: 'Pending',
    sample: { from: today(), to: today(), reason: 'Family function' }
  },
  waste: {
    tab: '♻️ Food waste', heading: 'Food waste log', button: 'Save record',
    fields: [
      ['date', 'Date', 'date'],
      ['meal', 'Meal', ['Breakfast', 'Lunch', 'Dinner']],
      ['item', 'Food item', 'text'],
      ['prepared', 'Prepared (kg)', 'decimal'],
      ['leftover', 'Leftover (kg)', 'decimal'],
      ['shortage', 'Shortage (kg)', 'decimal'],
      ['note', 'Notes (optional)', 'text', true]
    ],
    sample: { date: today(), meal: 'Lunch', item: 'Rice', prepared: '20', leftover: '2.5', shortage: '0', note: '' }
  }
};

let data = Object.fromEntries(Object.keys(MODULES).map(k => [k, []]));
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  for (const k of Object.keys(data)) {
    if (Array.isArray(saved?.[k])) data[k] = saved[k].filter(r => r && r.values);
  }
} catch (error) {}

let role = 'resident';
let current = 'meals';

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function button(text, action, className) {
  const node = el('button', text, className);
  node.type = 'button';
  node.onclick = action;
  return node;
}

const main = document.querySelector('main');
const meals = el('div');
meals.append(...main.childNodes);
const page = el('div');
page.hidden = true;
main.append(meals, page);

const tabs = el('div', undefined, 'tabs');
document.querySelector('header .wrap').append(tabs);

function drawTabs() {
  const list = [['meals', '🍽️ Meals'], ...Object.entries(MODULES).map(([k, m]) => [k, m.tab])];
  tabs.replaceChildren(...list.map(([id, label]) => {
    const tab = button(label, () => open(id));
    if (id === current) tab.setAttribute('aria-current', 'page');
    return tab;
  }));
}

function open(id) {
  current = id;
  meals.hidden = id !== 'meals';
  page.hidden = id === 'meals';
  drawTabs();
  if (id !== 'meals') draw();
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    return false;
  }
}

function check(id, v) {
  if (id === 'leave' && v.to < v.from) return 'Return date cannot be before the start date.';
  if ((id === 'leave' && v.from < today()) || (id === 'laundry' && v.date < today())) return 'Choose today or a later date.';
  if (id === 'waste' && v.date > today()) return 'Record only today or past dates.';
  if (id === 'waste' && Number(v.leftover) > Number(v.prepared)) return 'Leftover cannot be more than the food prepared.';
  return '';
}

function makeForm(id, status) {
  const config = MODULES[id];
  const form = el('form', undefined, 'panel');
  const row = el('div', undefined, 'row');
  for (const [name, label, type, optional] of config.fields) {
    const wrap = el('label', label);
    const input = el(Array.isArray(type) ? 'select' : 'input');
    input.name = name;
    if (Array.isArray(type)) {
      input.append(...type.map(option => new Option(option)));
    } else {
      input.type = type === 'decimal' ? 'number' : type;
      input.required = !optional;
      input.maxLength = 200;
      if (type === 'number') { input.min = 1; input.max = 200; input.step = 1; }
      if (type === 'decimal') { input.min = 0; input.max = 100000; input.step = 0.1; }
      if (type === 'date') input.value = today();
    }
    wrap.append(input);
    row.append(wrap);
  }
  row.append(el('button', config.button, 'primary'));
  form.append(row);
  form.onsubmit = event => {
    event.preventDefault();
    const values = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
    const missing = config.fields.some(([name, , , optional]) => !optional && !values[name]);
    const problem = missing ? 'Fill in all required fields.' : check(id, values);
    if (problem) {
      status.textContent = problem;
      return;
    }
    add(id, values, false);
  };
  return form;
}

function add(id, values, sample) {
  data[id].unshift({ values, sample, status: MODULES[id].first || '', created: today() });
  const ok = save();
  draw(ok ? 'Saved in this browser.' : 'Added, but this browser could not save it.');
}

function stat(label, value) {
  const card = el('div', undefined, 'card');
  card.append(el('small', label), el('div', String(value), 'big'));
  return card;
}

function summary(id) {
  const grid = el('div', undefined, 'grid three');
  const list = data[id];
  if (id === 'waste') {
    const sum = key => list.reduce((total, r) => total + (Number(r.values[key]) || 0), 0);
    const prepared = sum('prepared');
    grid.append(
      stat('Leftover recorded (kg)', sum('leftover').toFixed(1)),
      stat('Leftover share', prepared ? `${(sum('leftover') / prepared * 100).toFixed(1)}%` : '–'),
      stat('Shortage recorded (kg)', sum('shortage').toFixed(1)));
  } else {
    const active = list.filter(r => MODULES[id].next[r.status]).length;
    grid.append(stat('Total requests', list.length), stat('Still open', active), stat('Closed', list.length - active));
  }
  return grid;
}

function wasteChart() {
  const panel = el('div', undefined, 'panel');
  panel.append(el('h2', 'Leftover by food item (kg)'));
  const totals = new Map();
  for (const r of data.waste) {
    const item = r.values.item.toLowerCase();
    totals.set(item, (totals.get(item) || 0) + Number(r.values.leftover));
  }
  const max = Math.max(0, ...totals.values());
  for (const [item, kg] of [...totals].sort((a, b) => b[1] - a[1]).slice(0, 8)) {
    const line = el('div', undefined, 'line');
    const track = el('div', undefined, 'track');
    const fill = el('span', undefined, 'fill');
    fill.style.width = `${max ? kg / max * 100 : 0}%`;
    track.append(fill);
    line.append(el('span', item), track, el('strong', kg.toFixed(1)));
    panel.append(line);
  }
  if (!totals.size) panel.append(el('p', 'Add a record to see the chart.', 'muted'));
  return panel;
}

function recordCard(id, record) {
  const config = MODULES[id];
  const card = el('div', undefined, 'card');
  if (record.status) card.append(el('span', record.status, 'badge'));
  if (record.sample) card.append(el('span', 'Sample data', 'badge sample'));
  for (const [name, label] of config.fields) {
    if (record.values[name]) card.append(el('div', `${label.replace(' (optional)', '')}: ${record.values[name]}`));
  }
  card.append(el('small', `Added ${record.created}`));
  const actions = el('div', undefined, 'actions');
  if (role === 'staff') {
    for (const next of config.next?.[record.status] || []) {
      actions.append(button(`Mark ${next}`, () => {
        record.status = next;
        const ok = save();
        draw(ok ? `Status changed to ${next}.` : 'Changed, but this browser could not save it.');
      }));
    }
  }
  actions.append(button('Delete', () => {
    if (!confirm('Delete this demo record?')) return;
    data[id].splice(data[id].indexOf(record), 1);
    const ok = save();
    draw(ok ? 'Deleted.' : 'Removed, but this browser could not save the change.');
  }));
  card.append(actions);
  return card;
}

function draw(message = '') {
  const id = current;
  const config = MODULES[id];
  const status = el('p', message, 'status');
  status.setAttribute('role', 'status');

  const roles = el('div', undefined, 'actions');
  for (const [value, label] of [['resident', 'View as resident'], ['staff', 'View as staff']]) {
    const choice = button(label, () => { role = value; draw(); });
    choice.setAttribute('aria-pressed', role === value);
    roles.append(choice);
  }

  page.replaceChildren(
    el('h2', config.heading),
    el('p', 'Demo module: records are saved only in this browser and are not sent to anyone. The role switch is not a login. Do not enter personal details.', 'warning'),
    roles, status, summary(id));
  if (id === 'waste') page.append(wasteChart());
  // Waste records are entered by staff. Other requests come from residents.
  const canAdd = id === 'waste' ? role === 'staff' : role === 'resident';
  if (canAdd) page.append(makeForm(id, status));
  else if (id === 'waste') page.append(el('p', 'Switch to staff view to add a record.', 'muted'));

  const records = el('div', undefined, 'grid');
  records.append(...data[id].map(r => recordCard(id, r)));
  if (!data[id].length) {
    records.append(el('p', 'No records yet.', 'muted'),
      button('Add a sample record', () => add(id, { ...config.sample }, true)));
  }
  page.append(records);
}

drawTabs();
