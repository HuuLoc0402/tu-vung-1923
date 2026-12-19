'use strict';

/* =========================================================
   1923 Từ - luyện nói từ vựng tiếng Anh
   Dữ liệu: words.js (WORDS = [en, ipa, vi, ví dụ, dịch ví dụ, nhóm gốc, bài])
   và phrases.js (100 cụm từ giao tiếp), cau96.js (96 câu giao tiếp), cau79.js (79 câu giao tiếp), cau5000.js (các phần câu giao tiếp bài 6-17), tất cả nối vào cuối WORDS
   Lưu tiến độ trong localStorage của từng máy.
   ========================================================= */

const APP_VERSION = '2.6.0';
const STORE_KEY = 'tu1923:v2';
const OLD_STORE_KEY = 'tu1923:v1'; // cách chia 6 cấp cũ: chỉ lấy lại cài đặt
/* 13 cấp (từ bản 2.4.4; trước đó 8 cấp). Cấp 1, 2 giữ đúng bài như file gốc.
   Cấp 3 trong file (Thông dụng, 720 từ, bài 55-126) chia đều 3 cấp 240 / 240 / 240, đánh dấu 240A, 240B, 240C (chủ nhân chốt 2026-11-16).
   Từ bản 2.4.2 lấy đúng thứ tự bài từ trên xuống, không trộn nữa: 240A bài 55-78, 240B bài 79-102, 240C bài 103-126 (chủ nhân chốt 2026-11-17).
   Cấp 4 trong file (Mở rộng, 659 từ, bài 127-192) chia 3 cấp 220 / 220 / 219, đánh dấu 220A, 220B, 219.
   Từ bản 2.4.2 cũng lấy đúng thứ tự bài: 220A bài 127-148, 220B bài 149-170, 219 bài 171-192 (bài 192 có 9 từ) (chủ nhân chốt 2026-11-17).
   Từ bản 2.4.1 cấp gọi theo số từ thay cho số 1-8: 271, 273, 240A, 240B, 240C, 220A, 220B, 219 (chủ nhân chốt 2026-11-17).
   Từ bản 2.4.4 (chủ nhân chốt 2026-11-19) chia nhỏ thêm, vẫn theo đúng thứ tự từ trong file, cắt theo số từ (có chỗ cắt giữa một bài):
   240A giữ nguyên; 240B thành 119 + 121; 240C thành 118 + 122; 220A thành 111 + 109; 220B thành 112 + 108; 219 thành 113 + 106
   (chủ nhân chọn 113 + 106 để không trùng số với cấp khác). 240A bỏ chữ A, gọi là 240. Tổng 13 cấp, không cấp nào trùng tên.
   Cấp chia ra từ cùng một cấp cũ dùng chung màu của cấp cũ.
   Không cấp nào trộn nữa; seededShuffle chỉ còn để dành. Trong lúc kiểm tra thứ tự hỏi vẫn xáo. */
const LEVEL_GROUPS = [
  { name: 'Nền tảng', groups: [0], parts: 1, fileRef: 'Cấp 1', desc: 'Từ chức năng và từ cốt lõi nhất (the, have, go, family...)' },
  { name: 'Đời sống', groups: [1], parts: 1, fileRef: 'Cấp 2', desc: 'Đồ vật, món ăn, thời gian, tính từ và động từ hằng ngày' },
  { name: 'Thông dụng', groups: [2, 3], sizes: [240, 119, 121, 118, 122], labels: ['240', '119', '121', '118', '122'], colors: [2, 3, 3, 4, 4], inOrder: true, fileRef: 'Cấp 3', desc: 'Từ hay gặp trong công việc, tin tức, giao tiếp' },
  { name: 'Mở rộng', groups: [4, 5], sizes: [111, 109, 112, 108, 113, 106], labels: ['111', '109', '112', '108', '113', '106'], colors: [5, 5, 6, 6, 7, 7], inOrder: true, fileRef: 'Cấp 4', desc: 'Từ đời thường và công việc nâng cao hơn' },
];
const LEVEL_COLORS = [
  ['#22c1a3', '#1a9e86'], ['#3fa9f5', '#2b7fd4'], ['#7c6ff2', '#5b4fe0'], ['#a855f7', '#8b3fe0'],
  ['#d946ef', '#b832cc'], ['#f97316', '#e0590a'], ['#e5484d', '#c22f3b'], ['#c2410c', '#9a3412'],
];

const W = (i) => ({ i, en: WORDS[i][0], ipa: WORDS[i][1], vi: WORDS[i][2], ex: WORDS[i][3], exVi: WORDS[i][4], src: WORD_SOURCES[WORDS[i][5]] });

function seededShuffle(arr, seed) {
  let s = seed >>> 0;
  const rnd = () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const LEVELS = [];
for (const g of LEVEL_GROUPS) {
  const pool = [];
  WORDS.forEach((w, i) => { if (g.groups.includes(w[5])) pool.push(i); });
  const lessons = pool.map((i) => WORDS[i][6]);
  const lessonFrom = Math.min(...lessons), lessonTo = Math.max(...lessons);
  if (g.sizes) { g.parts = g.sizes.length; if (g.sizes.reduce((a, b) => a + b, 0) !== pool.length) throw new Error(`Chia ${g.name} lệch số từ`); }
  const shuffled = g.parts > 1 && !g.inOrder; // inOrder: chia theo đúng thứ tự bài trong file
  const mixed = shuffled ? seededShuffle(pool, g.seed) : pool;
  const base = Math.floor(mixed.length / g.parts), extra = mixed.length % g.parts;
  let at = 0;
  for (let p = 0; p < g.parts; p++) {
    const size = g.sizes ? g.sizes[p] : base + (p < extra ? 1 : 0);
    const items = mixed.slice(at, at + size); at += size;
    const n = LEVELS.length + 1;
    const partLabel = g.parts > 1 ? (g.labels ? g.labels[p] : `Phần ${p + 1}`) : '';
    const code = g.labels ? g.labels[p] : String(size); // tên cấp theo số từ: 271, 240A...
    const own = items.map((i) => WORDS[i][6]); // chia theo thứ tự thì mỗi cấp có khoảng bài riêng
    const from = shuffled ? lessonFrom : Math.min(...own), to = shuffled ? lessonTo : Math.max(...own);
    LEVELS.push({
      n, name: partLabel ? `${g.name} · ${partLabel}` : g.name, short: g.name, part: g.parts > 1 ? p + 1 : 0, partLabel, code, desc: g.desc,
      fileRef: `${g.fileRef}, ${shuffled ? 'trộn ' : ''}bài ${from}-${to}`, mixed: shuffled,
      color: LEVEL_COLORS[(g.colors ? g.colors[p] : n - 1) % LEVEL_COLORS.length], items, size, lessonFrom: from, lessonTo: to,
    });
  }
}
/* 100 cụm từ giao tiếp (phrases.js): nối vào sau 1.923 từ (chỉ số 1923-2022) để tiến độ cũ giữ nguyên chỉ số.
   Là một phần riêng, kiểm tra liền 1 lượt 100 cụm, không chia bài (chủ nhân chốt 2026-10-31). */
const WORD_COUNT = WORDS.length;
WORD_SOURCES.push('Cụm từ giao tiếp');
const PHRASE_ITEMS = PHRASES.map((p) => WORDS.push([p[0], p[1], p[2], p[3], p[4], WORD_SOURCES.length - 1, 0]) - 1);
const isPhrase = (i) => i >= WORD_COUNT;
LEVELS.push({
  n: LEVELS.length + 1, name: '100 cụm từ giao tiếp', short: 'Cụm từ', part: 0, desc: 'Câu nói ngắn hay dùng hằng ngày',
  fileRef: 'kiểm tra 1 lượt, không chia bài', mixed: false, phrase: true, color: ['#0ea5e9', '#0369a1'],
  items: PHRASE_ITEMS, size: PHRASE_ITEMS.length, lessonFrom: 0, lessonTo: 0,
  section: 'Cụm từ giao tiếp', unit: 'cụm', noun: 'cụm từ', icon: '💬',
});
/* 96 câu giao tiếp (cau96.js): nối tiếp sau 100 cụm (chỉ số 2023-2118). Kiểm tra liền 1 lượt 96 câu, không chia bài;
   chỉ có câu và nghĩa, không phiên âm, không câu ví dụ (chủ nhân chốt 2026-11-11). Tính giờ và chấm như 100 cụm. */
WORD_SOURCES.push('Câu giao tiếp');
const CAU96_ITEMS = CAU96.map((p) => WORDS.push([p[0], p[1], p[2], p[3], p[4], WORD_SOURCES.length - 1, 0]) - 1);
LEVELS.push({
  n: LEVELS.length + 1, name: '96 câu giao tiếp', short: 'Câu giao tiếp', part: 0, desc: 'Câu hỏi, câu đáp dùng hằng ngày',
  fileRef: 'kiểm tra 1 lượt, không chia bài', mixed: false, phrase: true, color: ['#14b8a6', '#0f766e'],
  items: CAU96_ITEMS, size: CAU96_ITEMS.length, lessonFrom: 0, lessonTo: 0,
  section: 'Câu giao tiếp', unit: 'câu', noun: 'câu', icon: '🗣️',
});
/* 79 câu giao tiếp, bài 4-5 (cau79.js): nối tiếp sau 96 câu (chỉ số 2119-2197), là phần riêng thứ ba (n = 16).
   Kiểm tra liền 1 lượt 79 câu, không chia bài; tính giờ và chấm như 96 câu (chủ nhân thêm 2026-12-02). */
WORD_SOURCES.push('Câu giao tiếp bài 4-5');
const CAU79_ITEMS = CAU79.map((p) => WORDS.push([p[0], p[1], p[2], p[3], p[4], WORD_SOURCES.length - 1, 0]) - 1);
LEVELS.push({
  n: LEVELS.length + 1, name: '79 câu giao tiếp', short: 'Câu giao tiếp 79', part: 0, desc: 'Câu giao tiếp bài 4, 5: nhắc nhở, hỏi han, dị ứng, sức khỏe',
  fileRef: 'kiểm tra 1 lượt, không chia bài', mixed: false, phrase: true, color: ['#f59e0b', '#b45309'],
  items: CAU79_ITEMS, size: CAU79_ITEMS.length, lessonFrom: 4, lessonTo: 5,
  section: 'Câu giao tiếp', unit: 'câu', noun: 'câu', icon: '💡',
});
/* Các phần câu giao tiếp từ file "5000 câu AV giao tiếp" (cau5000.js), mỗi sheet một phần, đúng thứ tự trong file:
   bài 6-7 84 câu, 8-9 80 câu, 10-11 68 câu, 12-13 73 câu, 14-15 60 câu, 16-17 69 câu (chủ nhân thêm 2026-12-19).
   Nối tiếp sau 79 câu (chỉ số từ 2198), n = 17-22. Mỗi phần kiểm tra liền 1 lượt, không chia bài; tính giờ và chấm như 79 câu. */
const CAU5000_STYLE = [
  ['#ef4444', '#b91c1c', '🧭'], ['#8b5cf6', '#6d28d9', '☕'], ['#ec4899', '#be185d', '📞'],
  ['#22c55e', '#15803d', '🏡'], ['#3b82f6', '#1d4ed8', '🎂'], ['#f97316', '#c2410c', '🛍️'],
];
CAU5000.forEach((part, k) => {
  const from = part.lessons[0], to = part.lessons[part.lessons.length - 1];
  WORD_SOURCES.push(`Câu giao tiếp bài ${from}-${to}`);
  const items = part.items.map((p) => WORDS.push([p[0], p[1], p[2], p[3], p[4], WORD_SOURCES.length - 1, 0]) - 1);
  const [c1, c2, icon] = CAU5000_STYLE[k % CAU5000_STYLE.length];
  LEVELS.push({
    n: LEVELS.length + 1, name: `${items.length} câu giao tiếp`, short: `Câu giao tiếp ${items.length}`, part: 0, desc: `Câu giao tiếp bài ${from}, ${to}`,
    fileRef: 'kiểm tra 1 lượt, không chia bài', mixed: false, phrase: true, color: [c1, c2],
    items, size: items.length, lessonFrom: from, lessonTo: to,
    section: 'Câu giao tiếp', unit: 'câu', noun: 'câu', icon,
  });
});
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
for (const lv of LEVELS) {
  lv.tag = lv.phrase ? lv.short : `Cấp ${lv.code}`;
  lv.title = lv.phrase ? lv.name : `Cấp ${lv.code} · ${lv.short}`;
  lv.unit = lv.unit || 'từ';
  lv.noun = lv.noun || 'từ';
}
const WORD_LEVELS = LEVELS.filter((lv) => !lv.phrase);
const PHRASE_LEVELS = LEVELS.filter((lv) => lv.phrase);
const PHRASE_TOTALS = ['cụm từ', 'câu'].map((noun) => [noun, PHRASE_LEVELS.filter((lv) => lv.noun === noun).reduce((a, lv) => a + lv.size, 0)])
  .filter(([, k]) => k).map(([noun, k]) => `${k} ${noun}`).join(' và ');

/* ---------------- lưu trữ ----------------
   Hai chế độ Nói và Gõ phím là hai "sổ" riêng: books.voice và books.type, mỗi sổ có runs và reports của mình.
   runs[cấp]: lượt kiểm tra đang dở của cấp đó (báo cáo lần 1, các lần kiểm tra lại, từ còn sai, bài đang làm dở).
   reports: báo cáo tổng hợp, mỗi lần hoàn thành một cấp là một dòng. Giữ lại kể cả khi lượt kiểm tra của cấp đã xóa. */
const DEFAULT_SETTINGS = {
  seconds: 3, accent: 'en-US', rate: 0.95, readVi: true, mode: 'voice', autoNext: true, pushToTalk: true,
};
const store = loadStore();
function readJSON(key) { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; } }
function loadStore() {
  let data = readJSON(STORE_KEY);
  const old = data ? null : readJSON(OLD_STORE_KEY);
  if (!data || typeof data !== 'object') data = {};
  const books = migrateBooks(readBooks(data), data.split);
  return {
    ver: 2,
    split: 3,
    books,
    settings: Object.assign({}, DEFAULT_SETTINGS, (old && old.settings) || {}, data.settings || {}),
    days: Array.isArray(data.days) ? data.days : [],
  };
}
/* sổ của một chế độ; dữ liệu bản cũ (chưa tách chế độ) tính vào chế độ Nói */
function readBook(b) {
  b = b && typeof b === 'object' ? b : {};
  return { runs: b.runs && typeof b.runs === 'object' ? b.runs : {}, reports: Array.isArray(b.reports) ? b.reports : [] };
}
/* Chuyển dữ liệu khi cách chia cấp đổi (dùng cả khi mở app lẫn khi nhập file báo cáo cũ).
   split < 2 (trước 2.4.2): 240A, 240B, 240C, 220A, 220B, 219 (cấp 3-8) đổi bộ từ sang theo thứ tự bài; lượt đang dở theo bộ trộn cũ bỏ đi.
   split < 3 (trước 2.4.4): 240B, 240C, 220A, 220B, 219 (cấp 4-8) chia đôi thành 10 cấp mới (4-13), 100 cụm và 96 câu dời từ 9, 10 sang 14, 15.
   Lượt đang dở của 5 cấp bị chia bỏ đi; báo cáo đã hoàn thành của 5 cấp đó vẫn giữ, đánh dấu cấp cũ (lv 0, old: true, giữ tên cũ). */
