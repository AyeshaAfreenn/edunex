/* EduNex — local accounts and saved data (this browser only, no server).
   This is a front-end demo: it is not real security. */
window.EduStore = (function () {
  'use strict';

  const memory = {};   // fallback when storage is blocked
  const read = (key, fallback) => {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return key in memory ? memory[key] : fallback; }
  };
  const write = (key, value) => {
    memory[key] = value;
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* keep in memory */ }
  };
  const empty = () => ({ courses: {}, workshops: [], wishlist: [] });
  const changed = () => document.dispatchEvent(new CustomEvent('edunex:change'));

  // passwords are never saved as plain text
  async function hash(text) {
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 5381;   // only for insecure origins, e.g. opening via a LAN address
    for (const ch of text) h = (h * 33) ^ ch.codePointAt(0);
    return String(h >>> 0);
  }

  const users = () => read('edunex-users', {});
  const session = () => read('edunex-session', null);

  function user() {
    const email = session(), account = users()[email];
    return account ? { email, name: account.name } : null;
  }

  function data() {
    const account = users()[session()];
    return account ? account.data : read('edunex-guest', empty());
  }

  function save(next) {
    const all = users(), email = session();
    if (all[email]) { all[email].data = next; write('edunex-users', all); }
    else write('edunex-guest', next);
    changed();
  }

  // anything saved before logging in moves into the account
  function start(email) {
    const guest = read('edunex-guest', empty()), all = users(), mine = all[email].data;
    mine.courses = { ...guest.courses, ...mine.courses };
    mine.workshops = [...new Set([...mine.workshops, ...guest.workshops])];
    mine.wishlist = [...new Set([...mine.wishlist, ...guest.wishlist])];
    write('edunex-users', all);
    write('edunex-guest', empty());
    write('edunex-session', email);
    changed();
  }

  return {
    user, data, save,
    async signup(name, email, password) {
      email = email.toLowerCase();
      const all = users();
      if (all[email]) return { error: 'This email already has an account. Log in instead.', field: 'email' };
      const salt = Math.random().toString(36).slice(2);
      all[email] = { name, salt, hash: await hash(salt + password), data: empty() };
      write('edunex-users', all);
      start(email);
      return { name };
    },
    async login(email, password) {
      email = email.toLowerCase();
      const account = users()[email];
      if (!account) return { error: 'No account found in this browser. Create one first.', field: 'email' };
      if (await hash(account.salt + password) !== account.hash) return { error: 'That password is not correct.', field: 'password' };
      start(email);
      return { name: account.name };
    },
    logout() { write('edunex-session', null); changed(); },
    remove() {
      const all = users();
      delete all[session()];
      write('edunex-users', all);
      this.logout();
    },
    enroll(key) {
      const d = data();
      if (!d.courses[key]) d.courses[key] = [];   // list of finished modules
      save(d);
    },
    register(title) {
      const d = data();
      if (!d.workshops.includes(title)) d.workshops.push(title);
      save(d);
    }
  };
})();
