/* ═══════════════════════════════════════════════════════════════
   format.js — pure text helpers. No DOM, no state.
   ═══════════════════════════════════════════════════════════════ */

const DEV = '०१२३४५६७८९';

export function toDev(s) {
  return String(s).replace(/[0-9]/g, d => DEV[+d]);
}
export function toLatin(s) {
  return String(s).replace(/[०-९]/g, d => String(DEV.indexOf(d)));
}
/** Apply the user's digit preference. */
export function digits(s, useDev) {
  return useDev ? toDev(s) : toLatin(s);
}

/** 12/8/26 — the same short form used on the paper pad. */
export function shortDate(d = new Date()) {
  return `${d.getDate()}/${d.getMonth() + 1}/${String(d.getFullYear()).slice(-2)}`;
}

/** Next क्रमांक for this month: 01/8/26 → 02/8/26. */
export function nextKramank(existing, d = new Date()) {
  const m = d.getMonth() + 1, y = String(d.getFullYear()).slice(-2);
  let max = 0;
  for (const k of existing) {
    const p = toLatin(String(k || '')).match(/^\s*(\d+)\s*\/\s*(\d+)\s*\/\s*(\d+)/);
    if (p && +p[2] === m && p[3] === y) max = Math.max(max, +p[1]);
  }
  return `${String(max + 1).padStart(2, '0')}/${m}/${y}`;
}

/* ── Hindi text cleanup ─────────────────────────────────────── */

/**
 * Tidy a chunk of dictated or typed Hindi. Conservative on purpose —
 * it must never mangle what the user actually meant.
 */
export function tidy(s) {
  return String(s)
    .replace(/[ \t]+/g, ' ')                 // collapse runs of spaces
    .replace(/ +([।,;:?!.])/g, '$1')         // no space *before* punctuation
    .replace(/([।,;:?!])(?=\S)/g, '$1 ')     // one space *after* it
    .replace(/ +\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Close a sentence with a danda if the writer forgot. */
export function endDanda(s) {
  const t = String(s).trimEnd();
  return !t || /[।?!:\-–—]$/.test(t) ? t : t + ' ।';
}

/**
 * Speech-to-text mangles proper nouns constantly. The dictionary is a
 * plain `wrong = right` list the user can edit in Settings.
 */
export function parseDict(text) {
  const out = [];
  for (const line of String(text || '').split('\n')) {
    const i = line.indexOf('=');
    if (i < 1) continue;
    const from = line.slice(0, i).trim(), to = line.slice(i + 1).trim();
    if (from) out.push([from, to]);
  }
  return out;
}
export function applyDict(s, pairs) {
  let out = String(s);
  for (const [from, to] of pairs) {
    // whole-word-ish: Devanagari has no \b, so guard on non-letter edges
    const esc = from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`(^|[^\\p{L}\\p{M}])${esc}(?=$|[^\\p{L}\\p{M}])`, 'giu'), (_, p) => p + to);
  }
  return out;
}

/* ── body text ⇄ blocks ─────────────────────────────────────── */

export const BULLET = '• ';

/* A line the writer marked as a list item. `-` needs a following space, so a
   dash used as punctuation ("आमेट — जिला") is not mistaken for a bullet. */
const BUL_RE  = /^[ \t]*[•*][ \t]*/;
const DASH_RE = /^[ \t]*-[ \t]+/;
/* "1-", "2.", "३)" — an explicit separator is required and a digit may not
   follow it, so "2 लाख रुपये", "25/8/26" and "10-12 लोग" are all left alone. */
const NUM_RE  = /^[ \t]*([0-9०-९]{1,3})[ \t]*[-–—.)।:][ \t]*(?=[^\s0-9०-९])/;
/* "महोदय," · "Respected Sir," · "भवदीय," — an opener, not a paragraph. */
const SALUT_RE = /^.{0,40}[,:]$/;

/**
 * The editor is a plain textarea and what it shows is what prints:
 *   • every newline is a line break
 *   • a blank line starts a new paragraph
 *   • "• " / "- " is a list item, numbered ①②③
 *   • a run of two or more hand-numbered lines ("1-", "2-", …) is a list too,
 *     keeping the numbers the writer typed
 *
 * A paragraph is a list of lines, each keeping the whitespace typed in front
 * of it, so hand-laid-out text survives to the page. `auto` marks the one line
 * per paragraph that gets the traditional first-line indent.
 *
 * @returns {Array<{type:'p', lines:Array<{text:string,auto:boolean}>}
 *                |{type:'li', text:string, mark?:string, n?:number}>}
 */