function migrateBooks(books, split) {
  for (const b of [books.voice, books.type]) {
    if (!(split >= 2)) for (const n of [3, 4, 5, 6, 7, 8]) delete b.runs[n];
    if (!(split >= 3)) {
      const runs = {};
      for (const [k, v] of Object.entries(b.runs)) { const n = +k; if (n <= 3) runs[n] = v; else if (n === 9 || n === 10) runs[n + 5] = v; }
      b.runs = runs;
      for (const r of b.reports) {
        if (r.old) continue;
        if (r.lv >= 4 && r.lv <= 8) { r.old = true; r.oldLv = r.lv; r.lv = 0; }
        else if (r.lv === 9 || r.lv === 10) r.lv += 5;
      }
    }
  }
  return books;
}
function readBooks(data) {
  if (data.books && typeof data.books === 'object') return { voice: readBook(data.books.voice), type: readBook(data.books.type) };
  return { voice: readBook(data), type: readBook(null) };
}
function saveStore() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); }
  catch (e) { toast('Không lưu được dữ liệu trên máy này (bộ nhớ trình duyệt bị chặn).'); }
}
const S = store.settings;
if (S.mode !== 'type') S.mode = 'voice';
const SECOND_CHOICES = [1, 2, 2.5, 3, 4];
if (!SECOND_CHOICES.includes(S.seconds)) S.seconds = DEFAULT_SETTINGS.seconds;
/* số giây viết kiểu Việt: 2,5 */
const fmtSec = (x) => String(x).replace('.', ',');
const todayKey = () => new Date().toLocaleDateString('sv-SE');
function streakDays() {
  const set = new Set(store.days);
  let n = 0; const d = new Date();
  if (!set.has(d.toLocaleDateString('sv-SE'))) d.setDate(d.getDate() - 1);
  while (set.has(d.toLocaleDateString('sv-SE'))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/* ---------------- tiện ích ---------------- */
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pct = (a, b) => (b ? Math.round(a * 100 / b) : 0);
const grade = (p) => (p >= 80 ? 'good' : p >= 50 ? 'mid' : 'low');
const fmtDur = (sec) => { const m = Math.floor(sec / 60), s = sec % 60; return m ? `${m} phút ${s}s` : `${s}s`; };
const fmtDate = (t) => { const d = new Date(t); return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }); };
const fmtClock = (ms) => { const t = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
let toastTimer;
function toast(msg, ms = 2600) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

const ICON = {
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  micOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18M9 9v2a3 3 0 0 0 5.1 2.1M15 9.3V6a3 3 0 0 0-5.7-1.3M19 11a7 7 0 0 1-1.1 3.8M5 11a7 7 0 0 0 10.6 6M12 18v3"/></svg>',
  speaker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
  slow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.9l10-6.5a1 1 0 0 0 0-1.7l-10-6.6A1 1 0 0 0 8 5.5z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  cross: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v6M12 7.5v.01"/></svg>',
  warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17v.01"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/></svg>',
  redo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  keyboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2.5"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5M4 21h16"/></svg>',
};

/* =========================================================
   Giọng nói: đọc (speechSynthesis) và nghe (SpeechRecognition)
   ========================================================= */
const hasTTS = 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
const getSR = () => window.SpeechRecognition || window.webkitSpeechRecognition || null;
let micBlocked = false; // người dùng đã chặn mic / máy không có mic

const Voice = {
  voices: [],
  init() {
    if (!hasTTS) return;
    const load = () => { this.voices = speechSynthesis.getVoices() || []; };
    load();
    speechSynthesis.addEventListener?.('voiceschanged', load);
  },
  pick(lang) {
    const L = lang.toLowerCase().replace('_', '-');
    const vs = this.voices.filter((v) => v.lang && v.lang.toLowerCase().replace('_', '-') === L);
    const good = (v) => /google|natural|neural|online|premium|enhanced|siri/i.test(v.name);
    return vs.find(good) || vs[0] || this.voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(L.slice(0, 2))) || null;
  },
  has(lang) { return !!this.pick(lang); },
  /* iPhone/iPad (và một số máy Android) chỉ cho máy đọc khi lần đọc đầu nằm ngay trong cú bấm của người dùng.
     Gọi hàm này ngay lúc bấm vào kiểm tra (trước mọi chờ đợi) để các lần đọc nghĩa sau tự chạy, không phải bấm loa. */
  unlock() {
    if (!hasTTS || this.unlocked) return;
    try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); this.unlocked = true; } catch (e) { /* bỏ qua */ }
  },
  speak(text, lang, rate = 1) {
    return new Promise((resolve) => {
      if (!hasTTS || !text) return resolve(false);
      try { speechSynthesis.cancel(); } catch (e) { /* bỏ qua */ }
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang; u.rate = rate;
      const v = this.pick(lang); if (v) u.voice = v;
      let done = false;
      const fin = (ok) => { if (done) return; done = true; clearTimeout(guard); resolve(ok); };
      u.onend = () => fin(true);
      u.onerror = () => fin(false);
      // Một số trình duyệt không bắn onend: tự kết thúc sau thời gian ước lượng
      const guard = setTimeout(() => fin(false), 1800 + text.length * 110 / rate);
      setTimeout(() => { try { speechSynthesis.speak(u); } catch (e) { fin(false); } }, 40);
    });
  },
  stop() { if (hasTTS) try { speechSynthesis.cancel(); } catch (e) { /* bỏ qua */ } },
};
Voice.init();
const speakEn = (w, slow) => Voice.speak(w, S.accent, slow ? 0.6 : S.rate);

/* ---------- so khớp câu trả lời ---------- */
const NUMBERS = {
  zero: ['0'], one: ['1', 'won'], two: ['2', 'to', 'too'], three: ['3'], four: ['4', 'for', 'fore'], five: ['5'], six: ['6'],
  seven: ['7'], eight: ['8', 'ate'], nine: ['9'], ten: ['10'], hundred: ['100', 'a hundred', 'one hundred'],
  thousand: ['1000', '1,000', 'a thousand', 'one thousand'], first: ['1st'], second: ['2nd'], percent: ['%', 'per cent'],
};
const HOMO = [
  ['to', 'two', 'too'], ['for', 'four', 'fore'], ['be', 'bee', 'b'], ['see', 'sea', 'c'], ['i', 'eye', 'aye'], ['a', 'uh', 'ah', 'eh'],
  ['one', 'won'], ['know', 'no'], ['right', 'write', 'rite'], ['by', 'buy', 'bye'], ['there', 'their', "they're"], ['hear', 'here'],
  ['new', 'knew'], ['would', 'wood'], ['week', 'weak'], ['meet', 'meat'], ['son', 'sun'], ['hour', 'our'], ['whole', 'hole'],
  ['mail', 'male'], ['sale', 'sail'], ['pair', 'pear'], ['peace', 'piece'], ['plain', 'plane'], ['road', 'rode'], ['tail', 'tale'],
  ['wait', 'weight'], ['way', 'weigh'], ['wear', 'where'], ['which', 'witch'], ['weather', 'whether'], ['flour', 'flower'],
  ['break', 'brake'], ['steal', 'steel'], ['fair', 'fare'], ['hire', 'higher'], ['red', 'read'], ['blue', 'blew'], ['made', 'maid'],
  ['night', 'knight'], ['not', 'knot'], ['in', 'inn'], ['of', 'off'], ['do', 'due', 'dew'], ['or', 'oar', 'ore'], ['so', 'sew', 'sow'],
  ['me', 'mi'], ['my', 'mai'], ['we', 'wee'], ['an', 'and'], ['it', 'eat'], ['he', 'hee'], ['us', 'u s'], ['if', 'iff'], ['as', 'has'],
  ['at', 'add'], ['up', 'op'], ['go', 'goal'], ['email', 'e mail', 'gmail'], ['ok', 'okay'], ['cell', 'sell'], ['sent', 'cent', 'scent'],
  ['dear', 'deer'], ['die', 'dye'], ['fine', 'find'], ['bear', 'bare'], ['allowed', 'aloud'], ['heel', 'heal'], ['role', 'roll'],
];
const ALIAS = {};
for (const g of HOMO) for (const w of g) ALIAS[w] = (ALIAS[w] || []).concat(g.filter((x) => x !== w));
for (const [w, list] of Object.entries(NUMBERS)) ALIAS[w] = (ALIAS[w] || []).concat(list);

function norm(s) {
  return String(s).toLowerCase()
    .replace(/%/g, ' percent ')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[’‘`´]/g, "'")
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/\s+/g, ' ').trim();
}
function lev(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
/* Tô đỏ chữ cái gõ sai: so từng chữ với đáp án (không phân biệt hoa/thường).
   Chữ gõ sai hoặc thừa tô đỏ, chỗ thiếu chữ hiện "_" đỏ. vd gõ "tham" cho "than": chữ m đỏ. */
function typoHtml(typed, target) {
  const a = String(typed).trim().replace(/[’‘`´]/g, "'"), b = String(target), A = a.toLowerCase(), B = b.toLowerCase();
  const m = A.length, n = B.length;
  const d = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i ? (j ? 0 : i) : j)));
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1));
  const out = [];
  let i = m, j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && A[i - 1] === B[j - 1] && d[i][j] === d[i - 1][j - 1]) { out.push(esc(a[i - 1])); i--; j--; }
    else if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + 1) { out.push(`<span class="typo">${esc(a[i - 1])}</span>`); i--; j--; }
    else if (i > 0 && d[i][j] === d[i - 1][j] + 1) { out.push(`<span class="typo">${esc(a[i - 1])}</span>`); i--; }
    else { out.push('<span class="typo miss">_</span>'); j--; }
  }
  return out.reverse().join('');
}
/* Đáp án để so khi gõ: bỏ dấu ? ! . , (không bắt gõ), giữ dấu ' (bắt buộc gõ) */
const typeTarget = (en) => en.replace(/[?!.,]/g, '').replace(/\s+/g, ' ').trim();
const VERDICT_TEXT = { exact: 'Chính xác', near: 'Gần đúng', syn: 'Đúng nghĩa' };

/* Các từ có nghĩa tiếng Việt y hệt nhau (vd "nói" = say/speak): nói từ nào cũng tính đúng.
   Từ so với từ, cụm so với cụm (vd "Tôi cũng vậy" = Me too / Same here). */
const SYN = {};
{
  const byVi = {};
  WORDS.forEach((w, i) => { const k = (isPhrase(i) ? 'p:' : 'w:') + w[2]; (byVi[k] = byVi[k] || []).push(norm(w[0])); });
  for (const list of Object.values(byVi)) if (list.length > 1) for (const w of list) SYN[w] = list.filter((x) => x !== w);
}

/* Cụm từ khi nói: phải nghe ra đủ các từ của cụm, đúng thứ tự (nghe thừa tiếng ở đầu hoặc cuối vẫn được).
   Viết tắt và viết đủ coi như nhau (I'm = I am, don't = do not); từ đồng âm máy hay nhầm (no/know, to/two) coi như nhau.
   Không có "gần đúng": sai một từ là tính sai. */
const CONTRACT = {
  "i'm": 'i am', "don't": 'do not', "won't": 'will not', "it's": 'it is', "that's": 'that is', "what's": 'what is',
  "let's": 'let us', "can't": 'can not', cannot: 'can not', "you're": 'you are', okay: 'ok',
  "i'll": 'i will', "i've": 'i have', "i'd": 'i would', "he's": 'he is', "she's": 'she is', "we're": 'we are', "they're": 'they are',
  "there's": 'there is', "here's": 'here is', "where's": 'where is', "who's": 'who is', "how's": 'how is', "everything's": 'everything is',
  "isn't": 'is not', "didn't": 'did not', "doesn't": 'does not', "haven't": 'have not', "couldn't": 'could not', "you'll": 'you will',
  wanna: 'want to', gonna: 'going to', everyday: 'every day',
};
const PHRASE_CANON = {};
for (const g of [['to', 'two', 'too', '2'], ['for', 'four', '4'], ['no', 'know'], ['right', 'write'], ['by', 'buy', 'bye'], ['here', 'hear'],
  ['new', 'knew'], ['meet', 'meat'], ['see', 'sea'], ['red', 'read'], ['one', 'won', '1'], ['three', '3'], ['five', '5'], ['six', '6'],
  ['seven', '7'], ['eight', '8'], ['nine', '9'], ['ten', '10'], ['eleven', '11'], ['twelve', '12'], ['tenth', '10th'], ['kilometers', 'km']]) for (const w of g) PHRASE_CANON[w] = g[0];
