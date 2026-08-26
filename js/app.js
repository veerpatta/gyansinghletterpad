/* ═══════════════════════════════════════════════════════════════
   app.js — bootstrap and glue.

   Two independent languages: the APP language (settings.ui, chosen once)
   and the LETTER language (letter.lang, chosen per letter). See i18n.js.
   ═══════════════════════════════════════════════════════════════ */

import { state, load, save, current, newLetter, openLetter, removeLetter,
         duplicateLetter, togglePin, touch, isEmpty, exportJSON, importJSON,
         assets, VERSION } from './store.js';
import { layout, mirror } from './render.js';
import * as PDF from './pdf.js';
import { Voice, supported as voiceOK } from './voice.js';
import { parseDict, splitLines, preview, shortDate, toLatin, nextNumMark,
         BULLET } from './format.js';
import { SNIPPETS, TEMPLATES, VOICE_HELP, CC_DEFAULT } from './templates.js';
import { t, setUILang, applyI18n, uiLang } from './i18n.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const capture = $('#capture'), sheet = $('#sheet');
const stage = $('#stage'), stagewrap = $('#stagewrap');
const miniSheet = $('#miniSheet'), miniStage = $('#miniStage');

const F = {
  kramank: $('#fKramank'), dinank: $('#fDinank'), to: $('#fTo'),
  subject: $('#fSubject'), body: $('#fBody'), cc: $('#fCc'),
  showCc: $('#fShowCc'), fit: $('#fFit'),
};
const TEXTAREAS = [F.to, F.subject, F.body, F.cc];

let headerSrc = null, photoSrc = null, logoSrc = null, signSrc = null;
let target = F.body;

/** Language of the letter being edited (not of the interface). */
const LL = () => current()?.lang || 'hi';

/* ── small helpers ──────────────────────────────────────────── */

let toastT = 0;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('is-on');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove('is-on'), 2600);
}
const busy = (on, key = 'busy.pdf') => { $('#busyTxt').textContent = t(key); $('#busy').hidden = !on; };
const probe = src => new Promise(r => { const i = new Image(); i.onload = () => r(src); i.onerror = () => r(null); i.src = src; });

/** First of these that exists wins, so a replacement asset can be dropped
 *  in as either .jpg or .png without touching any code. */
async function probeAny(list) {
  for (const src of list) { const hit = await probe(src); if (hit) return hit; }
  return null;
}

function grow(el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; }
function fire(el) { el.dispatchEvent(new Event('input', { bubbles: true })); }

const opts = () => ({
  headerSrc, photoSrc, logoSrc, signSrc,
  headerH: state.settings.headerH,
  signH: state.settings.signH,
  devDigits: state.settings.devDigits,
  hiQ: state.settings.hiQ,
  lang: LL(),
});

/* ── preview ────────────────────────────────────────────────── */

let renderT = 0;
const schedule = () => { clearTimeout(renderT); renderT = setTimeout(draw, 180); };

function draw() {
  clearTimeout(renderT);
  const L = current();
  if (!L) return;
  const { pages, size } = layout(capture, L, opts());
  mirror(capture, sheet);
  $('#pagePill').textContent = pages.length > 1 ? t('page.n', { n: pages.length }) : t('page.one');
  fitStage();
  drawPreview(pages.length, size);
}

/* ── live preview inside लिखें ──────────────────────────────────
   The layout pass above already ran, for whichever tab is showing, so this
   costs one more clone of the finished pages — no second auto-fit. */

function drawPreview(nPages, size) {
  if (!state.settings.showPreview) return;
  mirror(capture, miniSheet);
  fitMini();

  const note = $('#prevNote');
  const msg = nPages > 1 ? t('prev.pages', { n: nPages })
            : size <= 14  ? t('prev.small')
            : '';
  note.textContent = msg;
  note.hidden = !msg;
}

function fitMini() {
  const page = miniSheet.firstElementChild;
  // the लिखें tab is display:none while another tab is up, so it measures zero
  if (!page || !miniStage.clientWidth) return;
  const s = miniStage.clientWidth / page.offsetWidth;
  // transforms do not affect layout, so this is the full unscaled stack
  const total = miniSheet.offsetHeight;
  miniSheet.style.transform = `scale(${s})`;
  miniStage.style.height = total * s + 'px';   // all pages, not just the first
}

