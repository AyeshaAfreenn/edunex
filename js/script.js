/* EduNex — interactions: navigation, theme, filtering, modals, forms */
(function () {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const Store = window.EduStore;
  const EMAIL = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

  const navWrap = $('.nav-wrap');
  const burger = $('.burger');
  const links = $$('.nav-links a');
  const pill = $('.nav-pill');
  const toTop = $('.to-top');
  const progress = $('.progress');

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(message) {
    const el = $('.toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }

  /* ---------- Smooth scrolling ---------- */
  function scrollToSection(target) {
    document.dispatchEvent(new CustomEvent('edunex:home'));
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const target = document.getElementById(a.getAttribute('href').slice(1));
    if (!target) return;
    e.preventDefault();
    setMenu(false);
    scrollToSection(target);
  });

  /* ---------- Mobile menu ---------- */
  function setMenu(open) {
    navWrap.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  burger.addEventListener('click', () => setMenu(!navWrap.classList.contains('open')));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  document.addEventListener('click', e => { if (!e.target.closest('.nav-wrap')) setMenu(false); });
  window.addEventListener('resize', () => { if (window.innerWidth > 1080) setMenu(false); movePill(); });

  /* ---------- Sticky nav, active link, progress, back to top ---------- */
  const sections = links.map(a => document.getElementById(a.dataset.nav));
  function movePill() {
    const active = $('.nav-links a.active');
    if (!active) return;
    pill.style.width = `${active.offsetWidth}px`;
    pill.style.transform = `translateX(${active.parentElement.offsetLeft}px)`;
  }
  function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    navWrap.classList.toggle('scrolled', y > 20);
    toTop.classList.toggle('show', y > 600);
    progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

    let current = sections[0];
    sections.forEach(s => { if (s.getBoundingClientRect().top <= window.innerHeight * .4) current = s; });
    if (y >= max - 4) current = sections[sections.length - 1];
    links.forEach(a => {
      const on = a.dataset.nav === current.id;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    movePill();
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  onScroll();
  document.fonts && document.fonts.ready.then(movePill);

  /* ---------- Dark / light theme ---------- */
  const themeBtn = $('.theme-toggle');
  function labelTheme() {
    const light = document.documentElement.dataset.theme === 'light';
    themeBtn.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
    $('meta[name="theme-color"]').content = light ? '#FFFFFF' : '#080B18';
  }
  themeBtn.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    const apply = () => { document.documentElement.dataset.theme = next; labelTheme(); };
    if (document.startViewTransition) document.startViewTransition(apply); else apply();
    try { localStorage.setItem('edunex-theme', next); } catch (err) { /* storage unavailable */ }
  });
  labelTheme();

  /* ---------- Course filtering + search ---------- */
  const courses = $$('.course');
  const search = $('#courseSearch');
  let activeFilter = 'all';

  function applyFilters() {
    const term = search.value.trim().toLowerCase();
    let shown = 0;
    courses.forEach(card => {
      const text = `${card.dataset.title} ${card.dataset.instructor} ${card.dataset.level} ${$('.chip', card).textContent}`.toLowerCase();
      const level = $('#levelSelect').value;
      const match = (activeFilter === 'all' || card.dataset.category === activeFilter) && text.includes(term) && (!level || card.dataset.level === level);
      if (match) {
        shown++;
        if (card.hidden) { card.classList.add('pop'); card.addEventListener('animationend', () => card.classList.remove('pop'), { once: true }); }
      }
      card.hidden = !match;
    });
    $('#noResults').hidden = shown > 0;
    $('#courseCount').textContent = `${shown} ${shown === 1 ? 'course' : 'courses'} shown`;
  }

  function setFilter(key) {
    activeFilter = key;
    $$('.filter').forEach(b => {
      const on = b.dataset.filter === key;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    applyFilters();
  }

  function showCourse(key) {
    search.value = '';
    $('#levelSelect').value = '';
    setFilter(key);
    scrollToSection($('#courses'));
    const card = $(`.course[data-category="${key}"]`);
    card.classList.add('highlight');
    setTimeout(() => card.classList.remove('highlight'), 2500);
  }

  $$('.filter').forEach(b => b.addEventListener('click', () => setFilter(b.dataset.filter)));
  search.addEventListener('input', applyFilters);
  $('#levelSelect').addEventListener('change', applyFilters);
  $('#sortSelect').addEventListener('change', e => {
    const grid = $('.course-grid');
    const by = {
      rating: (a, b) => parseFloat($('.rating', b).textContent) - parseFloat($('.rating', a).textContent),
      short: (a, b) => parseInt(a.dataset.duration, 10) - parseInt(b.dataset.duration, 10),
      az: (a, b) => a.dataset.title.localeCompare(b.dataset.title)
    }[e.target.value];
    (by ? [...courses].sort(by) : courses).forEach(c => grid.appendChild(c));
  });
  $('#resetSearch').addEventListener('click', () => { search.value = ''; $('#levelSelect').value = ''; setFilter('all'); search.focus(); });
  $$('[data-goto]').forEach(b => b.addEventListener('click', () => showCourse(b.dataset.goto)));
  $$('[data-course]').forEach(b => b.addEventListener('click', () => showCourse(b.dataset.course)));

  /* ---------- Modals ---------- */
  function resetModal(modal) {
    const form = $('form', modal);
    if (!form) return;
    form.reset();
    form.hidden = false;
    $('.form-success', modal).hidden = true;
    $$('input', form).forEach(i => i.removeAttribute('aria-invalid'));
    $$('.error', form).forEach(n => { n.textContent = ''; });
    const sub = $('.modal-sub', modal), sw = $('.switch', modal);
    if (sub) sub.hidden = false;
    if (sw) sw.hidden = false;
  }

  function openModal(id, summary) {
    const modal = document.getElementById(id);
    $$('dialog[open]').forEach(d => d.close());
    setMenu(false);
    resetModal(modal);
    if (summary) $('[data-summary]', modal).textContent = summary;
    // logged-in students do not have to retype their details
    const user = Store.user(), form = $('form', modal);
    if (user && form && form.elements.email && /enroll|workshop/.test(form.dataset.form)) {
      form.elements.name.value = user.name;
      form.elements.email.value = user.email;
    }
    modal.showModal();
    document.body.style.overflow = 'hidden';
    const first = $$('input', modal).find(i => !i.value);
    if (first) first.focus();
  }

  $$('dialog').forEach(d => {
    d.addEventListener('close', () => { if (!$('dialog[open]')) document.body.style.overflow = ''; });
    // a click on the backdrop lands on the dialog element itself
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
  });

  let pending = '';
  document.addEventListener('click', e => {
    const opener = e.target.closest('[data-open]');
    const closer = e.target.closest('[data-close]');
    const enroll = e.target.closest('[data-enroll]');
    const register = e.target.closest('[data-register]');
    const social = e.target.closest('[data-social]');

    if (opener) openModal(opener.dataset.open);
    if (closer) closer.closest('dialog').close();
    if (enroll) {
      const c = enroll.closest('.course').dataset;
      pending = c.category;
      openModal('enrollModal', `${c.title}\n${c.instructor}, ${c.duration}, ${c.level}`);
    }
    if (register) {
      const w = register.closest('.workshop').dataset;
      pending = w.title;
      openModal('workshopModal', `${w.title}\n${w.date}, ${w.time}`);
    }
    if (social) {
      const sites = { LinkedIn: 'linkedin.com', GitHub: 'github.com', X: 'x.com', Instagram: 'instagram.com' };
      window.open(`https://${sites[social.dataset.social]}`, '_blank', 'noopener');
    }
  });

  /* ---------- Form validation ---------- */
  function validate(input) {
    const value = input.value.trim();
    const form = input.form.dataset.form;
    if (!value) return 'Please fill in this field.';
    if (input.type === 'email' && !EMAIL.test(value)) return 'Enter an email like name@example.com.';
    if (input.type === 'tel' && !/^\+?[\d\s-]{10,16}$/.test(value)) return 'Enter 10 or more digits, such as 0300 1234567.';
    if (input.type === 'password' && form === 'signup' && value.length < 8) return 'Use at least 8 characters.';
    if (input.name === 'name' && value.length < 3) return 'Enter your full name.';
    return '';
  }

  function check(input) {
    const message = validate(input);
    input.setAttribute('aria-invalid', String(Boolean(message)));
    document.getElementById(`${input.id}-err`).textContent = message;
    return !message;
  }

  const SUCCESS = {
    enroll: name => `You're enrolled, ${name}! In a live platform, your course details would arrive by email.`,
    workshop: name => `Your seat is reserved, ${name}! In a live platform, the joining link would arrive by email.`,
    login: name => `Welcome back, ${name}!`,
    signup: name => `Account created. Welcome to EduNex, ${name}!`
  };

  $$('form[data-form]').forEach(form => {
    const inputs = $$('input', form);
    inputs.forEach(i => i.addEventListener('input', () => { if (i.getAttribute('aria-invalid') === 'true') check(i); }));
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const bad = inputs.filter(i => !check(i));
      if (bad.length) { bad[0].focus(); return; }
      const modal = form.closest('dialog');
      const nameInput = $('input[name="name"]', form);
      let first = nameInput ? nameInput.value.trim().split(/\s+/)[0] : '';
      const type = form.dataset.form;
      if (type === 'login' || type === 'signup') {
        const el = form.elements;
        const result = type === 'signup'
          ? await Store.signup(el.name.value.trim(), el.email.value.trim(), el.password.value)
          : await Store.login(el.email.value.trim(), el.password.value);
        if (result.error) {
          const field = el[result.field];
          field.setAttribute('aria-invalid', 'true');
          document.getElementById(`${field.id}-err`).textContent = result.error;
          field.focus();
          return;
        }
        first = result.name.split(/\s+/)[0];
      }
      if (type === 'enroll') {
        Store.enroll(pending);
        modal.close();
        location.hash = `course/${pending}`;
        toast(`You're enrolled, ${first}!`);
        return;
      }
      if (type === 'workshop') Store.register(pending);
      $('.form-success p', modal).textContent = SUCCESS[form.dataset.form](first);
      form.hidden = true;
      ['.modal-sub', '.switch'].forEach(s => { const n = $(s, modal); if (n) n.hidden = true; });
      $('.form-success', modal).hidden = false;
      $('.form-success .btn', modal).focus();
    });
  });

  /* ---------- Newsletter ---------- */
  const news = $('#newsletterForm');
  const newsInput = $('#newsEmail');
  const newsMsg = $('#newsMsg');
  news.addEventListener('submit', e => {
    e.preventDefault();
    const value = newsInput.value.trim();
    const ok = EMAIL.test(value);
    news.classList.remove('invalid');
    void news.offsetWidth; // restart the shake animation
    news.classList.toggle('invalid', !ok);
    newsInput.setAttribute('aria-invalid', String(!ok));
    newsMsg.className = `form-msg ${ok ? 'ok' : 'bad'}`;
    newsMsg.textContent = ok
      ? 'Subscribed (demo). Watch this space for new courses!'
      : value ? 'Enter an email like name@example.com.' : 'Please enter your email address.';
    if (ok) news.reset();
  });
  newsInput.addEventListener('input', () => {
    news.classList.remove('invalid');
    newsInput.removeAttribute('aria-invalid');
    newsMsg.textContent = '';
  });

  window.EduNex = { $, $$, toast, openModal, showCourse, scrollToSection };
  $('#year').textContent = new Date().getFullYear();
})();