const phraseKey = (s) => norm(s).replace(/\b([ap]) m\b/g, '$1m').split(' ').map((t) => CONTRACT[t] || t).join(' ').split(' ').map((t) => PHRASE_CANON[t] || t).join(' ');
const PHRASE_KEYS = new Set([...PHRASES, ...CAU96, ...CAU79, ...CAU5000.flatMap((part) => part.items)].map((p) => norm(p[0])));
function matchPhrase(target, transcripts) {
  const has = (heard, want) => ` ${heard} `.includes(` ${want} `) || heard.replace(/ /g, '') === want.replace(/ /g, '');
  const tk = phraseKey(target), syns = (SYN[norm(target)] || []).map(phraseKey);
  let syn = false;
  for (const raw of transcripts) {
    const n = phraseKey(raw); if (!n) continue;
    if (has(n, tk)) return 'exact';
    if (syns.some((s) => has(n, s))) syn = true;
  }
  return syn ? 'syn' : null;
}

/** Trả về 'exact' | 'near' | 'syn' | null */
function matchAnswer(target, transcripts) {
  const t = norm(target);
  if (PHRASE_KEYS.has(t)) return matchPhrase(target, transcripts);
  const variants = new Set([t, ...(ALIAS[t] || []).map(norm)]);
  const syns = new Set(SYN[t] || []);
  let near = false, syn = false;
  for (const raw of transcripts) {
    const n = norm(raw); if (!n) continue;
    if (variants.has(n) || variants.has(n.replace(/ /g, ''))) return 'exact';
    const toks = n.split(' ');
    for (let k = 0; k < toks.length; k++) {
      const tok = toks[k].replace(/'s$/, '');
      if (variants.has(toks[k]) || variants.has(tok)) return 'exact';
      if (k + 1 < toks.length && variants.has(toks[k] + ' ' + toks[k + 1])) return 'exact';
      if (k + 1 < toks.length && (toks[k] + toks[k + 1]) === t) return 'exact';
      if (syns.has(tok)) syn = true;
      if (tok === t + 's' || tok === t + 'es' || tok + 's' === t || tok === t + 'd' || tok === t + 'ed') near = true;
      if (t.length >= 5 && Math.abs(tok.length - t.length) <= 2 && lev(tok, t) <= (t.length >= 8 ? 2 : 1)) near = true;
    }
  }
  return near ? 'near' : syn ? 'syn' : null;
}

/* Nhật ký mic: 15 lần nghe gần nhất (sự kiện của máy nhận giọng, lỗi), xem ở Cài đặt > Kiểm tra máy.
   Máy nào bị "nói mà mic không nhận" thì chụp nhật ký này gửi lại là biết máy kẹt ở bước nào. */
const MIC_LOG_KEY = 'tu1923:miclog';
let micLog = (() => { try { return JSON.parse(localStorage.getItem(MIC_LOG_KEY) || '[]') || []; } catch (e) { return []; } })();
function logMic(entry) {
  micLog.push(entry); micLog = micLog.slice(-15);
  try { localStorage.setItem(MIC_LOG_KEY, JSON.stringify(micLog)); } catch (e) { /* bỏ qua */ }
}

/**
 * Nghe một từ trong `ms` mili giây.
 * Kết quả: { verdict: 'exact'|'near'|'syn'|null, heard, error, fault }
 * fault (mic kẹt, không phải do người học): 'no-start' (máy không mở được phiên nghe), 'no-events' (bấm mà máy im, không báo gì),
 * 'hung' (hết giờ bảo máy chốt mà máy không trả lời). Khi đó app mở lại mic chứ không tính sai.
 */
let activeRec = null, lastRec = null;
function listenFor(target, ms, { onStart, onHeard, onSound } = {}) {
  return new Promise((resolve) => {
    const SR = getSR();
    if (!SR) return resolve({ verdict: null, heard: '', error: 'unsupported' });
    // Phiên nghe trước chưa tắt hẳn thì tắt đi; giọng đọc còn kêu thì tắt luôn, để mic và loa không giành nhau
    if (lastRec && !lastRec.__ended) { try { lastRec.abort(); } catch (e) { /* bỏ qua */ } }
    Voice.stop();
    let rec;
    try { rec = new SR(); } catch (e) { return resolve({ verdict: null, heard: '', error: 'unsupported' }); }
    activeRec = lastRec = rec; rec.__ended = false;
    // continuous=false ổn định hơn trên Chrome Android; máy ngắt sớm thì mở lại
    rec.lang = S.accent; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 5;
    let prevHeard = '', heard = '', done = false, timedOut = false, started = false, near = false, sound = false;
    let deadline = 0, timer = null, graceTimer = null, startGuard = null, lastError = '';
    let gotStart = false, gotAudio = false, gotResult = false, stopAt = 0;
    const t0 = performance.now(), ev = [];
    const mark = (name) => { if (ev.length < 40) ev.push(`${name}@${Math.round(performance.now() - t0)}`); };
    const finish = (verdict, error) => {
      if (done) return; done = true;
      clearTimeout(timer); clearTimeout(graceTimer); clearTimeout(startGuard);
      let fault = null;
      if (error !== 'cancel' && !gotResult) {
        if (error === 'no-start' || error === 'start-failed' || error === 'aborted') fault = 'no-start';
        else if (!error && !gotStart && !gotAudio) fault = 'no-events';
        else if (!error && stopAt && !rec.__ended) fault = 'hung';
      }
      rec.onresult = rec.onerror = rec.onstart = rec.onspeechstart = rec.onsoundstart = rec.onaudiostart = null;
      rec.onend = () => { rec.__ended = true; };
      if (!rec.__ended) { try { rec.abort(); } catch (e) { /* bỏ qua */ } }
      if (activeRec === rec) activeRec = null;
      mark('xong');
      logMic({ t: Date.now(), w: target, v: verdict || '', h: heard.trim().slice(0, 60), e: error || '', f: fault || '', ev: ev.join(' ') });
      resolve({ verdict, heard: heard.trim(), error, fault });
    };
    const begin = () => {
      if (started || done) return; started = true;
      mark('dem-gio');
      deadline = performance.now() + ms;
      onStart && onStart(ms);
      timer = setTimeout(() => {
        timedOut = true;
        if (near) return finish(near);
        // Hết giờ: bảo máy chốt những gì đã thu (stop), KHÔNG vứt đi (abort), rồi chờ kết quả cuối.
        // Đang nói dở thì cho nói nốt 1 giây. Máy nào không báo "có tiếng" thì vẫn chờ kết quả, vì máy nhận dạng hay trả chậm.
        const settle = () => { mark('stop'); stopAt = performance.now(); try { rec.stop(); } catch (e) { /* bỏ qua */ } graceTimer = setTimeout(() => finish(near || null), 2000); };
        if (sound) graceTimer = setTimeout(settle, 1000); else settle();
      }, ms);
    };
    const gotSound = () => { if (!sound) { sound = true; onSound && onSound(); } };
    // Đếm giờ từ lúc mic THẬT SỰ thu tiếng (audiostart), không phải lúc máy mới nhận lệnh (start):
    // trên điện thoại hai lúc này cách nhau tới gần 1 giây, nói sớm là mất đầu từ. Máy không báo audiostart thì 0,7 giây sau start mới đếm.
    rec.onstart = () => { mark('start'); gotStart = true; if (started || done) return; clearTimeout(startGuard); startGuard = setTimeout(begin, 700); };
    rec.onaudiostart = () => { mark('audio'); gotAudio = true; begin(); };
    rec.onsoundstart = () => { mark('sound'); gotSound(); };
    rec.onspeechstart = () => { mark('speech'); gotSound(); };
    rec.onresult = (e) => {
      gotSound(); gotResult = true;
      const alts = []; let cur = ''; let allFinal = true;
      for (let r = 0; r < e.results.length; r++) {
        const res = e.results[r];
        cur += (res[0] && res[0].transcript) || '';
        if (!res.isFinal) allFinal = false;
        for (let a = 0; a < res.length; a++) alts.push(res[a].transcript);
      }
      heard = (prevHeard ? prevHeard + ' ' : '') + cur;
      mark(allFinal ? 'kq' : 'kq-tam');
      alts.unshift(cur, heard);
      onHeard && onHeard(heard.trim());
      const v = matchAnswer(target, alts);
      if (v === 'exact') return finish('exact');
      if (v === 'near') near = 'near';
      else if (v === 'syn' && !near) near = 'syn';
      if (timedOut && allFinal) finish(near || null);
    };
    rec.onerror = (e) => {
      lastError = e.error || 'error';
      mark('loi:' + lastError);
      if (e.error === 'no-speech' || e.error === 'aborted') return;
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'audio-capture') micBlocked = true;
      finish(near || null, lastError);
    };
    rec.onend = () => {
      mark('end'); rec.__ended = true;
      if (done) return;
      if (timedOut) return finish(near || null);
      if (!started) return finish(null, lastError || 'no-start');
      // máy tự ngắt khi còn giờ (vd sau một từ ngắn): mở lại để nghe tiếp
      prevHeard = heard;
      // Android hay báo lỗi nếu mở lại ngay: thử lại vài lần cách nhau 150ms, để mic không bị "điếc" phần giờ còn lại
      const restart = (tries) => {
        if (done || timedOut || deadline - performance.now() <= 500) return; // còn quá ít giờ: chờ hết giờ rồi chấm
        try { rec.__ended = false; rec.start(); mark('mo-lai'); } catch (e) { rec.__ended = true; if (tries > 0) setTimeout(() => restart(tries - 1), 150); }
      };
      restart(4);
    };
    // Có máy không bắn onstart: vẫn bắt đầu đếm giờ sau 1,6 giây
    startGuard = setTimeout(begin, 1600);
    mark('bam');
    try { rec.start(); } catch (e) { rec.__ended = true; finish(null, 'start-failed'); }
  });
}

/* Xin quyền mic trước khi vào bài, để hộp thoại xin quyền không ăn mất 3 giây của từ đầu tiên */
async function ensureMic() {
  if (!getSR()) return 'unsupported';
  if (!window.isSecureContext) return 'insecure';
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return 'ok';
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop());
    micBlocked = false;
    return 'ok';
  } catch (e) {
    micBlocked = true;
    return e && (e.name === 'NotFoundError' || e.name === 'OverconstrainedError') ? 'nodevice' : 'denied';
  }
}
function stopListening() { if (activeRec) { try { activeRec.abort(); } catch (e) { /* bỏ qua */ } activeRec = null; } }

/* =========================================================
   Điều hướng màn hình
   ========================================================= */
const app = $('#app');
let screen = 'home';
let cleanup = null;
function go(name, ...args) {
  if (cleanup) { try { cleanup(); } catch (e) { /* bỏ qua */ } cleanup = null; }
  Voice.stop(); stopListening();
  screen = name;
  const fn = SCREENS[name];
  app.innerHTML = '';
  window.scrollTo(0, 0);
  fn(...args);
  app.firstElementChild && app.firstElementChild.classList.add('fade-in');
}
function topbar(title, { back = 'home', right = '' } = {}) {
  return `<div class="topbar">
    <button class="icon-btn" data-back aria-label="Quay lại">${ICON.back}</button>
    <div class="title">${title}</div>
    ${right || '<span class="spacer"></span>'}
  </div>`;
}
function bindBack(root, target) { const b = $('[data-back]', root); if (b) b.onclick = typeof target === 'function' ? target : () => go(target || 'home'); }

function levelBadge(lv, text) {
  return `<div class="level-badge${!lv.phrase && text == null && lv.code.length > 3 ? ' lb-long' : ''}" style="background:linear-gradient(135deg,${lv.color[0]},${lv.color[1]})">${text ?? (lv.phrase ? lv.icon : lv.code)}</div>`;
}