function setPreview(on) {
  state.settings.showPreview = on;
  $('#prevCard').classList.toggle('is-off', !on);
  $('#btnPrevToggle').textContent = t(on ? 'prev.hide' : 'prev.show');
  save();
  if (on) draw();
}
$('#btnPrevToggle').addEventListener('click', () => setPreview(!state.settings.showPreview));
miniStage.addEventListener('click', () => go('view'));

function fitStage() {
  const page = sheet.firstElementChild;
  if (!page) return;
  const s = Math.min(1, (stagewrap.clientWidth - 20) / page.offsetWidth);
  stage.style.transform = `scale(${s})`;
  stage.style.width = page.offsetWidth * s + 'px';
  stage.style.height = sheet.offsetHeight * s + 'px';
}

/* ── form ⇄ model ───────────────────────────────────────────── */

function fillForm() {
  const L = current();
  if (!L) return;
  F.kramank.value = L.kramank;
  F.dinank.value = L.dinank;
  F.to.value = L.to;
  F.subject.value = L.subject;
  F.body.value = L.body;
  F.cc.value = L.cc;
  F.showCc.checked = L.showCc;
  F.fit.checked = L.fit;
  $('#subjectCard').hidden = !L.showSubject;
  $('#btnSubject').textContent = t(L.showSubject ? 'btn.rmSubject' : 'btn.addSubject');
  $$('#segLang .seg__b').forEach(b => b.classList.toggle('is-on', b.dataset.lang === L.lang));
  $('#micTarget').textContent = targetName();   // follows the app language too
  $('#btnPrevToggle').textContent = t(state.settings.showPreview ? 'prev.hide' : 'prev.show');
  TEXTAREAS.forEach(grow);
  buildChips();
  head();
  draw();
}

function head() {
  const L = current();
  $('#topTitle').textContent = L.to.trim() || t('letter.new');
  $('#topSub').textContent = `${t('field.ref')} ${L.kramank || '—'} · ${L.dinank}`;
}

function bind(input, key) {
  input.addEventListener('input', () => {
    const L = current();
    if (!L) return;
    L[key] = input.value;
    if (input.tagName === 'TEXTAREA') grow(input);
    if (key === 'body') pushUndo(input.value);
    if (key === 'to' || key === 'kramank' || key === 'dinank') head();
    touch();
    schedule();
  });
}
bind(F.kramank, 'kramank'); bind(F.dinank, 'dinank');
bind(F.to, 'to'); bind(F.subject, 'subject');
bind(F.body, 'body'); bind(F.cc, 'cc');
F.showCc.addEventListener('change', () => { current().showCc = F.showCc.checked; touch(); schedule(); });
F.fit.addEventListener('change', () => { current().fit = F.fit.checked; touch(); schedule(); });

/* ── letter language ────────────────────────────────────────── */

$$('#segLang .seg__b').forEach(b => b.addEventListener('click', () => {
  const L = current(), lang = b.dataset.lang;
  if (L.lang === lang) return;
  // only swap the boilerplate the user has not touched
  if (L.cc === CC_DEFAULT[L.lang]) L.cc = CC_DEFAULT[lang];
  L.lang = lang;
  state.settings.lastLetterLang = lang;
  touch(); save();
  fillForm();
  toast(lang === 'en' ? 'Letter language: English' : 'पत्र की भाषा: हिन्दी');
}));

/* ── voice target ───────────────────────────────────────────── */

const LKEY = new Map([[F.to, 'field.to'], [F.subject, 'field.subject'],
                      [F.body, 'field.body'], [F.cc, 'field.cc']]);
const targetName = () => t(LKEY.get(target) || 'field.body');

function setTarget(el) {
  target = el;
  TEXTAREAS.forEach(x => x.classList.toggle('is-target', x === el));
  $('#micTarget').textContent = targetName();
}
TEXTAREAS.forEach(el => el.addEventListener('focus', () => setTarget(el)));

/* ── undo (mobile has no Ctrl+Z, and dictation does go wrong) ── */

let undoStack = [], redoStack = [], undoT = 0, undoLock = false;
function pushUndo(v) {
  if (undoLock) return;
  redoStack = [];                        // a fresh edit ends the redo trail
  clearTimeout(undoT);
  undoT = setTimeout(() => {
    if (undoStack[undoStack.length - 1] === v) return;
    undoStack.push(v);
    if (undoStack.length > 40) undoStack.shift();
    histBtns();
  }, 500);
  histBtns();
}

