// Builds the site: reads content/ and writes dist/. Edit the HTML in this file freely.
const fs = require('fs'), path = require('path');
const { marked } = require('marked');
const matter = require('gray-matter');
const R = __dirname, D = path.join(R, 'dist');

const S = JSON.parse(fs.readFileSync(path.join(R, 'content/settings.json'), 'utf8'));
const STAGES = [
  'C/C++ and Electronics Basics', 'Microcontrollers (Arduino, ESP32)', 'Sensors and Actuators',
  'Embedded Core: Interrupts, Timers, RTOS', 'Math for Control and Kinematics', 'ROS 2 Foundations',
  'Computer Vision for Robots', 'TinyML and Edge AI', 'Perception and Autonomy', 'Integration and Capstone'
];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const load = dir => {
  const p = path.join(R, 'content', dir);
  return fs.existsSync(p) ? fs.readdirSync(p).filter(f => f.endsWith('.md')).map(f => {
    const m = matter(fs.readFileSync(path.join(p, f), 'utf8'));
    return { ...m.data, body: m.content, html: marked.parse(m.content) };
  }) : [];
};
const days = load('days').sort((a, b) => a.day - b.day);
const projects = load('projects');
const followers = Object.values(S.followers || {}).reduce((a, b) => a + Number(b || 0), 0);
const write = (rel, html) => { const f = path.join(D, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); };

const nav = [['/', 'Home'], ['/roadmap', 'Roadmap'], ['/projects', 'Projects'], ['/about', 'About'], ['/my-progress', 'My Progress']];
const layout = (title, body, active) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | ${esc(S.siteName)}</title>
<meta name="description" content="${esc(S.tagline)}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;700;800&family=Source+Serif+4:ital,wght@0,400;0,600;1,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/style.css">
${S.counterCode ? `<script data-goatcounter="https://${esc(S.counterCode)}.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>` : ''}
</head><body data-counter="${esc(S.counterCode)}">
<header class="top"><a class="brand" href="/">${esc(S.siteName)}</a>
<nav>${nav.map(([h, t]) => `<a href="${h}"${active === h ? ' class="on"' : ''}>${t}</a>`).join('')}</nav></header>
<main>${body}</main>
<footer><div><strong>${esc(S.siteName)}</strong><p>${esc(S.tagline)}</p><p>Learn it. Build it. Explain it. Share it.</p></div>
<div class="foot-links"><a href="${esc(S.links.substack)}">Substack</a><a href="${esc(S.links.x)}">X</a><a href="${esc(S.links.github)}">GitHub</a></div>
<p class="muted">© 2026 ${esc(S.author)}. A public learning journal. Progress and notes are private to this browser.</p></footer>
<script src="/app.js"></script></body></html>`;

const stat = (n, l, attr = '') => `<div class="stat"><b ${attr}>${n}</b><span>${l}</span></div>`;
const statsRow = `<div class="stats">${stat(days.length, 'days published')}${stat(S.counterCode ? '…' : '–', 'readers so far', 'data-readers')}${stat(followers.toLocaleString(), 'followers across platforms')}</div>`;

// Home
write('index.html', layout('Home', `
<section class="hero"><h1>${esc(S.tagline)}</h1>
<p class="lead">A public learning journal. No pretense of instant mastery, just consistent, deliberate study, one topic at a time.</p>
<p><a class="btn" href="/roadmap">View the roadmap</a> <a class="btn ghost" href="/day/1">Start Day 1</a></p></section>
${statsRow}
<h2>Latest entries</h2>
<ol class="log">${[...days].reverse().slice(0, 10).map(d => `<li><a href="/day/${d.day}"><span class="n">Day ${d.day}</span><span class="t">${esc(d.title)}</span><span class="muted">${fmt(d.date)}</span></a></li>`).join('') || '<li class="muted">No entries yet. Add your first one in /admin.</li>'}</ol>
<h2>Follow along</h2><p>${Object.entries(S.followers).map(([k, v]) => `<a href="${esc(S.links[k])}">${k === 'x' ? 'X' : k[0].toUpperCase() + k.slice(1)}</a>: ${Number(v).toLocaleString()}`).join(' &nbsp;|&nbsp; ')}</p>
`, '/'));

// Roadmap
const dayMap = Object.fromEntries(days.map(d => [d.day, d]));
write('roadmap/index.html', layout('Roadmap', `<h1>Roadmap</h1><p class="lead">Ten stages of seven days each. Each stage builds on the previous.</p>
${STAGES.map((s, i) => `<section class="stage" id="stage-${i + 1}"><h2><span class="n">${i + 1}</span> ${esc(s)} <small class="muted">Days ${i * 7 + 1}–${i * 7 + 7}</small></h2>
<div class="cells">${[...Array(7)].map((_, j) => { const n = i * 7 + j + 1, d = dayMap[n];
  return d ? `<a class="cell" data-d="${n}" href="/day/${n}" title="${esc(d.title)}"><b>${n}</b><span>${esc(d.title)}</span></a>` : `<span class="cell off"><b>${n}</b><span>Coming soon</span></span>`; }).join('')}</div></section>`).join('')}`, '/roadmap'));

// Day pages
days.forEach(d => {
  const prev = dayMap[d.day - 1], next = dayMap[d.day + 1], stage = Math.ceil(d.day / 7);
  write(`day/${d.day}/index.html`, layout(`Day ${d.day}: ${d.title}`, `