function supportNotice() {
  const SR = getSR();
  const secure = window.isSecureContext;
  if (!SR) {
    return `<div class="notice">${ICON.warn}<div>Trình duyệt này <b>chưa hỗ trợ nhận giọng nói</b>. Bạn vẫn học được bằng cách <b>gõ phím</b>, máy tự chấm. Muốn nói vào mic, hãy mở bằng <b>Chrome</b> hoặc <b>Edge</b> (Android, Windows, Mac).</div></div>`;
  }
  if (!secure) {
    return `<div class="notice">${ICON.warn}<div>Trang đang mở không qua <b>HTTPS</b> nên trình duyệt sẽ không cho dùng mic. Hãy mở bằng đường link https hoặc localhost.</div></div>`;
  }
  let framed = false; try { framed = window.self !== window.top; } catch (e) { framed = true; }
  if (framed && !micBlocked) {
    return `<div class="notice info">${ICON.info}<div>App đang mở trong một khung nhúng nên mic có thể bị chặn. Nếu mic không chạy, app chuyển sang <b>gõ phím</b>. Muốn nói vào mic, hãy mở app ở trang web riêng của nó.</div></div>`;
  }
  if (micBlocked) {
    return `<div class="notice">${ICON.micOff}<div><b>Mic đang bị chặn hoặc không có mic.</b> Bấm biểu tượng ổ khóa cạnh thanh địa chỉ, cho phép Micro, rồi tải lại trang. Trong lúc đó bạn làm bài bằng cách gõ phím.</div></div>`;
  }
  if (/iPhone|iPad|iPod/.test(navigator.userAgent)) {
    return `<div class="notice info">${ICON.info}<div>Trên iPhone/iPad, nhận giọng nói của Safari còn chập chờn. Nếu mic báo lỗi, app sẽ chỉ cách bật lại và có nút <b>Thử lại mic</b>. Vẫn không được thì vào <b>Cài đặt</b> chọn <b>Gõ phím</b>.</div></div>`;
  }
  return '';
}
const useMic = () => S.mode !== 'type' && !!getSR() && window.isSecureContext && !micBlocked;
/* Chế độ đang chọn ở Cài đặt (máy không có nhận giọng nói thì chỉ có Gõ phím). Mỗi chế độ có tiến độ và báo cáo riêng. */
const modeKey = () => (S.mode === 'type' || !getSR() || !window.isSecureContext ? 'type' : 'voice');
const MODE_NAME = { voice: 'Nói', type: 'Gõ phím' };
const book = (m = modeKey()) => store.books[m];
/* Nói: mỗi từ cùng một thời gian (mặc định 3 giây, chọn 1, 2, 2,5, 3 hoặc 4 giây; 1 giây thêm từ 2.4.3).
   100 cụm và 96 câu tính theo số từ, không theo mục chọn giây (chủ nhân chốt 2026-11-16):
   1-2 từ 3 giây, 3-4 từ 5 giây, 5-6 từ 6 giây. Câu dài hơn 6 từ (6 câu trong 96 câu, 7 và 9 từ): 7 giây.
   Gõ phím: theo độ dài, 1-2 phím (I, go) 3 giây, mỗi phím thêm cộng 0,5 giây, làm tròn lên
   (cat 4s, family 5s, beautiful 7s, international 9s). Cụm từ đếm chữ cái + dấu cách + dấu ', không đếm ? ! . , */
const phraseWords = (en) => norm(en).split(' ').length;
const phraseSeconds = (k) => (k <= 2 ? 3 : k <= 4 ? 5 : k <= 6 ? 6 : 7);
const answerSeconds = (i) => (isPhrase(i) ? phraseSeconds(phraseWords(WORDS[i][0])) : S.seconds);
const typeSeconds = (i) => Math.ceil(3 + Math.max(0, (isPhrase(i) ? norm(WORDS[i][0]).length : WORDS[i][0].length) - 2) * 0.5);
/* Thời gian làm bài tối đa của một bài = tổng thời gian trả lời của các từ trong bài
   (vd 360 từ × 3 giây = 18 phút). Chỉ tính lúc người học trả lời, không tính lúc máy đọc nghĩa, phát âm. */
const testLimitSec = (items, voice) => items.reduce((a, i) => a + (voice ? answerSeconds(i) : typeSeconds(i)), 0);
const fmtLimit = (sec) => (sec = Math.round(sec), sec < 60 ? `${sec} giây` : `${Math.floor(sec / 60)} phút${sec % 60 ? ` ${sec % 60} giây` : ''}`);

/* =========================================================
   Các màn hình
   ========================================================= */
const SCREENS = {};

/* ---------- Trang chủ: bấm vào cấp là vào kiểm tra luôn ---------- */
SCREENS.home = () => {
  const B = book(), mk = modeKey();
  const doneLv = new Set(B.reports.filter((r) => !r.old).map((r) => r.lv)).size;
  const started = B.reports.length || Object.keys(B.runs).length;
  const notice = supportNotice();
  app.innerHTML = `<div>
    <div class="topbar">
      <div class="brand"><div class="brand-logo">1923</div><span>1923 Từ</span></div>
      <button class="icon-btn" id="btnInstall" aria-label="Cài lên máy" title="Cài lên máy" hidden>${ICON.download}</button>
      <button class="icon-btn" id="btnReport" aria-label="Báo cáo tổng hợp" title="Báo cáo tổng hợp">${ICON.chart}</button>
      <button class="icon-btn" id="btnSettings" aria-label="Cài đặt" title="Cài đặt">${ICON.gear}</button>
    </div>
    <div class="hero">
      <h2>${started ? 'Chào bạn, kiểm tra tiếp nào!' : 'Chào bạn 👋'}</h2>
      <button class="mode-chip" id="btnMode" title="Đổi chế độ ở Cài đặt">Chế độ: <b>${MODE_NAME[mk]}</b> · đổi ở Cài đặt</button>
      <p>Bấm vào một cấp là vào kiểm tra luôn. Nhìn nghĩa tiếng Việt, ${mk === 'voice' ? `nói từ tiếng Anh trong ${fmtSec(S.seconds)} giây` : 'gõ từ tiếng Anh, từ càng dài càng có thêm giây'}. Từ nào sai thì kiểm tra lại tới khi hết sai.</p>
      <div class="hero-stats">
        <div class="hero-stat"><b>${doneLv}/${LEVELS.length}</b><span>phần đã hoàn thành</span></div>
        <div class="hero-stat"><b>${B.reports.length}</b><span>lần hoàn thành</span></div>
        <div class="hero-stat"><b>${streakDays()}</b><span>ngày liên tiếp</span></div>
      </div>
    </div>
    ${notice ? `<div style="margin-top:14px">${notice}</div>` : ''}
    <div class="section-title">${WORD_LEVELS.length} cấp độ · 1.923 từ</div>
    <div class="level-grid">${WORD_LEVELS.map(homeCard).join('')}</div>
    <div class="section-title">Giao tiếp · ${PHRASE_LEVELS.length} phần · ${PHRASE_TOTALS}</div>
    <div class="level-grid">${PHRASE_LEVELS.map(homeCard).join('')}</div>
  </div>`;
  app.querySelectorAll('[data-level]').forEach((b) => (b.onclick = () => {
    const n = +b.dataset.level;
    if (B.runs[n]) go('result', n); else startRound(n);
  }));
  $('#btnMode').onclick = () => go('settings');
  $('#btnReport').onclick = () => go('report');
  $('#btnSettings').onclick = () => go('settings');
  const ib = $('#btnInstall');
  if (deferredInstall) { ib.hidden = false; ib.onclick = doInstall; }
};
/* Thẻ một cấp ở trang chủ: tên 1 dòng, dòng phụ (phần, số từ), trạng thái, thanh tiến độ, để các thẻ cao bằng nhau */
function homeCard(lv) {
  const B = book();
  const run = B.runs[lv.n];
  const st = levelStatus(lv, run, B);
  const name = lv.phrase ? lv.name : `Cấp ${lv.code} · ${lv.short}`;
  const meta = lv.phrase ? `${lv.size} ${lv.unit}${lv.lessonFrom ? ` · bài ${lv.lessonFrom}-${lv.lessonTo}` : ''} · 1 lượt` : `${lv.size} từ · ${lv.mixed ? 'trộn ' : ''}bài ${lv.lessonFrom}-${lv.lessonTo}`;
  const done = run && run.first ? pct(lv.size - run.pending.length, lv.size) : 0;
  return `<button class="level-card" data-level="${lv.n}">
    ${levelBadge(lv)}
    <div class="level-info">
      <div class="level-name">${esc(name)}</div>
      <div class="level-meta">${esc(meta)}</div>
      <div class="level-meta level-status">${st.text}</div>
      <div class="bar"><i style="width:${done}%"></i></div>
    </div>
    <div class="level-score"><b>${st.big}</b><span>${st.small}</span></div>
  </button>`;
}
function levelStatus(lv, run, B) {
  const times = B.reports.filter((r) => r.lv === lv.n).length;
  if (!run) return { text: times ? `Đã hoàn thành ${times} lần` : 'Chưa kiểm tra', big: times, small: 'lần xong' };
  const L = run.live;
  if (!run.first) return { text: 'Đang làm lần 1 dở', big: `${L ? L.results.length : 0}/${lv.size}`, small: 'đã làm' };
  const k = run.rounds.length;
  return {
    text: L ? `Đang kiểm tra lại lần ${L.round} dở` : `Lần 1 đạt ${pct(run.first.c, run.first.n)}%${k ? ` · kiểm tra lại ${k} lần` : ''}`,
    big: run.pending.length, small: `${lv.unit} còn sai`,
  };
}

function quickToggles() {
  const micOk = !!getSR() && window.isSecureContext && !micBlocked;
  return `<div class="toggles">
    <div class="toggle-row">
      <div class="t-main"><div class="t-title">Trả lời bằng</div><div class="t-sub">${micOk ? 'Hai chế độ riêng, mỗi chế độ có tiến độ, từ sai và báo cáo của mình. Đổi chế độ không mất tiến độ bên kia.' : 'Máy này chưa dùng được mic nên trả lời bằng gõ phím.'}</div></div>
      <div class="seg" data-set="mode">
        <button data-v="voice" class="${S.mode !== 'type' && micOk ? 'on' : ''}" ${micOk ? '' : 'disabled'}>Nói</button>
        <button data-v="type" class="${S.mode === 'type' || !micOk ? 'on' : ''}">Gõ phím</button>
      </div>
    </div>
    <div class="toggle-row">
      <div class="t-main"><div class="t-title">Bấm nút mic để nói</div><div class="t-sub">Bật: mỗi từ bạn bấm nút mic rồi mới đếm giờ. Tắt: mic tự bật sau khi đọc nghĩa.</div></div>
      <label class="switch"><input type="checkbox" data-set="pushToTalk" ${S.pushToTalk ? 'checked' : ''}><span></span></label>
    </div>
    <div class="toggle-row">
      <div class="t-main"><div class="t-title">Đọc to nghĩa tiếng Việt</div><div class="t-sub">${Voice.has('vi-VN') || !hasTTS ? 'Máy đọc nghĩa trước khi bạn nói' : 'Máy chưa có giọng tiếng Việt, có thể đọc không chuẩn'}</div></div>
      <label class="switch"><input type="checkbox" data-set="readVi" ${S.readVi ? 'checked' : ''}><span></span></label>
    </div>
  </div>`;
}
function bindQuickToggles(root) {
  root.querySelectorAll('.seg[data-set]').forEach((seg) => {
    seg.querySelectorAll('button').forEach((b) => (b.onclick = () => {
      S[seg.dataset.set] = isNaN(+b.dataset.v) ? b.dataset.v : +b.dataset.v;
      if (seg.dataset.set === 'accent') S.accent = b.dataset.v;
      seg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      saveStore();
    }));
  });
  root.querySelectorAll('input[type=checkbox][data-set]').forEach((c) => (c.onchange = () => { S[c.dataset.set] = c.checked; saveStore(); }));
}

/* ---------- Màn làm bài ----------
   Một lượt kiểm tra của cấp: lần 1 kiểm tra đủ cả cấp, các lần kiểm tra lại chỉ có những từ còn sai.
   Bài đang làm được lưu sau mỗi từ, tắt app mở lại vẫn kiểm tra tiếp đúng chỗ đang dở. */
let T = null;
async function startRound(n) {
  Voice.unlock(); // còn trong cú bấm vào cấp: mở khóa giọng đọc trước khi xin quyền mic
  const lv = LEVELS[n - 1];
  const mode = modeKey(), B = book(mode);
  const run = B.runs[n] || (B.runs[n] = { started: Date.now(), first: null, rounds: [], pending: [], wrong: [], live: null });
  if (!run.live) {
    const items = shuffle(run.first ? run.pending : lv.items);
    if (!items.length) return toast('Không có từ nào để kiểm tra.');
    run.live = { kind: run.first ? 'retake' : 'first', round: run.first ? run.rounds.length + 1 : 0, items, results: [], usedMs: 0, limitMs: 0, startedAt: Date.now() };
  }
  if (useMic()) {
    const m = await ensureMic();
    if (m === 'denied') toast('Bạn chưa cho phép mic. Bài này làm bằng gõ phím.', 4000);
    else if (m === 'nodevice') toast('Không tìm thấy mic. Bài này làm bằng gõ phím.', 4000);
  }
  const L = run.live;
  // thời gian làm bài tối đa = số từ × 3 giây, chỉ tính lúc trả lời
  if (!L.limitMs) L.limitMs = testLimitSec(L.items, useMic()) * 1000;
  saveStore();
  T = {
    lv: n, run, mode, kind: L.kind, round: L.round, items: L.items, pos: L.results.length,
    results: L.results.map(([i, ok, heard]) => ({ i, ok: !!ok, heard })),
    token: 0, paused: false, startedAt: L.startedAt, phase: 'idle', cancelTap: null,
    limitMs: L.limitMs, usedMs: L.usedMs, runFrom: null, timeUp: false,
    title: lv.title, sub: `${MODE_NAME[mode]} · ${L.kind === 'first' ? `Lần 1 · cả ${lv.phrase ? `${lv.size} ${lv.unit}` : 'cấp'}` : `Kiểm tra lại lần ${L.round}`}`,
    phrase: !!lv.phrase, unit: lv.unit, noun: lv.noun,
  };
  go('test');
}
function saveLive() {
  if (!T || !T.run.live) return;
  const L = T.run.live;
  L.results = T.results.map((r) => [r.i, r.ok ? 1 : 0, r.heard || '']);
  L.usedMs = T.usedMs + (T.runFrom != null ? performance.now() - T.runFrom : 0);
  L.limitMs = T.limitMs;
  saveStore();
}