function histBtns() {
  $('#btnUndo').disabled = undoStack.length < 2;
  $('#btnRedo').disabled = !redoStack.length;
}

/** Put `v` in the body without disturbing the history stacks. */
function setBody(v) {
  undoLock = true;
  F.body.value = v;
  fire(F.body);
  undoLock = false;
  histBtns();
}

$('#btnUndo').addEventListener('click', () => {
  clearTimeout(undoT);
  if (undoStack.length < 2) { toast(t('toast.nothingUndo')); return; }
  redoStack.push(undoStack.pop());       // the current value
  setBody(undoStack[undoStack.length - 1]);
  toast(t('toast.undone'));
});

$('#btnRedo').addEventListener('click', () => {
  clearTimeout(undoT);
  if (!redoStack.length) { toast(t('toast.nothingRedo')); return; }
  const next = redoStack.pop();
  undoStack.push(next);
  setBody(next);
  toast(t('toast.redone'));
});

/* ── inserting at the cursor ────────────────────────────────── */

function insert(str, { atLineStart = false, eatSpace = false } = {}) {
  const el = target;
  const s = el.selectionStart ?? el.value.length;
  const e = el.selectionEnd ?? s;
  let left = el.value.slice(0, s);
  const right = el.value.slice(e);
  if (eatSpace) left = left.replace(/[ \t]+$/, '');
  if (atLineStart && left && !left.endsWith('\n')) str = '\n' + str;
  el.value = left + str + right;
  el.selectionStart = el.selectionEnd = (left + str).length;
  el.focus();
  fire(el);
}

function insertText(v) {
  const el = target;
  const left = el.value.slice(0, el.selectionStart ?? el.value.length);
  insert((!left || /[\s\n•(]$/.test(left) ? '' : ' ') + v);
}

function delSentence() {
  const el = target;
  const s = el.selectionStart ?? el.value.length;
  const left = el.value.slice(0, s).replace(/\s+$/, '');
  const m = left.match(/[।.?!\n][^।.?!\n]*$/);
  const cut = m ? left.length - m[0].length + 1 : 0;
  el.value = el.value.slice(0, cut) + el.value.slice(s);
  el.selectionStart = el.selectionEnd = cut;
  fire(el);
}

/** The number that continues the hand-numbered run above the cursor. */
const numMark = () =>
  nextNumMark(F.body.value.slice(0, F.body.selectionStart ?? F.body.value.length));

const ACT = {
  text:  a => insertText(a.v),
  para:  () => insert('\n\n'),
  nl:    () => insert('\n'),
  li:    () => insert(BULLET, { atLineStart: true }),
  num:   () => insert(numMark(), { atLineStart: true }),
  // the Hindi danda has no place in an English letter
  danda: () => insert(LL() === 'en' ? '. ' : '। ', { eatSpace: true }),
  comma: () => insert(', ', { eatSpace: true }),
  qm:    () => insert('? ', { eatSpace: true }),
  del:   () => delSentence(),
};

/* ── voice ──────────────────────────────────────────────────── */

const micbar = $('#micbar');
const voice = new Voice({
  getDict: () => parseDict(state.settings.dict[LL()]),
  getLang: () => LL(),
  onActions: acts => { for (const a of acts) ACT[a.t]?.(a); },
  onInterim: txt => { $('#micTarget').textContent = txt || targetName(); },
  onState: (s, reasonKey) => {
    micbar.classList.toggle('is-live', s === 'live');
    $('#micState').textContent = t(s === 'live' ? 'mic.live' : 'mic.idle');
    $('#micTarget').textContent = targetName();
    if (reasonKey) toast(t(reasonKey));
  },
});

if (voiceOK) {
  $('#btnMic').addEventListener('click', () => voice.toggle());
} else {
  $('#btnMic').hidden = true;
  $('#micState').textContent = '';
}

$('#btnVoiceHelp').addEventListener('click', () => {
  $('#cmdTbl').replaceChildren(...VOICE_HELP[LL()].map(([say, does]) => {
    const tr = document.createElement('tr');
    tr.append(Object.assign(document.createElement('td'), { textContent: '“' + say + '”' }),
              Object.assign(document.createElement('td'), { textContent: does }));
    return tr;
  }));
  $('#dlgVoice').showModal();
});

/* ── editor buttons & chips ─────────────────────────────────── */

$('#btnBullet').addEventListener('click', () => { setTarget(F.body); ACT.li(); });
$('#btnNum').addEventListener('click', () => { setTarget(F.body); ACT.num(); });
$('#btnLine').addEventListener('click', () => { setTarget(F.body); ACT.nl(); });
$('#btnPara').addEventListener('click', () => { setTarget(F.body); ACT.para(); });

$('#btnSubject').addEventListener('click', () => {
  const L = current();
  L.showSubject = !L.showSubject;
  if (!L.showSubject) L.subject = '';
  touch();
  fillForm();
  if (L.showSubject) F.subject.focus();
});

function chip(text, onTap) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'chip'; b.textContent = text;
  b.addEventListener('click', onTap);
  return b;
}

