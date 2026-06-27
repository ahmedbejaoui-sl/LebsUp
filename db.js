/**
 * LebsUp — Central Database (localStorage-backed)
 * Single source of truth for all app data.
 * Usage: import via <script src="db.js"></script> — exposes window.DB
 */
(function () {
  "use strict";

  const KEYS = {
    USERS: "lebsup_users",
    CURRENT: "lebsup_current_user",
    WARDROBE: "lebsup_wardrobe",       // { [userId]: { hats:[], shirts:[], pants:[], shoes:[] } }
    REVIEWS: "lebsup_reviews",          // [{ id, userId, username, text, date, likes }]
    QUESTIONS: "lebsup_questions",      // [{ id, userId, username, question, answer, date }]
    THEME: "lebsup_theme",
    INTRO: "lebsup_intro_seen",
  };

  /* ─── helpers ─────────────────────────────────────── */
  function load(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      return raw !== null ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch { return false; }
  }
  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  /* ─── USERS ─────────────────────────────────────────── */
  const Users = {
    all() { return load(KEYS.USERS, []); },

    find(email) {
      return this.all().find(u => u.email === email.toLowerCase().trim()) || null;
    },

    create({ firstName, lastName, phone, email, password, sex, weight, height, country }) {
      const users = this.all();
      const clean = email.toLowerCase().trim();
      if (users.some(u => u.email === clean)) {
        return { ok: false, error: "Email already registered." };
      }
      const user = {
        id: uid(), firstName, lastName, phone,
        email: clean, password, sex, weight, height, country,
        style: null, profileImage: null, createdAt: new Date().toISOString(),
      };
      users.push(user);
      save(KEYS.USERS, users);
      return { ok: true, user };
    },

    update(userId, patch) {
      const users = this.all();
      const i = users.findIndex(u => u.id === userId);
      if (i === -1) return false;
      users[i] = { ...users[i], ...patch };
      save(KEYS.USERS, users);
      // keep currentUser in sync
      const cur = Session.get();
      if (cur && cur.id === userId) Session.set(users[i]);
      return true;
    },

    updatePassword(userId, newPassword) {
      return this.update(userId, { password: newPassword });
    },
  };

  /* ─── SESSION ────────────────────────────────────────── */
  const Session = {
    get() { return load(KEYS.CURRENT, null); },
    set(user) {
      // store without password for safety
      const { password: _, ...safe } = user;
      save(KEYS.CURRENT, safe);
    },
    clear() { localStorage.removeItem(KEYS.CURRENT); },
    isLoggedIn() { return this.get() !== null; },
  };

  /* ─── AUTH ───────────────────────────────────────────── */
  const Auth = {
    login(email, password) {
      const user = Users.find(email);
      if (!user) return { ok: false, error: "No account found with this email." };
      if (user.password !== password) return { ok: false, error: "Incorrect password." };
      Session.set(user);
      return { ok: true, user };
    },
    logout() { Session.clear(); },
    requireLogin(redirectTo = "login.html") {
      if (!Session.isLoggedIn()) { window.location.href = redirectTo; return false; }
      return true;
    },
  };

  /* ─── WARDROBE ───────────────────────────────────────── */
  const Wardrobe = {
    _key(userId) { return `${KEYS.WARDROBE}_${userId}`; },
    _empty() { return { hats: [], shirts: [], pants: [], shoes: [] }; },

    get(userId) { return load(this._key(userId), this._empty()); },

    addItem(userId, category, dataUrl) {
      const w = this.get(userId);
      if (!w[category]) w[category] = [];
      w[category].push({ id: uid(), dataUrl, addedAt: new Date().toISOString() });
      save(this._key(userId), w);
      return true;
    },

    removeItem(userId, category, itemId) {
      const w = this.get(userId);
      if (!w[category]) return false;
      w[category] = w[category].filter(i => i.id !== itemId);
      save(this._key(userId), w);
      return true;
    },

    clear(userId) { save(this._key(userId), this._empty()); },
  };

  /* ─── REVIEWS / QUESTIONS ───────────────────────────── */
  const Community = {
    allReviews() { return load(KEYS.REVIEWS, []); },
    addReview({ userId, username, text }) {
      const reviews = this.allReviews();
      const r = { id: uid(), userId, username, text, date: new Date().toISOString(), likes: 0 };
      reviews.unshift(r);
      save(KEYS.REVIEWS, reviews);
      return r;
    },
    likeReview(reviewId) {
      const reviews = this.allReviews();
      const r = reviews.find(r => r.id === reviewId);
      if (r) { r.likes = (r.likes || 0) + 1; save(KEYS.REVIEWS, reviews); }
    },

    allQuestions() { return load(KEYS.QUESTIONS, []); },
    addQuestion({ userId, username, question }) {
      const questions = this.allQuestions();
      const q = { id: uid(), userId, username, question, answer: null, date: new Date().toISOString() };
      questions.unshift(q);
      save(KEYS.QUESTIONS, questions);
      return q;
    },
  };

  /* ─── THEME ─────────────────────────────────────────── */
  const Theme = {
    get() { return load(KEYS.THEME, "light"); },
    set(t) { save(KEYS.THEME, t); },
    apply() {
      if (this.get() === "dark") document.documentElement.setAttribute("data-theme", "dark");
      else document.documentElement.removeAttribute("data-theme");
    },
    toggle() {
      const next = this.get() === "dark" ? "light" : "dark";
      this.set(next); this.apply(); return next;
    },
  };

  /* ─── INTRO ─────────────────────────────────────────── */
  const Intro = {
    seen() { return !!load(KEYS.INTRO, false); },
    markSeen() { save(KEYS.INTRO, true); },
  };

  /* ─── EXPOSE ─────────────────────────────────────────── */
  window.DB = { Users, Session, Auth, Wardrobe, Community, Theme, Intro, uid };

})();