SCREENS.test = () => {
  const ring = 2 * Math.PI * 56;
  app.innerHTML = `<div>
    <div class="test-top">
      <button class="icon-btn" id="tQuit" aria-label="Dừng bài">${ICON.close}</button>
      <div class="title">${esc(T.title)}<small>${esc(T.sub)} · <span id="tCount"></span></small></div>
      <button class="icon-btn" id="tPause" aria-label="Tạm dừng">${ICON.pause}</button>
    </div>
    <div class="progress"><i id="tBar" style="width:0"></i></div>
    <div class="scoreline">
      <span class="chip ok">${ICON.check}<span id="tOk">0</span></span>
      <span class="chip bad">${ICON.cross}<span id="tBad">0</span></span>
      ${T.limitMs ? `<span class="chip clock" id="tClockChip" title="Thời gian làm bài còn lại (chỉ tính lúc bạn trả lời)">${ICON.clock}<span id="tClock">${fmtClock(T.limitMs)}</span></span>` : ''}
    </div>
    <div class="card q-card">
      <div class="q-label">Nghĩa tiếng Việt
        <button class="icon-btn" id="tSayVi" style="width:34px;height:34px;border-radius:10px" aria-label="Đọc lại nghĩa">${ICON.speaker.replace('<svg', '<svg style="width:17px;height:17px"')}</button>
      </div>
      <div class="q-vi" id="tVi"></div>
      <div class="ring-wrap" id="tRing">
        <svg class="ring" viewBox="0 0 132 132"><circle class="ring-bg" cx="66" cy="66" r="56"/><circle class="ring-fg" id="tRingFg" cx="66" cy="66" r="56" stroke-dasharray="${ring}" stroke-dashoffset="0"/></svg>
        <div class="ring-center"><button class="mic" id="tMic" type="button" aria-label="Bấm để nói">${ICON.mic}</button></div>
        <span class="ring-sec" id="tSec">${fmtSec(S.seconds)}s</span>
      </div>
      <div class="q-status" id="tStatus"></div>
      <div class="q-heard" id="tHeard"></div>
      <form class="type-box hidden" id="tType" autocomplete="off">
        <input id="tInput" type="text" inputmode="latin" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Gõ tiếng Anh..." aria-label="Gõ tiếng Anh">
        <button class="btn" type="submit">Kiểm tra</button>
      </form>
      <div class="reveal hidden" id="tReveal"></div>
    </div>
    <div class="test-actions single" id="tActions"></div>
    <div class="kbd-hint" id="tKbd">Phím tắt: Space = tạm dừng/tiếp tục · Enter = ${T.unit} tiếp theo</div>
  </div>`;
  $('#tQuit').onclick = () => {
    pauseTest();
    if (confirm('Dừng bài ở đây? Lần sau bấm vào cấp này sẽ kiểm tra tiếp từ chỗ đang dở.')) { saveLive(); T = null; go('home'); }
    else resumeTest();
  };
  $('#tPause').onclick = () => (T.paused ? resumeTest() : pauseTest());
  $('#tSayVi').onclick = () => { if (T.phase !== 'listen') Voice.speak(W(T.items[T.pos]).vi, 'vi-VN'); };
  const onKey = (e) => {
    if (e.target.tagName === 'INPUT') return;
    if (e.code === 'Space') { e.preventDefault(); T.paused ? resumeTest() : pauseTest(); }
    else if (e.key === 'Enter') { const b = $('#tNext'); if (b) { e.preventDefault(); b.click(); } }
  };
  const onVis = () => { if (document.hidden && !T.paused) pauseTest(); };
  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', onVis);
  let clockTimer = null;
  if (T.limitMs) {
    clockTimer = setInterval(() => {
      if (!T || screen !== 'test') return;
      const left = clockLeft();
      $('#tClock').textContent = fmtClock(left);
      $('#tClockChip').classList.toggle('low', left <= 60000);
      if (left <= 0 && !T.timeUp) { T.timeUp = true; toast('Hết thời gian làm bài!'); finishTest(); }
    }, 500);
  }
  cleanup = () => { clearInterval(clockTimer); document.removeEventListener('keydown', onKey); document.removeEventListener('visibilitychange', onVis); T && (T.token++); };
  runWord();
};

/* Đồng hồ thời gian làm bài: chỉ chạy lúc người học trả lời (chờ bấm mic, đang nói, đang gõ), tạm dừng thì dừng */
function clockLeft() { return T.limitMs - T.usedMs - (T.runFrom != null ? performance.now() - T.runFrom : 0); }
function clockStart() { if (T && T.limitMs && T.runFrom == null) T.runFrom = performance.now(); }
function clockStop() { if (T && T.runFrom != null) { T.usedMs += performance.now() - T.runFrom; T.runFrom = null; } }

function updateTestHeader() {
  const done = T.results.length;
  $('#tCount').textContent = `${Math.min(T.pos + 1, T.items.length)}/${T.items.length}`;
  $('#tBar').style.width = pct(done, T.items.length) + '%';
  $('#tOk').textContent = T.results.filter((r) => r.ok).length;
  $('#tBad').textContent = T.results.filter((r) => !r.ok).length;
}
function setRing(frac, cls) {
  const fg = $('#tRingFg'); if (!fg) return;
  const len = 2 * Math.PI * 56;
  fg.style.transition = 'none';
  fg.style.strokeDashoffset = String(len * (1 - frac));
  const wrap = $('#tRing'); wrap.classList.remove('live', 'ok', 'bad'); if (cls) wrap.classList.add(cls);
}
function animateRing(ms) {
  const fg = $('#tRingFg'); if (!fg) return;
  const len = 2 * Math.PI * 56;
  fg.style.transition = 'none'; fg.style.strokeDashoffset = '0';
  void fg.getBoundingClientRect();
  fg.style.transition = `stroke-dashoffset ${ms}ms linear`;
  fg.style.strokeDashoffset = String(len);
  const sec = $('#tSec'); const end = performance.now() + ms; const tok = T.token;
  const tick = () => {
    if (!sec.isConnected || !T || T.token !== tok || T.phase !== 'listen') return;
    const left = Math.max(0, (end - performance.now()) / 1000);
    sec.textContent = (ms % 1000 ? fmtSec(left.toFixed(1)) : Math.ceil(left)) + 's';
    if (performance.now() < end) requestAnimationFrame(tick);
  };
  tick();
}
/* Tô đậm từ (hoặc cụm từ) trong câu ví dụ */
function markInExample(w) {
  const ex = esc(w.ex);
  if (!isPhrase(w.i)) return ex.replace(new RegExp(`\\b(${w.en.replace(/[^a-z]/gi, '')}\\w*)`, 'i'), '<mark>$1</mark>');
  const key = esc(w.en.replace(/[?!.,]+$/, ''));
  const at = ex.toLowerCase().indexOf(key.toLowerCase());
  return at < 0 ? ex : `${ex.slice(0, at)}<mark>${ex.slice(at, at + key.length)}</mark>${ex.slice(at + key.length)}`;
}
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
/* Cách sửa khi mic lỗi, theo loại máy */
function micFixHtml(err) {
  if (err === 'network') return '<ul class="fix-list"><li>Nhận giọng nói cần Internet. Kiểm tra lại mạng rồi bấm <b>Thử lại mic</b>.</li></ul>';
  if (err === 'stuck') {
    return `<ul class="fix-list">
      <li>Bấm <b>Thử lại mic</b> và nói lại. Câu này chưa bị tính sai.</li>
      <li>Vẫn kẹt: tắt hẳn ${isIOS ? 'Safari' : 'trình duyệt'} (vuốt đóng app), mở lại app rồi kiểm tra tiếp, bài đang làm vẫn còn.</li>
      <li>Mở app bằng ${isIOS ? '<b>Safari</b>' : '<b>Chrome</b>'}, không mở trong Zalo, Facebook, Messenger.</li>
      <li>Thử tắt <b>Đọc nghĩa tiếng Việt</b> ở mục Cách làm bài: một số máy đọc xong là mic bị kẹt.</li>
      <li>Vẫn không được thì chọn <b>Gõ phím</b>, và vào Cài đặt &gt; <b>Nhật ký mic</b> chụp màn hình gửi thầy cô.</li>
    </ul>`;
  }
  if (isIOS) {
    return `<ul class="fix-list">
      <li>Mở <b>Cài đặt</b> &gt; <b>Safari</b> &gt; <b>Micrô</b>: chọn <b>Cho phép</b> (hoặc <b>Hỏi</b>).</li>
      <li>Mở <b>Cài đặt</b> &gt; <b>Cài đặt chung</b> &gt; <b>Bàn phím</b>: bật <b>Đọc chính tả</b> (Safari cần mục này để nghe giọng nói).</li>
      <li>Nếu máy có đặt giới hạn: <b>Cài đặt</b> &gt; <b>Thời gian sử dụng</b> &gt; <b>Giới hạn nội dung &amp; quyền riêng tư</b> &gt; <b>Ứng dụng được phép</b>: bật <b>Siri &amp; Đọc chính tả</b>.</li>
      <li>Tắt hẳn Safari (vuốt lên đóng app) rồi mở lại, bấm <b>Thử lại mic</b>.</li>
    </ul>`;
  }
  return `<ul class="fix-list">
    <li>Bấm biểu tượng ổ khóa cạnh thanh địa chỉ, cho phép <b>Micro</b>, rồi bấm <b>Thử lại mic</b>.</li>
    <li>Xem mic có cắm chưa, có app khác (Zalo, Meet...) đang dùng mic không.</li>
  </ul>`;
}
/* Mic lỗi giữa bài: hiện cách sửa, cho chọn thử lại mic hoặc gõ phím câu này. Đồng hồ không chạy lúc này. */
function micTrouble(err) {
  return new Promise((resolve) => {
    const rv = $('#tReveal');
    rv.className = 'reveal bad';
    rv.innerHTML = `<span class="verdict bad">${ICON.micOff}Mic lỗi</span>
      <div class="small" style="margin-top:8px">Lỗi: ${esc(micErrorText(err))}.</div>${micFixHtml(err)}`;
    $('#tStatus').textContent = 'Mic chưa chạy';
    $('#tActions').className = 'test-actions';
    $('#tActions').innerHTML = `<button class="btn ghost" id="tTypeNow">${ICON.keyboard}Gõ phím</button><button class="btn" id="tRetry">${ICON.redo}Thử lại mic</button>`;
    const pick = (v) => { if (T) T.cancelTap = null; rv.classList.add('hidden'); $('#tActions').innerHTML = ''; resolve(v); };
    $('#tRetry').onclick = () => pick('retry');
    $('#tTypeNow').onclick = () => pick('type');
    T.cancelTap = () => resolve('cancel');
  });
}