function buildChips() {
  const lang = LL();
  $('#snipChips').replaceChildren(...SNIPPETS[lang].map(s =>
    chip(s, () => { setTarget(F.body); insertText(s); })));
  $('#bookChips').replaceChildren(...splitLines(state.settings.book[lang]).map(s =>
    chip(s, () => { F.to.value = s; fire(F.to); })));
}

/* ── tabs ───────────────────────────────────────────────────── */

function go(name) {
  $$('.tab').forEach(el => el.classList.toggle('is-active', el.id === 'tab-' + name));
  $$('.tabbtn').forEach(b => b.classList.toggle('is-active', b.dataset.tab === name));
  if (name === 'view') { draw(); requestAnimationFrame(fitStage); }
  if (name === 'write') requestAnimationFrame(fitMini);
  if (name === 'list') drawList();
  if (name !== 'write') voice.stop();
}
$$('.tabbtn').forEach(b => b.addEventListener('click', () => {
  const run = () => go(b.dataset.tab);
  if (!document.startViewTransition) return run();
  const vt = document.startViewTransition(run);
  // tapping a second tab mid-animation aborts the first transition and
  // rejects these — expected, and not something to surface as an error
  vt.finished.catch(() => {});
  vt.ready.catch(() => {});
  vt.updateCallbackDone.catch(() => {});
}));

/* ── history ────────────────────────────────────────────────── */

/** The month a letter belongs to, as "8/26" — the form क्रमांक already uses. */
function monthOf(L) {
  const p = toLatin(String(L.kramank || '')).match(/^\s*\d+\s*\/\s*(\d+)\s*\/\s*(\d+)/);
  if (p) return `${+p[1]}/${p[2]}`;
  const d = new Date(L.createdAt || Date.now());
  return `${d.getMonth() + 1}/${String(d.getFullYear()).slice(-2)}`;
}

/* Devanagari has no case, but the क्रमांक may be typed in either set of
   digits and names carry stops — fold both sides so "०८/२६" finds "08/26"
   and "पीसीसी" finds "पी.सी.सी.". The undotted form is kept alongside the
   plain one so "03/8" still matches a क्रमांक. */
const norm = s => toLatin(String(s || '')).toLowerCase();
const bare = s => norm(s).replace(/[.।,;:()\-–—\s]+/g, '');

function matches(L, q) {
  if (!q) return true;
  const hay = [L.to, L.subject, L.body, L.kramank].join(' ');
  return norm(hay).includes(q) || bare(hay).includes(bare(q));
}

function fillMonths(all) {
  const sel = $('#fMonth');
  const want = sel.value;
  const months = [...new Set(all.map(monthOf))];
  const opt = (v, label) => Object.assign(document.createElement('option'),
                                          { value: v, textContent: label });
  sel.replaceChildren(opt('', t('list.allMonths')), ...months.map(m => opt(m, m)));
  sel.value = months.includes(want) ? want : '';
}

