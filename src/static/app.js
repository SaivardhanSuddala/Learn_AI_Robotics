const K = (t, d) => `rb:${t}:${d}`;
const get = (k, f) => { try { const v = localStorage.getItem(k); return v === null ? f : JSON.parse(v); } catch (e) { return f; } };
const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const status = d => get(K('status', d), 'todo');

// roadmap dots
document.querySelectorAll('[data-d]').forEach(el => el.classList.add('s-' + status(el.dataset.d)));

// day page: status, tasks, notes
const day = document.querySelector('[data-day]');
if (day) {
  const n = day.dataset.day;
  const sel = document.getElementById('status');
  sel.value = status(n);
  sel.onchange = () => set(K('status', n), sel.value);
  const done = get(K('tasks', n), []);
  document.querySelectorAll('.task input').forEach((c, i) => {
    c.checked = !!done[i];
    c.onchange = () => {
      const a = [...document.querySelectorAll('.task input')].map(x => x.checked);
      set(K('tasks', n), a);
      if (a.every(Boolean) && sel.value === 'todo') { sel.value = 'doing'; set(K('status', n), 'doing'); }
    };
  });
  const ta = document.getElementById('notes');
  ta.value = get(K('notes', n), '');
  ta.oninput = () => set(K('notes', n), ta.value);
  document.getElementById('dl').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ta.value], { type: 'text/markdown' }));
    a.download = `day-${n}-notes.md`; a.click();
  };
}

// my progress page
const mp = document.getElementById('progress');
if (mp) {
  const days = JSON.parse(document.getElementById('days-data').textContent);
  const c = { todo: 0, doing: 0, done: 0 };
  mp.querySelector('ul').innerHTML = days.map(d => {
    const s = status(d.day); c[s]++;
    return `<li><a href="/day/${d.day}"><span class="dot s-${s}"></span>Day ${d.day}: ${d.title}</a><span class="muted">${{ todo: 'Not started', doing: 'In progress', done: 'Completed' }[s]}</span></li>`;
  }).join('');
  document.getElementById('p-done').textContent = c.done;
  document.getElementById('p-doing').textContent = c.doing;
  document.getElementById('p-todo').textContent = c.todo;
}

// reader count (GoatCounter public counter)
const code = document.body.dataset.counter;
if (code) {
  fetch(`https://${code}.goatcounter.com/counter/TOTAL.json`)
    .then(r => r.json())
    .then(j => document.querySelectorAll('[data-readers]').forEach(e => e.textContent = j.count))
    .catch(() => {});
}