async function runWord() {
  const tok = ++T.token;
  const alive = () => T && T.token === tok && screen === 'test';
  if (T.pos >= T.items.length) return finishTest();
  const w = W(T.items[T.pos]);
  T.phase = 'prompt';
  updateTestHeader();
  $('#tVi').textContent = w.vi;
  $('#tHeard').textContent = '';
  $('#tReveal').classList.add('hidden');
  $('#tActions').innerHTML = '';
  const secs = answerSeconds(w.i);
  const noun = T.noun;
  $('#tSec').textContent = fmtSec(secs) + 's';
  setRing(1);
  $('#tMic').innerHTML = useMic() ? ICON.mic : ICON.micOff;
  $('#tStatus').textContent = S.readVi ? 'Đang đọc nghĩa...' : 'Chuẩn bị...';
  // mic vừa kẹt thì không đọc nghĩa lại (giọng đọc có thể làm mic kẹt trên một số máy), chỉ chờ chút cho mic nghỉ
  const reread = !T.skipRead; T.skipRead = false;
  if (S.readVi && reread) await Voice.speak(w.vi, 'vi-VN', 1.05); else await sleep(500);
  if (!alive()) return;

  let verdict = null, heard = '';
  let byVoice = useMic();
  T.phase = 'listen';
  if (byVoice) {
    // Chế độ "bấm để nói": chờ người học bấm nút mic (cần trên iPhone/iPad, máy chặn mic tự bật)
    const res = await new Promise((resolve) => {
      let windowEnd = null;
      const start = () => {
        clockStop(); // lúc máy mở mic không tính
        T.usedAtTap = T.usedMs; // mic kẹt thì trả lại phần giờ của lần nghe hỏng
        $('#tMic').onclick = null;
        $('#tRing').classList.remove('tap');
        $('#tStatus').textContent = 'Đang mở mic...';
        listenFor(w.en, secs * 1000, {
          onStart: (ms) => {
            if (!alive()) return;
            clockStart(); clearTimeout(windowEnd); windowEnd = setTimeout(clockStop, ms);
            $('#tStatus').textContent = `Nói ${noun} tiếng Anh! (${fmtSec(secs)} giây)`; $('#tRing').classList.add('live'); animateRing(ms);
          },
          onSound: () => { if (alive() && !$('#tHeard').textContent) $('#tHeard').innerHTML = '<span class="muted">Đang nghe...</span>'; },
          onHeard: (h) => { if (alive()) $('#tHeard').innerHTML = `Máy nghe: <b>${esc(h)}</b>`; },
        }).then((r) => { clearTimeout(windowEnd); clockStop(); resolve(r); });
      };
      T.cancelTap = () => { clearTimeout(windowEnd); clockStop(); resolve({ verdict: null, heard: '', error: 'cancel' }); };
      if (S.pushToTalk) {
        clockStart(); // thời gian chờ bấm mic là thời gian nghĩ, có tính
        $('#tStatus').textContent = `Bấm nút mic rồi nói (${fmtSec(secs)} giây)`;
        $('#tRing').classList.add('tap');
        $('#tMic').onclick = start;
      } else start();
    });
    if (T) T.cancelTap = null;
    if (!alive()) return;
    // Mic kẹt (máy không mở được phiên nghe, bấm mà máy im, hết giờ máy không trả lời): lỗi của máy, không tính sai cho người học.
    // Lần đầu: tự mở lại mic cho nói lại từ này. Kẹt 2 lần liền: hiện cách sửa, cho chọn Thử lại mic hoặc Gõ phím.
    const fault = res.fault && res.error !== 'cancel' ? res.fault : null;
    if (fault) {
      T.micFaults = (T.micFaults || 0) + 1;
      if (T.usedAtTap != null) T.usedMs = T.usedAtTap;
      if (T.micFaults === 1) { toast('Mic chưa nghe được, máy đã mở lại mic. Bấm mic nói lại nhé.', 3500); T.skipRead = true; return runWord(); }
    } else if (res.error !== 'cancel') T.micFaults = 0;
    if (fault || (res.error && !['no-start', 'no-speech', 'aborted', 'cancel'].includes(res.error))) {
      // mic lỗi: chỉ cách sửa, cho thử lại mic (vd sau khi bật lại quyền mic) hoặc gõ phím
      const err = fault ? 'stuck' : res.error;
      const pick = err === 'unsupported' ? 'type' : await micTrouble(err);
      if (!alive()) return;
      if (pick === 'retry') { micBlocked = false; T.micFaults = 1; return runWord(); }
      if (fault) micBlocked = true; // mic kẹt mà chọn gõ phím: các từ còn lại gõ phím luôn
      byVoice = false;
      // chuyển sang gõ phím: cộng thêm phần thời gian gõ còn thiếu (mic hỏng hẳn thì tính cho các từ còn lại, không thì chỉ từ này)
      const rest = micBlocked ? T.items.slice(T.pos) : [T.items[T.pos]];
      if (T.limitMs) T.limitMs += (testLimitSec(rest, false) - testLimitSec(rest, true)) * 1000;
    }
    if (byVoice) { verdict = res.verdict; heard = res.heard; }
  }
  if (!byVoice) {
    // Không dùng được mic: gõ từ tiếng Anh, máy tự chấm
    const ms = typeSeconds(w.i) * 1000;
    $('#tMic').innerHTML = ICON.keyboard;
    $('#tStatus').textContent = `Gõ ${noun} tiếng Anh rồi bấm Enter`;
    $('#tHeard').textContent = '';
    const box = $('#tType'), inp = $('#tInput');
    box.classList.remove('hidden'); inp.value = ''; inp.disabled = false;
    try { inp.focus({ preventScroll: true }); } catch (e) { inp.focus(); }
    $('#tRing').classList.add('live');
    animateRing(ms);
    $('#tStatus').textContent = `Gõ ${noun} tiếng Anh rồi bấm Enter (${Math.round(ms / 1000)} giây)`;
    clockStart();
    const typed = await new Promise((resolve) => {
      const t = setTimeout(() => resolve(inp.value), ms);
      box.onsubmit = (e) => { e.preventDefault(); clearTimeout(t); resolve(inp.value); };
      T.cancelTap = () => { clearTimeout(t); resolve(null); };
    });
    clockStop();
    if (T) T.cancelTap = null;
    inp.disabled = true; box.onsubmit = (e) => e.preventDefault();
    if (!alive()) return;
    box.classList.add('hidden');
    heard = (typed || '').trim();
    // khi gõ: phải gõ đúng hết từng chữ cái, sai 1 chữ cũng tính sai (không có "gần đúng");
    // đồng âm (two/to) không tính; gõ đúng chính tả từ trùng nghĩa (say/speak, Me too/Same here) vẫn tính đúng.
    // Cụm từ: bắt buộc gõ dấu ' (don't), không cần gõ ? ! . , và không phân biệt hoa/thường
    const nh = norm(heard), nt = norm(w.en);
    verdict = !heard ? null : nh === nt ? 'exact' : (SYN[nt] || []).includes(nh) ? 'syn' : null;
  }

  T.phase = 'reveal';
  const ok = !!verdict;
  const exEsc = markInExample(w);
  const rv = $('#tReveal');
  rv.className = 'reveal' + (ok ? ' ok' : ' bad');
  rv.innerHTML = `
    ${ok ? `<span class="verdict ${verdict === 'exact' ? 'ok' : 'near'}">${ICON.check}${VERDICT_TEXT[verdict]}</span>`
      : `<span class="verdict bad">${ICON.cross}${heard ? 'Chưa đúng' : 'Hết giờ'}</span>`}
    <div class="reveal-word"><span class="en">${esc(w.en)}</span>${w.ipa ? `<span class="ipa">${esc(w.ipa)}</span>` : ''}</div>
    ${w.ex ? `<div class="example">${exEsc}<span class="vi">${esc(w.exVi)}</span></div>` : `<div class="example"><span class="vi">${esc(w.vi)}</span></div>`}
    <div class="speak-btns">
      <button class="btn sm secondary" id="tHear">${ICON.speaker}Nghe lại</button>
      <button class="btn sm ghost" id="tSlow">${ICON.slow}Nghe chậm</button>
    </div>`;
  $('#tHear').onclick = () => speakEn(w.en);
  $('#tSlow').onclick = () => speakEn(w.en, true);
  setRing(1, ok ? 'ok' : 'bad');
  $('#tMic').innerHTML = ok ? ICON.check : ICON.cross;
  $('#tSec').textContent = '0s';
  $('#tStatus').textContent = ok
    ? ({ exact: 'Tuyệt!', near: byVoice ? 'Gần đúng, nghe lại cho chuẩn nhé' : 'Gần đúng, xem lại chính tả nhé', syn: `Đúng nghĩa! ${cap(T.unit)} cần tìm ở đây là "${w.en}"` })[verdict]
    : (heard ? 'Chưa đúng rồi' : 'Hết giờ');
  const what = byVoice ? 'Máy nghe' : 'Bạn gõ';
  const heardHtml = !byVoice && !ok ? typoHtml(heard, typeTarget(w.en)) : esc(heard);
  $('#tHeard').innerHTML = heard ? `${what}: <b>${heardHtml}</b> · Đáp án: <b>${esc(w.en)}</b>` : (byVoice ? 'Máy chưa nghe thấy gì' : 'Bạn chưa gõ gì');

  const record = (isOk) => {
    T.results.push({ i: w.i, ok: isOk, near: verdict === 'near', heard, typed: !byVoice });
    saveLive();
    updateTestHeader();
  };

  record(ok);
  $('#tActions').className = 'test-actions single';
  $('#tActions').innerHTML = `<button class="btn" id="tNext">${T.pos + 1 >= T.items.length ? 'Xem kết quả' : `${cap(T.unit)} tiếp theo`}${ICON.next}</button>`;
  $('#tKbd').textContent = `Phím tắt: Space = tạm dừng/tiếp tục · Enter = ${T.unit} tiếp theo`;
  $('#tNext').onclick = () => { if (!alive()) return; Voice.unlock(); T.pos++; runWord(); };
  await speakEn(w.en);
  if (!alive()) return;
  if (S.autoNext) {
    await sleep(ok ? 900 : 1800);
    if (!alive()) return;
    T.pos++; runWord();
  }
}

function pauseTest() {
  if (!T || T.paused) return;
  T.paused = true; T.token++; Voice.stop(); stopListening(); if (T.cancelTap) T.cancelTap(); clockStop();
  // nếu đã chấm xong từ hiện tại thì khi tiếp tục sẽ sang từ mới
  if (T.results.length > T.pos) T.pos = T.results.length;
  $('#tPause').innerHTML = ICON.play;
  $('#tStatus').textContent = 'Đang tạm dừng';
  setRing(1); $('#tRing').classList.remove('live', 'tap'); $('#tType').classList.add('hidden');
  $('#tActions').className = 'test-actions single';
  $('#tActions').innerHTML = `<button class="btn" id="tResume">${ICON.play}Tiếp tục</button>`;
  $('#tResume').onclick = resumeTest;
  saveLive();
}
function resumeTest() {
  Voice.unlock();
  if (!T || !T.paused) return;
  T.paused = false;
  $('#tPause').innerHTML = ICON.pause;
  runWord();
}

function finishTest() {
  T.token++;
  Voice.stop(); stopListening(); if (T.cancelTap) T.cancelTap(); clockStop();
  const run = T.run, lv = LEVELS[T.lv - 1], B = book(T.mode);
  // hết giờ: các từ chưa kịp làm tính là sai và vào lần kiểm tra lại
  const answered = new Set(T.results.map((r) => r.i));
  const left = T.items.filter((i) => !answered.has(i));
  const wrong = T.results.filter((r) => !r.ok).map((r) => [r.i, r.heard || '', 0]).concat(left.map((i) => [i, '', 1]));
  const n = T.items.length, c = n - wrong.length;
  const res = { t: Date.now(), n, c, left: left.length, used: Math.round(T.usedMs / 1000), limitSec: Math.round(T.limitMs / 1000) };
  if (T.kind === 'first') run.first = res; else run.rounds.push(res);
  run.pending = wrong.map((x) => x[0]); run.wrong = wrong; run.live = null;
  const d = todayKey(); if (!store.days.includes(d)) store.days.push(d);
  if (store.days.length > 400) store.days.splice(0, store.days.length - 400);
  T = null;
  if (!wrong.length) {
    // hết từ sai: hoàn thành cấp, ghi vào báo cáo tổng hợp, xóa từ sai và bài kiểm tra của cấp
    const rep = { id: Date.now(), t: Date.now(), started: run.started, lv: lv.n, name: lv.name, first: { c: run.first.c, n: run.first.n }, retakes: run.rounds.length };
    B.reports.push(rep);
    delete B.runs[lv.n];
    saveStore();
    return go('done', rep.id);
  }
  saveStore();
  go('result', lv.n);
}

const ringSvg = (p) => {
  const len = 2 * Math.PI * 62;
  return `<div class="big-ring">
    <svg viewBox="0 0 150 150"><circle class="ring-bg" cx="75" cy="75" r="62"/><circle class="ring-fg" cx="75" cy="75" r="62" stroke-dasharray="${len}" stroke-dashoffset="${len * (1 - p / 100)}" style="stroke:${p >= 80 ? 'var(--ok)' : p >= 50 ? 'var(--warn)' : 'var(--bad)'}"/></svg>
    <div class="pct"><div>${p}%<small>đạt</small></div></div>
  </div>`;
};
const firstStats = (c, n) => `<div class="stat-grid">
    <div class="stat ok"><b>${c}/${n}</b><span>Câu đúng</span></div>
    <div class="stat bad"><b>${n - c}/${n}</b><span>Câu sai</span></div>
    <div class="stat"><b>${pct(c, n)}%</b><span>Đạt</span></div>
  </div>`;

/* ---------- Kết quả của lượt kiểm tra đang dở: báo cáo lần 1, các lần kiểm tra lại, nút kiểm tra lại ---------- */
SCREENS.result = (n) => {
  const lv = LEVELS[n - 1]; const run = book().runs[n];
  if (!run) return go('home');
  const F = run.first, L = run.live;
  const last = run.rounds[run.rounds.length - 1];
  const nextRound = run.rounds.length + 1;
  let action;
  if (L) {
    const done = L.results.length, total = L.items.length;
    action = `<div class="notice info" style="margin-top:14px">${ICON.info}<div>Bạn đang kiểm tra dở <b>${L.kind === 'first' ? 'lần 1' : `kiểm tra lại lần ${L.round}`}</b>: đã làm ${done}/${total} ${lv.unit}.</div></div>
      <button class="btn block" id="rGo" style="margin-top:10px">${ICON.next}Kiểm tra tiếp (còn ${total - done} ${lv.unit})</button>`;
  } else {
    action = `${last ? `<div class="notice ${last.c === last.n ? 'info' : ''}" style="margin-top:14px">${ICON.redo}<div><b>Kiểm tra lại lần ${run.rounds.length}:</b> đúng ${last.c}/${last.n}, còn ${last.n - last.c} ${lv.unit} sai${last.left ? ` (có ${last.left} ${lv.unit} hết giờ chưa kịp làm)` : ''}.</div></div>` : ''}
      <button class="btn block" id="rGo" style="margin-top:12px">${ICON.redo}Kiểm tra lại ${run.pending.length} ${lv.unit} sai</button>
      <div class="small muted center" style="margin-top:6px">Kiểm tra lại lần ${nextRound} · làm bài tối đa ${fmtLimit(testLimitSec(run.pending, useMic()))}</div>`;
  }
  app.innerHTML = `<div>
    ${topbar(lv.tag)}
    ${F ? `<div class="card sum-hero">
      <div class="section-title" style="margin:0 0 6px">Báo cáo lần 1</div>
      ${ringSvg(pct(F.c, F.n))}
      <div class="muted small">${esc(lv.title)} · ${MODE_NAME[modeKey()]} · ${fmtDate(F.t)}</div>
      ${F.left ? `<div class="small" style="margin-top:6px;color:var(--bad);font-weight:600">Hết giờ, ${F.left} ${lv.unit} chưa kịp làm, tính là sai</div>` : ''}
      ${firstStats(F.c, F.n)}
    </div>` : `<div class="card"><div class="level-name">${esc(lv.title)}</div><div class="level-meta">${lv.size} ${lv.unit} · ${esc(lv.fileRef)}</div></div>`}
    ${action}
    ${!L && run.wrong.length ? `<div class="section-title">${run.wrong.length} ${lv.unit} còn sai</div>
      <div class="word-list">${run.wrong.map(([i, heard, left]) => wordRow(i, { heard, left: !!left, showHeard: true, typed: modeKey() === 'type' })).join('')}</div>` : ''}
    ${run.rounds.length ? `<div class="section-title">Các lần kiểm tra lại</div>
      <div class="word-list">${run.rounds.map((r, k) => `<div class="hist-row"><div class="h-main"><div class="h-title">Kiểm tra lại lần ${k + 1}</div><div class="h-sub">${fmtDate(r.t)} · đúng ${r.c}/${r.n} · còn ${r.n - r.c} ${lv.unit} sai</div></div><span class="pill ${grade(pct(r.c, r.n))}">${pct(r.c, r.n)}%</span></div>`).join('')}</div>` : ''}
    <div class="btn-row" style="margin-top:18px">
      <button class="btn ghost" id="rHome">Trang chủ</button>
      <button class="btn ghost" id="rReport">${ICON.chart}Báo cáo tổng hợp</button>
    </div>
  </div>`;
  bindBack(app); bindWordRows(app);
  $('#rGo').onclick = () => startRound(n);
  $('#rHome').onclick = () => go('home');
  $('#rReport').onclick = () => go('report');
};