<article data-day="${d.day}"><p class="muted"><a href="/roadmap#stage-${stage}">Stage ${stage}: ${esc(STAGES[stage - 1])}</a> | ${fmt(d.date)}</p>
<h1>Day ${d.day}: ${esc(d.title)}</h1><p class="lead">${esc(d.summary)}</p>
<label class="status">Status <select id="status"><option value="todo">Not started</option><option value="doing">In progress</option><option value="done">Completed</option></select></label>
<h2>Practical tasks</h2><ul class="tasks">${(d.tasks || []).map(t => `<li class="task"><label><input type="checkbox"> ${esc(t)}</label></li>`).join('')}</ul>
${d.reflection ? `<h2>Reflect</h2><p class="reflect">${esc(d.reflection)}</p>` : ''}
${d.body.trim() ? `<h2>Day notes</h2><div class="prose">${d.html}</div>` : ''}
<h2>Your private notes</h2><textarea id="notes" rows="8" placeholder="Markdown notes. Saved in this browser only."></textarea>
<p><button class="btn ghost" id="dl" type="button">Download notes (.md)</button></p>
<nav class="pager">${prev ? `<a href="/day/${prev.day}">&larr; Day ${prev.day}</a>` : '<span></span>'}${next ? `<a href="/day/${next.day}">Day ${next.day} &rarr;</a>` : ''}</nav></article>`, '/roadmap'));
});

// Projects
write('projects/index.html', layout('Projects', `<h1>Projects</h1><p class="lead">Things built along the way.</p>
<div class="projects">${projects.map(p => `<article class="proj"><h2>${esc(p.title)}</h2><p class="muted">${esc(p.status)} ${(p.tags || []).map(t => `<span class="tag">${esc(t)}</span>`).join('')}</p><p>${esc(p.summary)}</p>${p.link ? `<p><a href="${esc(p.link)}">View project</a></p>` : ''}</article>`).join('') || '<p class="muted">No projects yet.</p>'}</div>`, '/projects'));

// About
write('about/index.html', layout('About', `<h1>About this challenge</h1><p class="lead">The 70-Day Robotics and Embedded AI Challenge. A public learning journal.</p>
<div class="prose"><h2>Why this challenge exists</h2><p>Robotics is a real skill set, not a pile of tutorials. Building a foundation means understanding electronics, writing firmware, tuning control loops, and confronting failures honestly. This challenge does that in public. Seventy days will not make anyone an expert, but structured daily learning compounds in a way occasional reading does not.</p>
<h2>How the daily process works</h2><ol><li><b>Study the concept.</b> One topic a day, with a short description.</li><li><b>Complete the practical tasks.</b> Wire it, flash it, run it, measure it.</li><li><b>Reflect honestly.</b> Writing the answer shows what was truly understood and what only felt understood.</li><li><b>Publish.</b> Each completed day is written up here and shared online.</li></ol>
<h2>Why hardware matters</h2><p>Reading about PID control feels like understanding it. Watching a real motor oscillate because the gain is too high is understanding it. Every concept that can be demonstrated on hardware or in simulation is.</p>
<h2>Progress and notes</h2><p>Every day page has a progress tracker and a notes box. Both are private and stored in your browser (localStorage), so they do not sync across devices. Download your notes now and then.</p></div>
${statsRow}
<h2>Find it online</h2><ul><li><a href="${esc(S.links.substack)}">Substack</a>: articles and deep dives</li><li><a href="${esc(S.links.x)}">X</a>: daily thoughts and updates</li><li><a href="${esc(S.links.github)}">GitHub</a>: code and firmware</li></ul>`, '/about'));

// My Progress
write('my-progress/index.html', layout('My Progress', `<h1>My Progress</h1><p class="lead">Private to this browser.</p>
<div class="stats" id="progress-stats">${stat(0, 'completed', 'id="p-done"')}${stat(0, 'in progress', 'id="p-doing"')}${stat(0, 'not started', 'id="p-todo"')}</div>
<section id="progress"><ul class="log plain"></ul></section>
<script type="application/json" id="days-data">${JSON.stringify(days.map(d => ({ day: d.day, title: d.title }))).replace(/</g, '\\u003c')}</script>`, '/my-progress'));

// Static files
fs.cpSync(path.join(R, 'src/static'), D, { recursive: true });
console.log(`Built ${days.length} days, ${projects.length} projects.`);