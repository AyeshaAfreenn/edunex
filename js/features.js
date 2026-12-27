/* EduNex — account menu, My Learning, wishlist, syllabus, course finder,
   compare, quick search, calendar export and colour themes */
(function () {
  'use strict';

  const { $, $$, toast, openModal, showCourse, scrollToSection } = window.EduNex;
  const Store = window.EduStore;

  const SYLLABUS = {
    ai: ['Python and data preparation', 'Regression and classification', 'Neural networks', 'Capstone: deploy a model'],
    web: ['HTML, CSS and JavaScript', 'Server and APIs', 'Databases and authentication', 'Capstone: ship a web app'],
    design: ['Design principles and type', 'User research and wireframes', 'Prototyping', 'Capstone: portfolio case study'],
    cyber: ['Networks and threats', 'System hardening', 'Ethical hacking basics', 'Capstone: security audit']
  };

  // course details come straight from the cards, so there is one source of truth
  const courses = {};
  $$('.course').forEach(card => {
    const d = card.dataset;
    courses[d.category] = { key: d.category, title: d.title, instructor: d.instructor, weeks: parseInt(d.duration, 10), level: d.level, rating: $('.rating', card).textContent.trim() };
  });
  const workshops = $$('.workshop').map(c => ({ ...c.dataset, iso: $('time', c).getAttribute('datetime') }));

  /* small DOM builder: text is always inserted as text, never as HTML */
  function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children.filter(Boolean));
    return node;
  }
  const button = (text, className, onclick) => el('button', { type: 'button', textContent: text, className, onclick });
  const body = id => $(`#${id} .modal-body`);
  const close = () => $$('dialog[open]').forEach(d => d.close());

  /* ---------- Account menu ---------- */
  const userBox = $('.user'), userBtn = $('.user-btn'), menu = $('.user-menu');
  const setUserMenu = open => { menu.hidden = !open; userBtn.setAttribute('aria-expanded', String(open)); };

  function refresh() {
    const user = Store.user(), data = Store.data();
    userBox.hidden = !user;
    $$('.nav-actions > [data-open]').forEach(b => { b.hidden = Boolean(user); });
    if (user) {
      $('.user-name').textContent = user.name.split(/\s+/)[0];
      $('.user-initial').textContent = user.name[0].toUpperCase();
      $('.user-email').textContent = user.email;
    } else setUserMenu(false);
    $$('[data-wish]').forEach(b => b.setAttribute('aria-pressed', String(data.wishlist.includes(b.dataset.wish))));
    $$('.course').forEach(c => {
      const done = data.courses[c.dataset.category];
      $('[data-enroll]', c).textContent = done ? 'Continue learning' : 'Enroll Now';
    });
  }
  document.addEventListener('edunex:change', refresh);
  window.addEventListener('storage', refresh);   // keeps other tabs in step

  userBtn.addEventListener('click', () => setUserMenu(menu.hidden));
  $('#logoutBtn').addEventListener('click', () => { Store.logout(); toast('You have logged out.'); });
  $('#deleteBtn').addEventListener('click', () => {
    if (window.confirm('Delete this account and its saved courses from this browser?')) {
      Store.remove();
      toast('Account deleted from this browser.');
    }
  });

  /* ---------- My Learning ---------- */
  function toggleWish(key) {
    const d = Store.data(), saved = d.wishlist.includes(key);
    d.wishlist = saved ? d.wishlist.filter(k => k !== key) : [...d.wishlist, key];
    Store.save(d);
    toast(saved ? 'Removed from saved courses.' : 'Course saved. Find it in your profile.');
  }

  function openLearning() {
    setUserMenu(false);
    close();
    location.hash = 'profile';
  }

  /* ---------- Syllabus ---------- */
  function details(key) {
    const c = courses[key];
    openModal('detailsModal');
    body('detailsModal').replaceChildren(
      el('p', { className: 'modal-sub', textContent: `${c.title}\n${c.instructor}, ${c.weeks} weeks, ${c.level}` }),
      el('div', { className: 'row' }, ...SYLLABUS[key].map((m, i) => el('p', { textContent: `Module ${i + 1}: ${m}` }))),
      button('Go to course', 'btn btn-shimmer btn-block', () => { close(); showCourse(key); }));
  }

  /* ---------- Course finder ---------- */
  const QUESTIONS = [
    ['What would you love to make?', [['Smart apps that learn from data', 'ai'], ['Websites and web apps', 'web'], ['Beautiful interfaces and visuals', 'design'], ['Safer systems and networks', 'cyber']]],
    ['How much experience do you have?', [['I am just starting', 'Beginner'], ['I know the basics', 'Intermediate'], ['I am confident', 'Advanced']]],
    ['How long do you want to study?', [['Up to 10 weeks', 10], ['I can do longer', 99]]]
  ];
  function finder(step = 0, answers = []) {
    const box = body('finderModal');
    if (step < QUESTIONS.length) {
      const [question, options] = QUESTIONS[step];
      box.replaceChildren(el('p', { className: 'modal-sub', textContent: `Question ${step + 1} of 3\n${question}` }),
        ...options.map(([text, value]) => button(text, 'option', () => finder(step + 1, [...answers, value]))));
      return;
    }
    // interest matters most; level and length are reported honestly if they differ
    const [interest, level, weeks] = answers, c = courses[interest];
    const notes = [];
    if (c.level !== level) notes.push(`It is rated ${c.level}, so compare that with your experience.`);
    if (c.weeks > weeks) notes.push(`It runs ${c.weeks} weeks, longer than you wanted.`);
    box.replaceChildren(
      el('p', { className: 'modal-sub', textContent: 'Your best match' }),
      el('div', { className: 'row' }, el('h3', { textContent: c.title }),
        el('p', { className: 'desc', textContent: `${c.weeks} weeks with ${c.instructor}. ${notes.join(' ') || 'It fits your level and time.'}` })),
      button('Show me this course', 'btn btn-shimmer btn-block', () => { close(); showCourse(c.key); }),
      button('Start again', 'option', () => finder()));
  }

  /* ---------- Compare ---------- */
  const bar = $('.compare-bar');
  const picked = () => $$('[data-compare]:checked').map(b => b.dataset.compare);
  function updateBar() {
    const n = picked().length;
    bar.hidden = !n;
    $('span', bar).textContent = n < 2 ? 'Pick one more course' : `${n} courses selected`;
    $('#compareBtn').disabled = n < 2;
  }
  $$('[data-compare]').forEach(box => box.addEventListener('change', () => {
    if (picked().length > 3) { box.checked = false; toast('You can compare up to 3 courses.'); }
    updateBar();
  }));
  $('#compareClear').addEventListener('click', () => { $$('[data-compare]').forEach(b => { b.checked = false; }); updateBar(); });
  $('#compareBtn').addEventListener('click', () => {
    if (picked().length < 2) return toast('Pick at least two courses.');
    const list = picked().map(k => courses[k]);
    openModal('compareModal');
    const rows = [['Course', 'title'], ['Instructor', 'instructor'], ['Weeks', 'weeks'], ['Level', 'level'], ['Rating', 'rating']]
      .map(([label, field]) => el('tr', {}, el('th', { textContent: label }), ...list.map(c => el('td', { textContent: c[field] }))));
    body('compareModal').replaceChildren(el('div', { className: 'table-wrap' }, el('table', {}, ...rows)));
  });

  /* ---------- Quick search (Ctrl + K) ---------- */
  const go = id => () => { close(); scrollToSection(document.getElementById(id)); };
  const commands = [
    ...Object.values(courses).map(c => [`Course: ${c.title}`, () => { close(); showCourse(c.key); }]),
    ['Find my course', () => { openModal('finderModal'); finder(); }],
    ['My profile', () => openLearning()],
    ['Switch light or dark mode', () => { close(); $('.theme-toggle').click(); }],
    ['Go to Categories', go('categories')], ['Go to Instructors', go('instructors')],
    ['Go to Workshops', go('workshops')], ['Go to Contact', go('contact')]
  ];
  function quickSearch() {
    openModal('paletteModal');
    const input = el('input', { type: 'text', placeholder: 'Type a course or action, then press Enter' });
    input.setAttribute('aria-label', 'Quick search');
    const results = el('div', { className: 'results' });
    let matches = [], index = 0;
    const paint = () => $$('.option', results).forEach((b, i) => { b.classList.toggle('selected', i === index); if (i === index) b.scrollIntoView({ block: 'nearest' }); });
    const render = () => {
      matches = commands.filter(([name]) => name.toLowerCase().includes(input.value.trim().toLowerCase()));
      index = 0;
      results.replaceChildren(...matches.map(([name, run]) => button(name, 'option', run)));
      if (!matches.length) results.append(el('p', { className: 'modal-sub', textContent: 'Nothing matches. Try "web" or "workshops".' }));
      paint();
    };
    input.addEventListener('input', render);
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        index = (index + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % (matches.length || 1);
        paint();
      }
      if (e.key === 'Enter' && matches[index]) { e.preventDefault(); matches[index][1](); }
    });
    body('paletteModal').replaceChildren(input, results);
    render();
    input.focus();
  }
  $('#paletteBtn').addEventListener('click', quickSearch);
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); quickSearch(); }
  });

  /* ---------- Calendar file (.ics) ---------- */
  function calendar(w) {
    // "10:00 AM – 1:00 PM PKT" -> UTC stamps (PKT is UTC+5)
    const [from, to] = w.time.match(/\d{1,2}:\d{2} [AP]M/g).map(t => {
      let [h, m] = t.split(/[: ]/).map(Number);
      h = (h % 12) + (t.endsWith('PM') ? 12 : 0) - 5;
      return `${w.iso.replace(/-/g, '')}T${String(h).padStart(2, '0')}${String(m).padStart(2, '0')}00Z`;
    });
    const text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//EduNex//Demo//EN', 'BEGIN:VEVENT', `UID:${from}@edunex.example`,
      `DTSTAMP:${from}`, `DTSTART:${from}`, `DTEND:${to}`, `SUMMARY:EduNex: ${w.title}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const link = el('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/calendar' })), download: 'edunex-workshop.ics' });
    link.click();
    URL.revokeObjectURL(link.href);
    toast('Calendar file downloaded.');
  }

  /* ---------- Colour themes ---------- */
  const ACCENTS = { blue: 'Corporate blue', emerald: 'Emerald', original: 'Pastel lavender' };
  $('#accentBtn').addEventListener('click', () => {
    const keys = Object.keys(ACCENTS), root = document.documentElement;
    const next = keys[(keys.indexOf(root.dataset.accent) + 1) % keys.length];
    root.dataset.accent = next;
    try { localStorage.setItem('edunex-accent', next); } catch (e) { /* storage blocked */ }
    toast(`Colour theme: ${ACCENTS[next]}`);
  });

  /* ---------- Shared click handling ---------- */
  document.addEventListener('click', e => {
    const t = s => e.target.closest(s);
    if (t('[data-wish]')) toggleWish(t('[data-wish]').dataset.wish);
    if (t('[data-details]')) details(t('[data-details]').dataset.details);
    if (t('[data-learning]')) openLearning(t('[data-learning]').dataset.learning);
    if (t('[data-finder]')) { openModal('finderModal'); finder(); }
    if (t('[data-ics]')) calendar(workshops.find(w => w.title === t('.workshop').dataset.title));
    if (!t('.user')) setUserMenu(false);
  });
  // "Continue learning" opens the dashboard instead of the enroll form
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-enroll]');
    if (b && Store.data().courses[b.closest('.course').dataset.category]) {
      e.stopPropagation();
      openLearning();
    }
  }, true);

  Object.assign(window.EduNex, { SYLLABUS, courses, workshops, calendar, toggleWish });
  refresh();
})();