/* ---------- Hoàn thành cấp ---------- */
SCREENS.done = (id) => {
  const r = book().reports.find((x) => x.id === id);
  if (!r) return go('home');
  const lv = LEVELS[r.lv - 1];
  app.innerHTML = `<div>
    ${topbar(lv.phrase ? 'Hoàn thành' : 'Hoàn thành cấp')}
    <div class="card sum-hero">
      <div style="font-size:46px;line-height:1">🎉</div>
      <h2 class="sum-title" style="margin-top:8px">Hoàn thành ${lv.phrase ? `${lv.size} ${lv.noun}` : `cấp ${lv.code}`}!</h2>
      <div class="muted small">${esc(lv.title)} · ${MODE_NAME[modeKey()]} · ${fmtDate(r.t)}</div>
      <div style="margin-top:10px;font-weight:700">${r.retakes ? `Kiểm tra lại ${r.retakes} lần thì hết ${lv.unit} sai` : 'Đúng hết ngay lần 1, không phải kiểm tra lại'}</div>
      <div class="section-title" style="margin:18px 0 0">Báo cáo lần 1</div>
      ${firstStats(r.first.c, r.first.n)}
    </div>
    <p class="small muted center" style="margin:12px 6px">Đã lưu vào Báo cáo tổng hợp. Danh sách ${lv.unit} sai đã làm mới, lần sau bấm vào ${lv.phrase ? `phần ${lv.noun}` : 'cấp'} sẽ kiểm tra lại từ đầu.</p>
    <div class="btn-row">
      <button class="btn ghost" id="dHome">Trang chủ</button>
      <button class="btn" id="dReport">${ICON.chart}Báo cáo tổng hợp</button>
    </div>
  </div>`;
  bindBack(app);
  $('#dHome').onclick = () => go('home');
  $('#dReport').onclick = () => go('report');
};

function wordRow(i, { heard = '', showHeard = false, left = false, typed = false } = {}) {
  const w = W(i);
  return `<div class="word-row">
    <div class="w-main">
      <div class="w-en">${esc(w.en)}<span class="ipa">${esc(w.ipa)}</span></div>
      <div class="w-vi">${esc(w.vi)}</div>
      ${showHeard ? `<div class="w-heard">${left ? '<span class="muted">Hết giờ, chưa kịp làm</span>' : heard ? (typed ? `Bạn gõ: <b>${typoHtml(heard, typeTarget(w.en))}</b>` : `Trả lời: <span class="h">${esc(heard)}</span>`) : '<span class="muted">Không nghe thấy / hết giờ</span>'}</div>` : ''}
    </div>
    <button class="icon-btn" data-say="${i}" aria-label="Nghe ${esc(w.en)}">${ICON.speaker}</button>
  </div>`;
}
function bindWordRows(root) {
  root.querySelectorAll('[data-say]').forEach((b) => (b.onclick = () => speakEn(W(+b.dataset.say).en)));
}

