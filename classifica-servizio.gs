/**
 * Fuori dal Dojo – Il gioco · classifica online senza account.
 * Il gioco invia soltanto il risultato finale con il nickname scelto.
 * Scrittura nel foglio «Classifica», lettura pubblica in JSON.
 * Per togliere un risultato basta cancellarne la riga nel foglio.
 * @OnlyCurrentDoc
 */
const SHEET = 'Classifica';
const HEAD = ['id', 'ricevuto', 'nome', 'punti', 'vittorie', 'centesimi', 'grado', 'mappa', 'sprint', 'maestro', 'vinta', 'stile'];
const STYLES = ['hand', 'sword', 'spear', 'bow'];
const MAX_ROWS = 20000;
const PER_MINUTE = 30;      // invii validi al minuto, per tutto il gioco
const PER_NAME = 6;         // invii per nickname ogni 10 minuti

function sheet_() {
  const book = SpreadsheetApp.getActive();
  let sh = book.getSheetByName(SHEET);
  if (!sh) sh = book.insertSheet(SHEET);
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEAD);
    sh.setFrozenRows(1);
    // id e nome come testo: Fogli non deve trasformarli in numeri o date.
    sh.getRange('A:A').setNumberFormat('@');
    sh.getRange('C:C').setNumberFormat('@');
  }
  return sh;
}

// Da eseguire una volta dall'editor: crea il foglio e copia il risultato
// inviato con GitHub prima del cambio (issue #1, 18 dicembre 2026).
function setup() {
  const sh = sheet_();
  const old = { id: '6768000000000001', name: 'Herem', score: 14775, kills: 10, cs: 12880, grade: 4, seed: 2194047086,
    sprint: 10, master: false, won: true, path: 'bow' };
  const ids = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(v => String(v[0])) : [];
  if (!check_(old) && ids.indexOf(old.id) < 0) sh.appendRow(rowOf_(old, Date.parse('2026-12-18T20:00:44Z')));
  CacheService.getScriptCache().remove('board');
  return sh.getLastRow() - 1;
}

function out_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function validName_(s) {
  return typeof s === 'string' && s.trim() === s && /^[\p{L}\p{M}0-9 ._'-]{1,14}$/u.test(s) && /[\p{L}0-9]/u.test(s);
}
function int_(n, max) { return Number.isInteger(n) && n >= 0 && n <= max; }

// Stesse regole del gioco (classifica.js): scarta risultati incompleti o incoerenti.
function check_(r) {
  if (!r || typeof r !== 'object') return 'formato';
  if (typeof r.id !== 'string' || !/^[a-f0-9]{16,32}$/.test(r.id)) return 'id';
  if (!validName_(r.name)) return 'nome';
  if (!int_(r.seed, 0xffffffff) || !int_(r.score, 9999999) || !int_(r.grade, 11) || !int_(r.sprint, 10)) return 'numeri';
  if (!int_(r.kills, r.sprint ? 10 : 100)) return 'vittorie';
  if (!int_(r.cs, 3153600000) || r.cs <= 0) return 'tempo';
  if (STYLES.indexOf(r.path) < 0) return 'stile';
  if (typeof r.master !== 'boolean' || typeof r.won !== 'boolean' || (r.sprint && r.master)) return 'modalità';
  if (r.won && r.kills !== (r.sprint ? 10 : 100)) return 'vittoria';
  if ((r.master || (r.won && !r.sprint)) && r.grade !== 11) return 'grado';
  if (r.cs < r.kills * 20 || r.score < r.kills * 250) return 'coerenza';
  return '';
}

function rowOf_(r, at) {
  return [r.id, at, r.name, r.score, r.kills, r.cs, r.grade, r.seed, r.sprint, r.master, r.won, r.path];
}

// Lettura pubblica: tutte le righe valide, dalla più recente.
function doGet(e) {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('board');
  if (hit && !(e && e.parameter && e.parameter.fresh)) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
  const sh = sheet_();
  const n = sh.getLastRow() - 1;
  const values = n > 0 ? sh.getRange(2, 1, n, HEAD.length).getValues() : [];
  const rows = [];
  for (const v of values) {
    const at = v[1] instanceof Date ? v[1].getTime() : Number(v[1]);
    const r = { id: String(v[0]), name: String(v[2]), score: Number(v[3]), kills: Number(v[4]), cs: Number(v[5]), grade: Number(v[6]),
      seed: Number(v[7]), sprint: Number(v[8]), master: v[9] === true || v[9] === 'TRUE', won: v[10] === true || v[10] === 'TRUE', path: String(v[11]) };
    if (!check_(r) && Number.isFinite(at)) rows.push([r.id, at, r.name, r.score, r.kills, r.cs, r.grade, r.seed, r.sprint, r.master, r.won, r.path]);
  }
  rows.sort((a, b) => b[1] - a[1]);
  const text = JSON.stringify({ ok: true, v: 1, updated: Date.now(), rows });
  if (text.length < 95000) cache.put('board', text, 20);
  return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.JSON);
}

// Invio di un risultato finale. Il corpo è JSON in text/plain, così il browser
// non fa la richiesta preliminare CORS.
function doPost(e) {
  const body = e && e.postData && e.postData.contents;
  if (typeof body !== 'string' || body.length > 2048) return out_({ ok: false, error: 'dimensione' });
  let r;
  try { r = JSON.parse(body); } catch (err) { return out_({ ok: false, error: 'formato' }); }
  const bad = check_(r);
  if (bad) return out_({ ok: false, error: bad });
  if (r.dry === true) return out_({ ok: true, dry: true });

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return out_({ ok: false, error: 'occupato', retry: true });
  try {
    const cache = CacheService.getScriptCache();
    const sh = sheet_();
    const n = sh.getLastRow() - 1;
    const ids = n > 0 ? sh.getRange(2, 1, n, 1).getValues() : [];
    const fresh = rowOf_(r, 0);
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) !== r.id) continue;
      const old = sh.getRange(i + 2, 1, 1, HEAD.length).getValues()[0];
      const same = fresh.every((x, k) => k === 1 || String(x) === String(old[k]));
      return out_(same ? { ok: true, stored: true, duplicate: true, id: r.id } : { ok: false, error: 'conflitto' });
    }
    if (n >= MAX_ROWS) return out_({ ok: false, error: 'pieno' });
    const minute = 'm' + Math.floor(Date.now() / 60000);
    const used = Number(cache.get(minute)) || 0;
    if (used >= PER_MINUTE) return out_({ ok: false, error: 'troppi', retry: true });
    const nameKey = 'n' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, r.name.toLowerCase()));
    const perName = Number(cache.get(nameKey)) || 0;
    if (perName >= PER_NAME) return out_({ ok: false, error: 'troppi', retry: true });
    const at = Date.now();
    sh.appendRow(rowOf_(r, at));
    cache.put(minute, String(used + 1), 120);
    cache.put(nameKey, String(perName + 1), 600);
    cache.remove('board');
    return out_({ ok: true, stored: true, duplicate: false, id: r.id, at });
  } finally {
    lock.releaseLock();
  }
}