function drawList() {
  const wrap = $('#letterList');
  const all = state.letters.filter(l => !isEmpty(l) || l.id === state.openId);
  fillMonths(all);

  const q = norm($('#fSearch').value.trim());
  const month = $('#fMonth').value;
  const rows = all.filter(l => matches(l, q) && (!month || monthOf(l) === month))
                  // pinned letters stay on top; the rest newest first
                  .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)
                                  || (b.updatedAt || 0) - (a.updatedAt || 0));
  $('#listCount').textContent = t('list.count', { n: rows.length });

  if (!rows.length) {
    const d = document.createElement('div');
    d.className = 'empty';
    d.textContent = t(all.length ? 'list.noHits' : 'list.empty');
    wrap.replaceChildren(d);
    return;
  }

  wrap.replaceChildren(...rows.map(L => {
    const row = document.createElement('div');
    row.className = 'lrow' + (L.id === state.openId ? ' is-open' : '')
                           + (L.pinned ? ' is-pinned' : '');

    const main = document.createElement('div');
    main.className = 'lrow__main';
    const top = document.createElement('div');
    top.className = 'lrow__top';
    top.append(Object.assign(document.createElement('span'),
                 { textContent: `${t('field.ref')} ${L.kramank || '—'}` }),
               Object.assign(document.createElement('span'),
                 { textContent: `${t('field.date')} ${L.dinank}` }),
               Object.assign(document.createElement('span'),
                 { className: 'lrow__tag', textContent: L.lang === 'en' ? 'EN' : 'हिं' }));
    const txt = document.createElement('div');
    txt.className = 'lrow__txt';
    txt.textContent = (L.to.trim() ? L.to.trim() + ' — ' : '') + (preview(L.body) || t('list.blank'));
    main.append(top, txt);

    const pin = document.createElement('button');
    pin.className = 'lrow__act is-pin' + (L.pinned ? ' is-on' : '');
    pin.textContent = L.pinned ? '★' : '☆';
    pin.setAttribute('aria-label', t('list.pin'));
    pin.addEventListener('click', ev => {
      ev.stopPropagation();
      togglePin(L.id);
      drawList();
    });

    const copy = document.createElement('button');
    copy.className = 'lrow__act'; copy.textContent = '⧉';
    copy.setAttribute('aria-label', t('list.copy'));
    copy.addEventListener('click', ev => {
      ev.stopPropagation();
      duplicateLetter(L.id);
      fillForm(); go('write');
      toast(t('toast.copied'));
    });

    const del = document.createElement('button');
    del.className = 'lrow__act is-del'; del.textContent = '🗑';
    del.setAttribute('aria-label', t('list.del'));
    del.addEventListener('click', ev => {
      ev.stopPropagation();
      if (!confirm(t('confirm.del'))) return;
      removeLetter(L.id);
      drawList(); fillForm();
      toast(t('toast.deleted'));
    });

    row.append(main, pin, copy, del);
    row.addEventListener('click', () => { openLetter(L.id); fillForm(); go('write'); });
    return row;
  }));
}

$('#fSearch').addEventListener('input', drawList);
$('#fMonth').addEventListener('change', drawList);

/* ── new letter & templates ─────────────────────────────────── */

$('#btnNew').addEventListener('click', () => {
  if (isEmpty(current())) { toast(t('toast.alreadyEmpty')); return; }
  newLetter();
  fillForm(); go('write');
  toast(t('toast.newLetter', { k: current().kramank }));
});

function applyTemplate(tpl) {
  if (!isEmpty(current())) newLetter();
  const L = current();
  if (tpl.to) L.to = tpl.to;
  if (tpl.subject) { L.subject = tpl.subject; L.showSubject = true; }
  L.body = tpl.body;
  L.dinank = shortDate();
  touch();
  fillForm(); go('write');
  F.body.focus();
}

$('#btnTemplates').addEventListener('click', () => {
  $('#tplList').replaceChildren(...TEMPLATES[LL()].map(tpl => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'tplrow';
    b.append(Object.assign(document.createElement('strong'), { textContent: tpl.name }),
             Object.assign(document.createElement('small'), { textContent: tpl.desc }));
    b.addEventListener('click', () => { $('#dlgTemplates').close(); applyTemplate(tpl); });
    return b;
  }));
  $('#dlgTemplates').showModal();
});

/* ── PDF · share · print ────────────────────────────────────── */

async function makePdf() {
  if (isEmpty(current())) { toast(t('toast.writeFirst')); return null; }
  busy(true, 'busy.pdf');
  try {
    return await PDF.build(current(), opts(), capture);
  } catch (e) {
    console.error('[pdf]', e);
    toast(t('toast.pdfFail'));
    return null;
  } finally {
    busy(false);
    draw();                       // the capture host is shared — restore preview
  }
}