/* ---------- Báo cáo tổng hợp: chỉ lấy số liệu báo cáo lần 1 và số lần kiểm tra lại để hoàn thành cấp ---------- */
SCREENS.report = (mode = modeKey()) => {
  const R = book(mode).reports;
  // xếp theo cấp: mỗi lần hoàn thành cấp ghi kết quả lần 1 (đúng / sai / tổng, đạt %) và số lần kiểm tra lại
  const levelBlock = (lv) => {
    const list = R.filter((r) => r.lv === lv.n);
    return `<div class="card" style="margin-bottom:12px">
      <div class="row">${levelBadge(lv)}<div class="grow"><div class="level-name">${esc(lv.title)}</div>
        <div class="level-meta">${list.length ? `Đã hoàn thành ${list.length} lần` : 'Chưa hoàn thành'}</div></div></div>
      ${list.map((r, k) => { const p = pct(r.first.c, r.first.n); return `
        <div style="margin-top:14px">
          <div class="small" style="font-weight:700">Hoàn thành lần ${k + 1} <span class="muted" style="font-weight:500">· ${fmtDate(r.t)}</span></div>
          <div class="stat-grid" style="grid-template-columns:repeat(4,1fr);gap:6px;margin-top:6px">
            <div class="stat ok"><b style="font-size:17px">${r.first.c}/${r.first.n}</b><span>Đúng</span></div>
            <div class="stat bad"><b style="font-size:17px">${r.first.n - r.first.c}/${r.first.n}</b><span>Sai</span></div>
            <div class="stat"><b style="font-size:17px">${p}%</b><span>Đạt</span></div>
            <div class="stat"><b style="font-size:17px">${r.retakes} lần</b><span>Kiểm tra lại</span></div>
          </div>
        </div>`; }).join('')}
    </div>`;
  };
  // báo cáo của 240B, 240C, 220A, 220B, 219 làm trước bản 2.4.4 (các cấp này nay đã chia đôi): vẫn giữ, xem ở cuối
  const oldBlock = () => {
    const list = R.filter((r) => r.old);
    if (!list.length) return '';
    return `<div class="card" style="margin-bottom:12px">
      <div class="level-name">Cấp cũ trước khi chia lại</div>
      <div class="level-meta">240B, 240C, 220A, 220B, 219 nay đã chia nhỏ. Kết quả đã hoàn thành trước đây vẫn giữ ở đây.</div>
      ${list.map((r) => { const p = pct(r.first.c, r.first.n); return `
        <div style="margin-top:14px">
          <div class="small" style="font-weight:700">${esc(r.name || 'Cấp cũ')} <span class="muted" style="font-weight:500">· ${fmtDate(r.t)}</span></div>
          <div class="stat-grid" style="grid-template-columns:repeat(4,1fr);gap:6px;margin-top:6px">
            <div class="stat ok"><b style="font-size:17px">${r.first.c}/${r.first.n}</b><span>Đúng</span></div>
            <div class="stat bad"><b style="font-size:17px">${r.first.n - r.first.c}/${r.first.n}</b><span>Sai</span></div>
            <div class="stat"><b style="font-size:17px">${p}%</b><span>Đạt</span></div>
            <div class="stat"><b style="font-size:17px">${r.retakes} lần</b><span>Kiểm tra lại</span></div>
          </div>
        </div>`; }).join('')}
    </div>`;
  };
  app.innerHTML = `<div>
    ${topbar('Báo cáo tổng hợp')}
    <div class="seg" id="rMode" style="display:flex;margin-bottom:12px">${['voice', 'type'].map((m) => `<button data-v="${m}" style="flex:1" class="${m === mode ? 'on' : ''}">Chế độ ${MODE_NAME[m]}</button>`).join('')}</div>
    <p class="muted small" style="margin:0 2px 12px">Chế độ <b>${MODE_NAME[mode]}</b>, theo từng cấp: kết quả kiểm tra lần 1 (số từ đúng, số từ sai trên tổng số từ, đạt bao nhiêu %) và số lần kiểm tra lại để hoàn thành cấp.</p>
    ${LEVELS.map(levelBlock).join('')}
    ${oldBlock()}

    <div class="section-title">Dữ liệu trên máy này</div>
    <div class="card">
      <p class="small muted" style="margin:0 0 12px">Báo cáo chỉ lưu trong trình duyệt của máy này. Muốn chuyển sang máy khác, hãy xuất file rồi nhập ở máy kia.</p>
      <div class="btn-row">
        <button class="btn ghost sm" id="rExport">${ICON.download}Xuất dữ liệu</button>
        <button class="btn ghost sm" id="rImport">Nhập dữ liệu</button>
      </div>
      <button class="btn ghost sm block" id="rReset" style="margin-top:10px;color:var(--bad)">Xóa toàn bộ dữ liệu</button>
      <input type="file" id="rFile" accept="application/json,.json" hidden>
    </div>
  </div>`;
  bindBack(app);
  $('#rMode').querySelectorAll('button').forEach((b) => (b.onclick = () => go('report', b.dataset.v)));
  $('#rExport').onclick = () => {
    const blob = new Blob([JSON.stringify(store)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `bao-cao-1923-tu-${todayKey()}.json`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  $('#rImport').onclick = () => $('#rFile').click();
  $('#rFile').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (!d || typeof d !== 'object' || !(d.books || Array.isArray(d.reports))) throw new Error('bad');
      if (!confirm('Thay dữ liệu hiện tại bằng dữ liệu trong file?')) return;
      store.books = migrateBooks(readBooks(d), d.split); store.days = Array.isArray(d.days) ? d.days : []; Object.assign(S, d.settings || {});
      saveStore(); toast('Đã nhập dữ liệu.'); go('report', mode);
    } catch (err) { toast('File không đúng định dạng.'); }
  };
  $('#rReset').onclick = () => {
    if (!confirm('Xóa toàn bộ báo cáo và bài đang kiểm tra dở của cả hai chế độ Nói và Gõ phím trên máy này? Không hoàn tác được.')) return;
    store.books = readBooks({}); store.days = []; saveStore(); toast('Đã xóa dữ liệu.'); go('report', mode);
  };
};

/* ---------- Cài đặt ---------- */
SCREENS.settings = () => {
  const vVi = Voice.pick('vi-VN'), vEn = Voice.pick(S.accent);
  app.innerHTML = `<div>
    ${topbar('Cài đặt')}
    <div class="card"><div class="toggles">
      <div class="toggle-row row-wrap">
        <div class="t-main"><div class="t-title">Thời gian nói mỗi từ</div><div class="t-sub">Chỉ cho chế độ Nói, phần 1.923 từ. Cụm từ, câu giao tiếp tính theo số từ. Gõ phím tự tính theo độ dài từ.</div></div>
        <div class="seg" data-set="seconds">${SECOND_CHOICES.map((s) => `<button data-v="${s}" class="${S.seconds === s ? 'on' : ''}">${fmtSec(s)}s</button>`).join('')}</div>
      </div>
      <div class="toggle-row">
        <div class="t-main"><div class="t-title">Giọng tiếng Anh</div><div class="t-sub">Dùng cho cả phát âm và nhận giọng nói</div></div>
        <div class="seg" data-set="accent"><button data-v="en-US" class="${S.accent === 'en-US' ? 'on' : ''}">Mỹ</button><button data-v="en-GB" class="${S.accent === 'en-GB' ? 'on' : ''}">Anh</button></div>
      </div>
      <div class="toggle-row">
        <div class="t-main"><div class="t-title">Tự sang từ tiếp theo</div><div class="t-sub">Tắt nếu muốn tự bấm sau mỗi từ</div></div>
        <label class="switch"><input type="checkbox" data-set="autoNext" ${S.autoNext ? 'checked' : ''}><span></span></label>
      </div>
    </div></div>
    <div class="section-title">Cách làm bài</div>
    <div class="card">${quickToggles()}</div>
    <div class="section-title">Kiểm tra máy</div>
    <div class="card">
      <div class="status-list">${deviceStatus(vVi, vEn)}</div>
      <div class="btn-row" style="margin-top:14px">
        <button class="btn ghost sm" id="sTestVoice">${ICON.speaker}Thử loa</button>
        <button class="btn ghost sm" id="sTestMic">${ICON.mic}Thử mic</button>
      </div>
      <div class="small center" id="sMicOut" style="margin-top:10px;min-height:22px"></div>
    </div>
    <div class="section-title">Nhật ký mic</div>
    <div class="card">
      <div class="small muted">Máy bị "nói mà mic không nhận" thì chụp màn hình phần này gửi thầy cô.</div>
      <div class="small" style="margin-top:8px"><b>${esc(browserInfo())}</b> · bản ${APP_VERSION}</div>
      <div class="mic-log" id="sMicLog">${micLogHtml()}</div>
      <div class="btn-row" style="margin-top:12px"><button class="btn ghost sm" id="sCopyLog">Chép nhật ký</button></div>
    </div>
    <div class="center" style="margin-top:18px"><button class="link-btn" id="sHelp">Hướng dẫn & giới hạn</button></div>
    <p class="small muted center" style="margin-top:6px">Phiên bản ${APP_VERSION}</p>
  </div>`;
  bindBack(app); bindQuickToggles(app);
  $('#sHelp').onclick = () => go('help');
  $('#sTestVoice').onclick = async () => { await Voice.speak('Xin chào, mình là giọng tiếng Việt.', 'vi-VN'); speakEn('Hello! This is the English voice.'); };
  $('#sTestMic').onclick = async () => {
    const out = $('#sMicOut');
    if (!getSR()) { out.textContent = 'Trình duyệt này không có nhận giọng nói.'; return; }
    out.textContent = 'Hãy nói "hello"...';
    const r = await listenFor('hello', 4000, { onHeard: (h) => (out.innerHTML = `Máy nghe: <b>${esc(h)}</b>`) });
    if (!out.isConnected) return;
    if (r.error) out.innerHTML = `<span style="color:var(--bad)">Lỗi mic: ${esc(micErrorText(r.error))}</span>${micFixHtml(r.error)}<div class="muted">Sửa xong bấm <b>Thử mic</b> lần nữa.</div>`;
    else if (r.verdict) out.innerHTML = `<span style="color:var(--ok);font-weight:700">Mic hoạt động tốt!</span> Máy nghe: <b>${esc(r.heard)}</b>`;
    else out.innerHTML = r.heard ? `Máy nghe: <b>${esc(r.heard)}</b> (mic chạy được)` : 'Không nghe thấy gì. Kiểm tra lại mic.';
    if (!r.error) micBlocked = false;
    $('.status-list').innerHTML = deviceStatus(vVi, vEn);
    $('#sMicLog').innerHTML = micLogHtml();
  };
  $('#sCopyLog').onclick = async () => {
    const text = [`${browserInfo()} · bản ${APP_VERSION}`, navigator.userAgent,
      ...micLog.slice().reverse().map((x) => `${new Date(x.t).toLocaleString('vi-VN')} | ${x.w} | ${x.v || 'sai'} | nghe: ${x.h || '-'} | ${x.f ? 'kẹt:' + x.f : ''}${x.e ? ' lỗi:' + x.e : ''} | ${x.ev}`)].join(String.fromCharCode(10));
    try { await navigator.clipboard.writeText(text); toast('Đã chép nhật ký, dán vào Zalo gửi thầy cô nhé.'); }
    catch (e) { toast('Máy không cho chép, bạn chụp màn hình giúp nhé.'); }
  };
};
/* Trình duyệt đang mở app và cách mở (để biết máy nào hay kẹt mic) */
function browserInfo() {
  const ua = navigator.userAgent;
  const name = /Zalo/i.test(ua) ? 'Trong Zalo' : /FBAN|FBAV|FB_IAB/.test(ua) ? 'Trong Facebook/Messenger' : /Instagram/.test(ua) ? 'Trong Instagram'
    : /TikTok|musical_ly|Bytedance/i.test(ua) ? 'Trong TikTok' : /coc_coc/i.test(ua) ? 'Cốc Cốc' : /SamsungBrowser/.test(ua) ? 'Samsung Internet'
    : /EdgA?\/|Edg\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /CriOS/.test(ua) ? 'Chrome (iPhone)' : /FxiOS|Firefox/.test(ua) ? 'Firefox'
    : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Trình duyệt khác';
  const os = isIOS ? 'iPhone/iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : '';
  const standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
  return [name, os, standalone ? 'mở từ icon màn hình chính' : ''].filter(Boolean).join(' · ');
}
function micLogHtml() {
  if (!micLog.length) return '<div class="small muted" style="margin-top:8px">Chưa có lần nghe nào.</div>';
  const hhmm = (t) => new Date(t).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  return micLog.slice().reverse().map((x) => {
    const tag = x.f ? `<span class="bad">Mic kẹt (${esc(x.f)})</span>` : x.e ? `<span class="bad">Lỗi ${esc(x.e)}</span>` : x.v ? '<span class="ok">Đúng</span>' : x.h ? 'Sai' : 'Không nghe thấy';
    return `<div class="ml-row"><div><b>${esc(x.w)}</b> · ${tag} · ${hhmm(x.t)}${x.h ? ` · nghe: ${esc(x.h)}` : ''}</div><div class="ml-ev">${esc(x.ev)}</div></div>`;
  }).join('');
}
function micErrorText(e) {
  return ({ 'not-allowed': 'bạn chưa cho phép dùng mic', 'service-not-allowed': 'trình duyệt không cho dùng dịch vụ nhận giọng nói', 'audio-capture': 'không tìm thấy mic', network: 'cần kết nối Internet', unsupported: 'trình duyệt không hỗ trợ', 'language-not-supported': 'máy không hỗ trợ giọng này', 'start-failed': 'không mở được mic', stuck: 'mic bị kẹt, máy không thu được tiếng 2 lần liền' })[e] || e;
}
function deviceStatus(vVi, vEn) {
  const item = (ok, text) => `<div class="status-item ${ok ? 'ok' : 'bad'}">${ok ? ICON.check : ICON.cross}<span>${text}</span></div>`;
  return [
    item(!!getSR(), getSR() ? 'Nhận giọng nói: có' : 'Nhận giọng nói: không có (dùng Chrome/Edge)'),
    item(window.isSecureContext, window.isSecureContext ? 'Kết nối an toàn (HTTPS)' : 'Không phải HTTPS: mic bị chặn'),
    item(!micBlocked, micBlocked ? 'Mic đang bị chặn hoặc không có' : 'Mic: chưa thấy lỗi'),
    item(!!vVi, vVi ? `Giọng tiếng Việt: ${esc(vVi.name)}` : 'Chưa có giọng tiếng Việt trên máy'),
    item(!!vEn, vEn ? `Giọng tiếng Anh: ${esc(vEn.name)}` : 'Chưa có giọng tiếng Anh trên máy'),
  ].join('');
}

/* ---------- Hướng dẫn ---------- */
SCREENS.help = () => {
  app.innerHTML = `<div>
    ${topbar('Hướng dẫn')}
    <div class="card help">
      <h3 style="margin-top:0">Cách học</h3>
      <ul>
        <li>1.923 từ chia thành <b>${WORD_LEVELS.length} cấp</b>, tên cấp là số từ của cấp đó, lấy đúng thứ tự từ trong file: ${WORD_LEVELS.map((lv) => `<b>${lv.code}</b> ${lv.short} (bài ${lv.lessonFrom}-${lv.lessonTo})`).join(', ')}. Cấp nào bắt đầu hoặc kết thúc giữa một bài thì bài đó chia cho hai cấp liền nhau.</li>
        <li>Phần <b>100 cụm từ giao tiếp</b> (Well done, Take care...) nằm dưới ${WORD_LEVELS.length} cấp: kiểm tra liền <b>1 lượt 100 cụm</b>, không chia bài. Chế độ Nói: tính theo số từ, 1-2 từ 3 giây (Me too), 3-4 từ 5 giây (Try your best), 5-6 từ 6 giây (Don't be mad at me), câu dài hơn 7 giây. Chế độ Gõ phím: 1-2 phím 3 giây, mỗi phím thêm cộng 0,5 giây (đếm chữ cái, dấu cách và dấu ').</li>
        <li>Phần <b>96 câu giao tiếp</b> (May I come in?, What do you mean?...) nằm dưới phần cụm từ: kiểm tra liền <b>1 lượt 96 câu</b>, không chia bài. Tính giờ và chấm giống phần 100 cụm (vd May I come in? 5 giây khi nói).</li>
        <li>Phần <b>79 câu giao tiếp</b> (bài 4, 5 trong file, vd Take your time, Are you allergic to anything?) nằm dưới phần 96 câu: kiểm tra liền <b>1 lượt 79 câu</b>, không chia bài. Tính giờ và chấm giống phần 96 câu.</li>
        <li>Tiếp theo là các phần câu giao tiếp lấy từ file 5000 câu, mỗi phần là 2 bài trong file: ${PHRASE_LEVELS.filter((lv) => lv.lessonFrom > 5).map((lv) => `<b>${lv.size} câu</b> (bài ${lv.lessonFrom}-${lv.lessonTo})`).join(', ')}. Mỗi phần kiểm tra liền 1 lượt, tính giờ và chấm giống phần 96 câu. Khi nói, dạng viết tắt và viết đủ đều được (I'll = I will), số nói ra máy ghi bằng chữ hay bằng số đều được (ten = 10).</li>
        <li>Có <b>2 chế độ</b>: <b>Nói</b> và <b>Gõ phím</b>, chọn ở Cài đặt, mục "Trả lời bằng". Mỗi chế độ có tiến độ, từ sai và báo cáo riêng. Đang nói dở cấp 271 mà chuyển sang gõ phím thì cấp 271 bên gõ bắt đầu từ từ đầu (nếu bên gõ chưa làm), quay lại chế độ Nói vẫn làm tiếp chỗ đang dở.</li>
        <li>Bấm vào cấp là vào kiểm tra luôn, một lượt hết cả cấp. Chế độ Nói: thời gian làm bài tối đa = số từ × ${fmtSec(S.seconds)} giây (vd 240 từ = ${fmtLimit(240 * S.seconds)}). Chế độ Gõ phím: cộng thời gian gõ của từng từ. Đồng hồ chỉ chạy lúc bạn trả lời (chờ bấm mic, nói, gõ), không tính lúc máy đọc nghĩa và phát âm. Hết giờ thì từ chưa kịp làm tính là sai.</li>
        <li>Máy hiện và đọc nghĩa tiếng Việt. Bấm nút mic, bạn có <b>${fmtSec(S.seconds)} giây</b> để nói từ tiếng Anh, từ nào cũng vậy (đổi 1, 2, 2,5, 3 hoặc 4 giây ở Cài đặt). Quá giờ tính là sai. Máy tự chấm. Chế độ Gõ phím thì thời gian theo độ dài từ: từ 1-2 chữ cái (I, go) 3 giây, mỗi chữ cái thêm cộng 0,5 giây (cat 4 giây, family 5 giây, beautiful 7 giây, international 9 giây).</li>
        <li>Sau mỗi từ, máy đọc phát âm chuẩn và cho xem máy đã nghe được gì.</li>
        <li>Kiểm tra xong lần đầu có <b>Báo cáo lần 1</b>: số câu đúng, số câu sai trên tổng số câu và đạt bao nhiêu %, kèm danh sách từ sai.</li>
        <li>Bấm <b>Kiểm tra lại</b> để kiểm tra những từ còn sai. Lần nào còn sai thì kiểm tra lại tiếp, tới khi không còn từ sai là <b>hoàn thành cấp</b>. Đang kiểm tra mà tắt app thì mở lại bấm vào cấp sẽ kiểm tra tiếp chỗ đang dở.</li>
        <li>Hoàn thành cấp thì kết quả lần 1 và số lần kiểm tra lại được ghi vào <b>Báo cáo tổng hợp</b> của chế độ đang dùng (trong báo cáo bấm "Chế độ Nói" hoặc "Chế độ Gõ phím" để xem từng bên). Danh sách từ sai của cấp được làm mới, lần sau kiểm tra lại từ đầu.</li>
      </ul>
      <h3>Trình duyệt nên dùng</h3>
      <ul>
        <li><b>Chrome</b> hoặc <b>Edge</b> trên Android, Windows, Mac: chạy tốt nhất.</li>
        <li><b>Safari trên iPhone/iPad</b>: nhận giọng nói còn hạn chế. Nếu mic báo lỗi: vào Cài đặt &gt; Safari &gt; Micrô chọn Cho phép; Cài đặt &gt; Cài đặt chung &gt; Bàn phím bật Đọc chính tả; tắt hẳn Safari rồi mở lại và bấm <b>Thử lại mic</b>. Vẫn không được thì chọn trả lời bằng <b>Gõ phím</b>.</li>
        <li>Firefox: chưa có nhận giọng nói, chỉ trả lời bằng gõ phím được.</li>
        <li>Mic chỉ hoạt động khi trang mở qua <b>https://</b>. Nhận giọng nói của Chrome cần <b>Internet</b>.</li>
        <li>Lần đầu, trình duyệt sẽ hỏi quyền dùng Micro: chọn <b>Cho phép</b>.</li>
      </ul>
      <h3>Máy chấm thế nào?</h3>
      <ul>
        <li>Không phân biệt hoa/thường, bỏ qua dấu câu.</li>
        <li>Chấp nhận từ đồng âm máy hay nhầm (to/two/too, right/write, four/4...).</li>
        <li>Có 21 cặp từ trùng nghĩa (vd "nói" = say/speak). Nói từ còn lại cũng tính đúng, máy sẽ chỉ ra từ cần tìm.</li>
        <li>Chế độ Nói: từ dài nghe lệch 1-2 chữ cái, hoặc thêm/bớt "s", "ed" được tính <b>Gần đúng</b> (vẫn tính đúng) và bạn nên nghe lại cho chuẩn.</li>
        <li>Cụm từ khi nói: máy phải nghe ra <b>đủ các từ, đúng thứ tự</b>, sai một từ là tính sai. Nói tắt hay nói đủ đều được (I'm = I am, don't = do not).</li>
        <li>Cụm từ khi gõ: phải gõ đủ dấu <b>'</b> (don't, I'm), không cần gõ dấu ? ! . ,</li>
        <li>Chế độ Gõ phím: phải gõ <b>đúng hết từng chữ cái</b>, sai 1 chữ cũng tính sai. Chữ cái gõ sai được <b style="color:var(--bad)">tô đỏ</b>, chỗ thiếu chữ hiện dấu "_" đỏ.</li>
      </ul>
      <h3>Cài lên điện thoại</h3>
      <ul>
        <li>Android (Chrome): bấm menu ⋮ rồi chọn <b>Cài đặt ứng dụng</b> / <b>Thêm vào màn hình chính</b>.</li>
        <li>iPhone (Safari): bấm nút <b>Chia sẻ</b> rồi <b>Thêm vào MH chính</b>.</li>
      </ul>
      <h3>Dữ liệu</h3>
      <p>Tiến độ lưu ngay trên máy bạn, không gửi đi đâu. Đổi máy thì vào Báo cáo tổng hợp, xuất dữ liệu rồi nhập ở máy mới.</p>
    </div>
  </div>`;
  bindBack(app);
};

/* =========================================================
   PWA: cài lên máy + chạy offline
   ========================================================= */
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault(); deferredInstall = e;
  const b = $('#btnInstall'); if (b) { b.hidden = false; b.onclick = doInstall; }
});
async function doInstall() {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  try { await deferredInstall.userChoice; } catch (e) { /* bỏ qua */ }
  deferredInstall = null; const b = $('#btnInstall'); if (b) b.hidden = true;
}
if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
  window.addEventListener('load', () => { navigator.serviceWorker?.register('sw.js').catch(() => { /* chạy được không cần SW */ }); });
}

go('home');