export function parseBlocks(text) {
  /* 1 · classify every line on its own */
  const marks = String(text || '').split('\n').map(raw => {
    const line = raw.replace(/[ \t]+$/, '');
    if (!line.trim()) return { k: 'blank' };
    if (BUL_RE.test(line))  return { k: 'bul', item: line.replace(BUL_RE, '').trim() };
    if (DASH_RE.test(line)) return { k: 'bul', item: line.replace(DASH_RE, '').trim() };
    const m = line.match(NUM_RE);
    if (m) return { k: 'num?', mark: toLatin(m[1]), item: line.slice(m[0].length).trim(), line };
    return { k: 'text', line };
  });

  /* 2 · a hand-numbered line only counts as a list item inside a run of two
         or more. A lone "3. मार्च को बैठक …" is prose and must stay prose.
         One blank line between items does not break the run. */
  for (let i = 0; i < marks.length; i++) {
    if (marks[i].k !== 'num?') continue;
    const run = [i];
    let j = i + 1, gap = 0;
    while (j < marks.length) {
      if (marks[j].k === 'num?') { run.push(j); gap = 0; j++; continue; }
      if (marks[j].k === 'blank' && !gap) { gap = 1; j++; continue; }
      break;
    }
    const isList = run.length > 1;
    for (const x of run) marks[x].k = isList ? 'num' : 'text';
    i = j - 1;
  }

  /* 3 · gather the lines into blocks */
  const blocks = [];
  let lines = [];
  const flush = () => {
    if (lines.length) { markIndent(lines); blocks.push({ type: 'p', lines }); }
    lines = [];
  };
  for (const e of marks) {
    if (e.k === 'blank') { flush(); continue; }
    if (e.k === 'bul' || e.k === 'num') {
      flush();
      if (e.item) blocks.push(e.k === 'num'
        ? { type: 'li', text: e.item, mark: e.mark }
        : { type: 'li', text: e.item });
      continue;
    }
    lines.push({ text: e.line, auto: false });
  }
  flush();

  /* 4 · number the bullets, restarting after any paragraph. Hand-numbered
         items keep the number that was typed and are never renumbered. */
  let n = 0;
  for (const b of blocks) {
    if (b.type !== 'li' || b.mark != null) { n = 0; continue; }
    b.n = ++n;
  }

  return blocks;
}

/**
 * The traditional first-line indent, given to at most one line per paragraph:
 * the first one — or the second, when the first is a salutation such as
 * "महोदय,", which opens flush left. A line the writer indented themselves
 * keeps their indentation and is never given the automatic one on top.
 */
function markIndent(lines) {
  const salut = i => SALUT_RE.test(lines[i].text.trim());
  const i = (lines.length > 1 && salut(0)) ? 1 : 0;
  if (!/^[ \t]/.test(lines[i].text) && !salut(i)) lines[i].auto = true;
}

/** Next number for the hand-numbered run the cursor sits at the end of. */
export function nextNumMark(before) {
  const lines = String(before || '').split('\n');
  for (let i = lines.length - 1; i >= 0; i--) {
    const m = lines[i].match(NUM_RE);
    if (m) return (Number(toLatin(m[1])) + 1) + '. ';
    if (lines[i].trim()) break;
  }
  return '1. ';
}

export function splitLines(text) {
  return String(text || '').split('\n').map(s => s.trim()).filter(Boolean);
}

/** Break a long line at sentence ends so it can span two pages. */
export function sentences(text) {
  const parts = String(text).split(/(?<=[।?!])\s+/).filter(Boolean);
  return parts.length ? parts : [String(text)];
}

/* ── misc ───────────────────────────────────────────────────── */

/** Android download managers choke on non-ASCII filenames. */
export function latinSlug(s, fallback = 'Patra') {
  const map = {
    'पी.सी.सी.': 'PCC', 'पीसीसी': 'PCC', 'जयपुर': 'Jaipur', 'आमेट': 'Amet',
    'राजसमन्द': 'Rajsamand', 'राजसमंद': 'Rajsamand', 'जिला': 'Zila',
    'कांग्रेस': 'Congress', 'कमेटी': 'Committee', 'ब्लॉक': 'Block',
    'नगरपालिका': 'Nagarpalika', 'अध्यक्ष': 'Adhyaksh',
  };
  let t = String(s || '');
  for (const [k, v] of Object.entries(map)) t = t.split(k).join(' ' + v + ' ');
  t = toLatin(t).replace(/[^\x20-\x7E]/g, ' ').replace(/[^A-Za-z0-9]+/g, '-')
       .replace(/^-+|-+$/g, '').slice(0, 40);
  return t || fallback;
}

export function preview(text, n = 90) {
  const t = String(text || '').replace(/[•\n]+/g, ' ').replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n) + '…' : t;
}