$('#btnPdf').addEventListener('click', async () => {
  const r = await makePdf();
  if (!r) return;
  PDF.download(r.blob, r.name);
  toast(t('toast.pdfDone', { n: r.pages, name: r.name }));
});

$('#btnShare').addEventListener('click', async () => {
  const r = await makePdf();
  if (!r) return;
  if (await PDF.share(r.blob, r.name, current().to || 'Patra') === 'downloaded') {
    toast(t('toast.noShare'));
  }
});

$('#btnPrint').addEventListener('click', () => { draw(); setTimeout(() => window.print(), 120); });

/* ── settings ───────────────────────────────────────────────── */

const S = state.settings;

function fillSettings() {
  $('#fHiQ').checked = S.hiQ;
  $('#fDevDigits').checked = S.devDigits;
  $('#fHeaderH').value = S.headerH;
  $('#fBook').value = S.book[LL()];
  $('#fDict').value = S.dict[LL()];
  $('#verLbl').textContent = 'v' + VERSION;
  $$('#segUI .seg__b').forEach(b => b.classList.toggle('is-on', b.dataset.ui === uiLang()));
}

$('#btnSettings').addEventListener('click', () => { fillSettings(); $('#dlgSettings').showModal(); });

$$('#segUI .seg__b').forEach(b => b.addEventListener('click', () => {
  S.ui = b.dataset.ui;
  save();
  setUILang(S.ui);
  fillSettings(); fillForm();
}));

$('#fHiQ').addEventListener('change', e => { S.hiQ = e.target.checked; save(); });
$('#fDevDigits').addEventListener('change', e => { S.devDigits = e.target.checked; save(); draw(); });
$('#fHeaderH').addEventListener('input', e => {
  S.headerH = Math.min(90, Math.max(20, +e.target.value || 42));
  save(); draw();
});
// book and dictionary are per letter language
$('#fBook').addEventListener('input', e => { S.book[LL()] = e.target.value; save(); buildChips(); });
$('#fDict').addEventListener('input', e => { S.dict[LL()] = e.target.value; save(); });

$('#fHeader').addEventListener('change', async e => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  busy(true, 'busy.header');
  try {
    const { url, w, h } = await shrink(file, 2000);
    await assets.set('header', url);
    headerSrc = url;
    S.headerH = Math.min(90, Math.max(20, Math.round(180 * (h / w))));
    $('#fHeaderH').value = S.headerH;
    save(true); draw();
    toast(t('toast.headerSet'));
  } catch (err) {
    console.error(err);
    toast(t('toast.badFile'));
  } finally { busy(false); }
});

$('#fSign').addEventListener('change', async e => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  busy(true, 'busy.sign');
  try {
    const { url, w, h } = await shrink(file, 900);
    await assets.set('sign', url);
    signSrc = url;
    // the signature is drawn 45 mm wide, so its height follows the scan
    S.signH = Math.min(22, Math.max(8, Math.round(45 * (h / w))));
    save(true); draw();
    toast(t('toast.signSet'));
  } catch (err) {
    console.error(err);
    toast(t('toast.badFile'));
  } finally { busy(false); }
});

$('#btnSignReset').addEventListener('click', async () => {
  await assets.del('sign');
  signSrc = null;
  draw();
  toast(t('toast.signGone'));
});

$('#btnHeaderReset').addEventListener('click', async () => {
  await assets.del('header');
  headerSrc = await probeAny(['assets/header.jpg', 'assets/header.png']);
  draw();
  toast(t('toast.headerGone'));
});

