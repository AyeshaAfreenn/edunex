/* EduNex — full pages: #profile, #instructor/<id>, #course/<key> */
(function () {
  'use strict';
  const { $, $$, toast, SYLLABUS, courses, workshops, calendar, toggleWish, showCourse } = window.EduNex;
  const Store = window.EduStore;
  const page = $('#page');

  // sample profiles, matching the rest of the demo content
  const PEOPLE = {
    sarah: { name: 'Dr. Sarah Ahmed', role: 'AI Research Lead', course: 'ai', years: 11,
      about: 'Sarah teaches machine learning with a focus on models that are useful and responsible.',
      skills: ['Machine learning', 'Deep learning', 'Python', 'Responsible AI'],
      work: ['AI Research Lead: leads applied machine learning projects', 'Data Scientist: built forecasting and recommendation models', 'PhD in Computer Science (machine learning)'] },
    ali: { name: 'Muhammad Ali', role: 'Senior Full Stack Engineer', course: 'web', years: 9,
      about: 'Ali has shipped web platforms for startups and mentors developers through real projects.',
      skills: ['JavaScript', 'APIs', 'Databases', 'Cloud deployment'],
      work: ['Senior Full Stack Engineer: designs and ships web platforms', 'Back-end Developer: built APIs and payment flows', 'BS in Software Engineering'] },
    ayesha: { name: 'Ayesha Khan', role: 'Product Design Mentor', course: 'design', years: 7,
      about: 'Ayesha helps beginners turn rough sketches into clear, confident interface design.',
      skills: ['User research', 'Wireframing', 'Figma', 'Design systems'],
      work: ['Product Design Mentor: coaches new designers', 'UI/UX Designer: designed mobile and web products', 'Bachelor of Design'] },
    usman: { name: 'Usman Tariq', role: 'Cybersecurity Specialist', course: 'cyber', years: 8,
      about: 'Usman shows students how attacks work so they can build stronger defences.',
      skills: ['Network security', 'System hardening', 'Ethical hacking', 'Incident response'],
      work: ['Cybersecurity Specialist: runs security audits', 'Network Administrator: secured company networks', 'BS in Computer Science'] }
  };

  // one entry per module: lessons, then the practice task
  const CONTENT = {
    ai: [[['Python essentials: lists, functions and NumPy arrays', 'Cleaning data: handle missing values and duplicates', 'Splitting data into training and test sets'], 'Clean a student-marks dataset and chart three findings.'],
      [['Linear regression: predict a number from features', 'Logistic regression: predict a category', 'Measuring error, precision and recall'], 'Build a house-price or spam classifier and report its score.'],
      [['Neurons, layers and activation functions', 'Training with gradient descent', 'Spotting and reducing overfitting'], 'Train a network that recognises handwritten digits.'],
      [['Saving and loading a model', 'Serving predictions through an API', 'Checking for bias and monitoring results'], 'Deploy your best model and demo it.']],
    web: [[['Semantic HTML and accessible forms', 'Responsive layouts with Flexbox and Grid', 'JavaScript events and the DOM'], 'Build a responsive portfolio page.'],
      [['How HTTP requests and responses work', 'Designing REST routes', 'Validating input and handling errors'], 'Write an API for a to-do list.'],
      [['Tables, keys and relationships', 'Reading and writing data safely', 'Password hashing and sessions'], 'Add sign up and log in to your API.'],
      [['Version control with Git', 'Testing before release', 'Hosting and environment settings'], 'Publish a full web app and share its link.']],
    design: [[['Hierarchy, alignment and contrast', 'Choosing and pairing typefaces', 'Building an accessible colour palette'], 'Redesign a cluttered poster.'],
      [['Interviewing users', 'Writing personas and user journeys', 'Low-fidelity wireframes'], 'Interview three people and wireframe a solution.'],
      [['Components and auto layout in Figma', 'Linking screens into a flow', 'Running a usability test'], 'Make a clickable app prototype and test it.'],
      [['Telling the story of a project', 'Showing before and after decisions', 'Preparing files for developers'], 'Publish one portfolio case study.']],
    cyber: [[['IP addresses, ports and protocols', 'Common threats: phishing and malware', 'Reading a simple risk assessment'], 'Map your home network and list its risks.'],
      [['Updates and least privilege', 'Firewalls and secure settings', 'Backups and multi-factor sign-in'], 'Write and apply a hardening checklist on a test machine.'],
      [['Rules, permission and legal scope', 'Scanning a lab system you own', 'Reporting a weakness responsibly'], 'Find and report one issue in a practice lab.'],
      [['Planning an audit', 'Collecting evidence', 'Ranking and explaining fixes'], 'Deliver a security audit report for a sample company.']]
  };

  const el = (tag, props = {}, ...kids) => {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...kids.flat().filter(Boolean));
    return n;
  };
  const btn = (text, onclick, className = 'btn btn-outline') => el('button', { type: 'button', textContent: text, onclick, className });
  const link = (text, href, className = 'linklike') => el('a', { textContent: text, href, className });
  const list = items => el('ul', {}, items.map(t => el('li', { textContent: t })));
  const h2 = t => el('h2', { textContent: t });
  const p = (t, className = 'desc') => el('p', { textContent: t, className });
  const idOf = name => Object.keys(PEOPLE).find(k => PEOPLE[k].name === name);

  function progressRow(key, done) {
    const bar = el('progress', { max: 4, value: done.length });
    bar.setAttribute('aria-label', `${courses[key].title} progress`);
    return [bar, p(`${done.length * 25}% complete, ${done.length} of 4 modules`)];
  }

  let openModule = null;
  function coursePage(key) {
    const c = courses[key], done = Store.data().courses[key];
    const enroll = () => $(`.course[data-category="${key}"] [data-enroll]`).click();
    const next = [0, 1, 2, 3].find(i => done && !done.includes(i));
    const open = openModule ?? next ?? 0;
    return [el('h1', { textContent: c.title }),
      el('p', { className: 'desc' }, link(c.instructor, `#instructor/${idOf(c.instructor)}`), `, ${c.weeks} weeks, ${c.level}, rated ${c.rating}`),
      ...(done ? [h2('My progress'), ...progressRow(key, done)] : [p('Enroll to open the lessons and track your progress.'), btn('Enroll Now', enroll, 'btn btn-shimmer')]),
      h2('Course outline'),
      ...SYLLABUS[key].map((title, i) => {
        const [lessons, task] = CONTENT[key][i], finished = done && done.includes(i);
        const d = el('details', { className: 'row', open: i === open },
          el('summary', { textContent: `Module ${i + 1}: ${title}${finished ? ' ✓' : ''}` }),
          ...(done ? [list(lessons), p(`Practice task: ${task}`),
            btn(finished ? 'Mark as not done' : 'Mark module complete', () => {
              const data = Store.data(), mine = data.courses[key];
              data.courses[key] = finished ? mine.filter(n => n !== i) : [...mine, i];
              openModule = finished ? i : null;
              Store.save(data);
              if (data.courses[key].length === 4) toast('Course complete. Great work!');
            })] : [p(`${lessons.length} lessons and 1 practice task`)]));
        return d;
      }),
      done && btn('Leave course', () => {
        if (!window.confirm('Leave this course and erase its progress?')) return;
        const data = Store.data(); delete data.courses[key]; Store.save(data);
      }, 'linklike')];
  }

  function instructorPage(id) {
    const t = PEOPLE[id], c = courses[t.course];
    return [el('div', { className: 'hero-row' },
        el('img', { src: `assets/images/instructor-${id}.svg`, alt: `Illustrated portrait of ${t.name}` }),
        el('div', {}, el('h1', { textContent: t.name }), p(t.role, 'role'), p(`${t.years} years of experience`))),
      h2('About'), p(t.about),
      h2('Areas of expertise'), list(t.skills),
      h2('Experience and education'), list(t.work),
      h2('Course'), el('div', { className: 'row' }, el('h3', { textContent: c.title }), p(`${c.weeks} weeks, ${c.level}`), link('View course', `#course/${t.course}`)),
      ...workshops.filter(w => $$('.workshop').some(n => n.dataset.title === w.title && n.textContent.includes(t.name)))
        .flatMap(w => [h2('Upcoming workshop'), p(`${w.title}: ${w.date}, ${w.time}`)])];
  }

  function profilePage() {
    const user = Store.user(), data = Store.data();
    const mine = Object.keys(data.courses).filter(k => courses[k]);
    const saved = data.wishlist.filter(k => courses[k]);
    const seats = workshops.filter(w => data.workshops.includes(w.title));
    const finished = mine.reduce((n, k) => n + data.courses[k].length, 0);
    const empty = (text, label, go) => el('div', {}, p(text), btn(label, go));
    return [el('h1', { textContent: user ? user.name : 'My profile' }),
      p(user ? user.email : 'You are browsing as a guest. Create an account to keep your courses under your name.'),
      !user && el('p', {}, btn('Create account', () => window.EduNex.openModal('signupModal'), 'btn btn-shimmer'), ' ', btn('Log in', () => window.EduNex.openModal('loginModal'))),
      p(`Courses: ${mine.length}. Modules completed: ${finished}. Workshop seats: ${seats.length}.`),
      h2('My courses'),
      mine.length ? el('div', { className: 'grid2' }, mine.map(k => el('div', { className: 'row' }, el('h3', { textContent: courses[k].title }), ...progressRow(k, data.courses[k]), link('Continue learning', `#course/${k}`))))
        : empty('You have not enrolled in a course yet.', 'Browse courses', () => showCourse('all')),
      h2('Saved courses'),
      saved.length ? el('div', { className: 'grid2' }, saved.map(k => el('div', { className: 'row' }, el('h3', { textContent: courses[k].title }),
        el('div', { className: 'row-actions' }, link('View course', `#course/${k}`), btn('Remove', () => toggleWish(k), 'linklike')))))
        : p('Tap the heart on a course to save it here.'),
      h2('My workshops'),
      seats.length ? el('div', { className: 'grid2' }, seats.map(w => el('div', { className: 'row' }, el('h3', { textContent: w.title }), p(`${w.date}, ${w.time}`),
        el('div', { className: 'row-actions' }, btn('Add to calendar', () => calendar(w), 'linklike'), btn('Cancel seat', () => {
          const d = Store.data(); d.workshops = d.workshops.filter(x => x !== w.title); Store.save(d);
        }, 'linklike')))))
        : p('No workshop seats reserved yet.')];
  }

  let homeY = 0;
  function view() {
    const [type, id] = location.hash.slice(1).split('/');
    if (type === 'profile') return profilePage();
    if (type === 'instructor' && Object.hasOwn(PEOPLE, id)) return instructorPage(id);
    if (type === 'course' && Object.hasOwn(courses, id)) return coursePage(id);
    return null;
  }
  function render(moved) {
    const content = view(), was = !page.hidden;
    if (content && !was) homeY = window.scrollY;
    document.body.classList.toggle('paged', Boolean(content));
    page.hidden = !content;
    if (!content) {
      if (was) window.scrollTo({ top: homeY, behavior: 'instant' });
      document.title = 'EduNex – Learn Today. Lead Tomorrow.';
      return;
    }
    page.replaceChildren(...[moved && btn('← Back', () => (history.length > 1 ? history.back() : leave()), 'linklike'), ...content].filter(Boolean));
    document.title = `${$('h1', page).textContent} – EduNex`;
    if (moved) { window.scrollTo({ top: 0, behavior: 'instant' }); page.focus({ preventScroll: true }); }
  }
  function leave() {
    if (page.hidden) return;
    history.pushState(null, '', location.pathname + location.search);
    homeY = 0;
    render();
  }

  window.addEventListener('hashchange', () => { openModule = null; $$('dialog[open]').forEach(d => d.close()); render(true); });
  window.addEventListener('popstate', () => { if (!location.hash) render(); });
  document.addEventListener('edunex:home', leave);
  // before the smooth-scroll handler runs, bring the home page back
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (a && document.getElementById(a.getAttribute('href').slice(1))) leave();
  }, true);
  // redraw the open page when saved data changes, keeping the scroll position
  document.addEventListener('edunex:change', () => {
    if (page.hidden) return;
    const y = window.scrollY;
    render(true);
    window.scrollTo({ top: y, behavior: 'instant' });
  });

  $$('.instructor').forEach(card => {
    const name = $('h3', card).textContent, href = `#instructor/${idOf(name)}`;
    $('h3', card).replaceChildren(el('a', { href, textContent: name }));
    card.addEventListener('click', e => { if (!e.target.closest('a, button')) location.hash = href; });
  });
  $$('.course').forEach(card => {
    const h = $('h3', card);
    h.replaceChildren(el('a', { href: `#course/${card.dataset.category}`, textContent: h.textContent }));
  });
  render(true);
})();