function shrink(file, maxW) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onerror = rej;
    fr.onload = () => {
      const img = new Image();
      img.onerror = rej;
      img.onload = () => {
        const sc = Math.min(1, maxW / img.width);
        const w = Math.round(img.width * sc), h = Math.round(img.height * sc);
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        res({ url: c.toDataURL('image/jpeg', 0.9), w, h });
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

/* ── backup ─────────────────────────────────────────────────── */

function doExport() {
  PDF.download(new Blob([exportJSON()], { type: 'application/json' }),
               `letterpad-backup-${new Date().toISOString().slice(0, 10)}.json`);
  toast(t('toast.backupSaved'));
}
$('#btnExport').addEventListener('click', doExport);
$('#btnBackup').addEventListener('click', doExport);

$('#fImport').addEventListener('change', async e => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  try {
    const n = importJSON(await file.text());
    fillSettings(); fillForm(); drawList();
    toast(n ? t('toast.imported', { n }) : t('toast.importedNone'));
  } catch (err) {
    console.error(err);
    toast(t('toast.badFile'));
  }
});

/* ── first-run tour ─────────────────────────────────────────── */

const TOUR = ['tour.1', 'tour.2', 'tour.3'];
let tourAt = 0;

function drawTour() {
  const body = $('#tourBody');
  const h = document.createElement('h3'); h.textContent = t(TOUR[tourAt] + '.t');
  const p = document.createElement('p');  p.textContent = t(TOUR[tourAt] + '.b');
  body.replaceChildren(h, p);

  if (tourAt === 0) {                    // language choice, up front
    const seg = document.createElement('div');
    seg.className = 'seg';
    for (const [code, name] of [['hi', 'हिन्दी'], ['en', 'English']]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'seg__b' + (uiLang() === code ? ' is-on' : '');
      b.textContent = name;
      b.addEventListener('click', () => {
        S.ui = code; S.lastLetterLang = code;
        const L = current();
        if (isEmpty(L)) { L.lang = code; L.cc = CC_DEFAULT[code]; }
        save(); setUILang(code); fillForm(); drawTour();
      });
      seg.append(b);
    }
    body.append(seg);
  }

  $('#tourDots').replaceChildren(...TOUR.map((_, i) => {
    const d = document.createElement('i');
    if (i === tourAt) d.className = 'is-on';
    return d;
  }));
  $('#tourNext').textContent = t(tourAt === TOUR.length - 1 ? 'btn.start' : 'btn.next');
}

function endTour() {
  S.seenTour = true; save(true);
  $('#dlgTour').close();
}
$('#tourNext').addEventListener('click', () => {
  if (tourAt === TOUR.length - 1) return endTour();
  tourAt++; drawTour();
});
$('#tourSkip').addEventListener('click', endTour);

/* ── add to home screen ─────────────────────────────────────── */

let installEvt = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installEvt = e;
  $('#btnInstall').hidden = false;
});
$('#btnInstall').addEventListener('click', async () => {
  $('#btnInstall').hidden = true;
  if (!installEvt) return;
  installEvt.prompt();
  await installEvt.userChoice;
  installEvt = null;
});
window.addEventListener('appinstalled', () => { $('#btnInstall').hidden = true; });

/* ── keyboard-aware layout ──────────────────────────────────── */

if (window.visualViewport) {
  const vv = window.visualViewport;
  const onVV = () => {
    const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    document.documentElement.style.setProperty('--kb', kb + 'px');
    $('#tabbar').hidden = kb > 120;      // reclaim the space while typing
  };
  vv.addEventListener('resize', onVV);
  vv.addEventListener('scroll', onVV);
}
window.addEventListener('resize', () => requestAnimationFrame(() => { fitStage(); fitMini(); }));

/* ── go ─────────────────────────────────────────────────────── */

(async function boot() {
  load();
  setUILang(state.settings.ui || 'hi');

  [headerSrc, photoSrc, logoSrc, signSrc] = await Promise.all([
    assets.get('header').then(v => v || probeAny(['assets/header.jpg', 'assets/header.png'])),
    probeAny(['assets/photo.jpg', 'assets/photo.png']),
    probeAny(['assets/logo.png', 'assets/logo.jpg']),
    assets.get('sign'),
  ]);

  fillSettings();
  setTarget(F.body);
  setPreview(state.settings.showPreview !== false);
  fillForm();
  undoStack = [F.body.value];
  histBtns();

  if (!voiceOK) F.body.placeholder = t('ph.bodyNoMic');
  if (!state.settings.seenTour) { drawTour(); $('#dlgTour').showModal(); }

  /* Enter used to be swallowed inside a paragraph and now is not. Say so
     once, and only to someone who actually has a letter it changes. */
  if (!S.seenLineNote) {
    if (state.letters.some(l => /\S\n[^\S\n]*\S/.test(l.body))) toast(t('toast.lineNote'));
    S.seenLineNote = true;
    save(true);
  }

  window.addEventListener('beforeunload', () => save(true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(true); });

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(e => console.warn('[sw]', e));
  }
})();
