/* Darllen: the link between the "* Reading" label in Gmail and the reader app.
   It can read mail (never change or delete it) and send email, and it only ever emails you.
   It hands over messages with the label below and nothing else. */
const LABEL = '* Reading';

/* Run this once from the toolbar. It makes the private key and checks that the label can be found. */
function setup() {
  key_();
  const n = ids_().length;
  console.log('All good. Found ' + n + ' emails in "' + LABEL + '". Next step: Deploy.');
}

/* Run this only if you want to cut off every phone that is connected. */
function disconnectAllPhones() {
  PropertiesService.getScriptProperties().deleteProperty('key');
  key_();
  console.log('Done. Connect your phone again from the app.');
}

function doGet() {
  return ContentService.createTextOutput('The Gmail link is working. Copy the address of this page and paste it into Darllen.');
}

function doPost(e) {
  let out;
  try {
    const q = JSON.parse(e.postData.contents);
    if (q.do === 'pair') out = pair_();
    else if (q.do === 'confirm') out = confirm_(String(q.code || ''));
    else if (!q.key || q.key !== key_()) out = { error: 'key' };
    else if (q.do === 'ids') out = { ids: ids_() };
    else if (q.do === 'get') out = { items: (q.ids || []).slice(0, 6).map(message_).filter(Boolean) };
    else if (q.do === 'note') out = note_(q);
    else if (q.do === 'load') out = { state: load_() };
    else if (q.do === 'save') out = save_(String(q.state || ''));
    else out = { error: 'unknown request' };
  } catch (err) {
    out = { error: String(err && err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function key_() {
  const p = PropertiesService.getScriptProperties();
  let k = p.getProperty('key');
  if (!k) { k = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); p.setProperty('key', k); }
  return k;
}
function me_() { return Gmail.Users.getProfile('me').emailAddress; }

/* Connecting a phone: a code goes to your own inbox, so only you can finish it. */
function pair_() {
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const c = CacheService.getScriptCache();
    if (c.get('wait')) return { error: 'A code was sent in the last minute. Check your email.' };
    let code = '';
    while (code.length < 8) code += Utilities.getUuid().replace(/\D/g, '');
    code = code.slice(0, 8);
    c.put('code', code, 600); c.put('tries', '0', 600); c.put('wait', '1', 60);
    MailApp.sendEmail(me_(), 'Darllen code: ' + code, 'Type this code into Darllen to connect your phone: ' + code +
      '\n\nIt lasts 10 minutes. If you did not ask for it, ignore this email.');
    return { ok: true };
  } finally { lock.releaseLock(); }
}
function confirm_(code) {
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const c = CacheService.getScriptCache(), want = c.get('code'), tries = Number(c.get('tries') || 0);
    if (!want || tries >= 5) return { error: 'That code has run out. Ask for a new one.' };
    c.put('tries', String(tries + 1), 600);
    if (code.replace(/\D/g, '') !== want) return { error: 'That code does not match. Try again.' };
    c.remove('code');
    return { key: key_() };
  } finally { lock.releaseLock(); }
}

function labelId_() {
  const hit = (Gmail.Users.Labels.list('me').labels || []).filter(l => l.name.toLowerCase() === LABEL.toLowerCase())[0];
  if (!hit) throw new Error('Could not find the Gmail label "' + LABEL + '".');
  return hit.id;
}
function ids_() {
  const id = labelId_(), all = [];
  let page;
  do {
    const r = Gmail.Users.Messages.list('me', { labelIds: [id], maxResults: 500, pageToken: page });
    (r.messages || []).forEach(m => all.push(m.id));
    page = r.nextPageToken;
  } while (page);
  return all;
}
function message_(id) {
  let m;
  try { m = Gmail.Users.Messages.get('me', String(id), { format: 'full' }); } catch (e) { return null; }
  if ((m.labelIds || []).indexOf(labelId_()) < 0) return null;
  const head = n => ((m.payload.headers || []).filter(h => h.name.toLowerCase() === n)[0] || {}).value || '';
  const html = part_(m, m.payload, 'text/html'), text = html ? '' : part_(m, m.payload, 'text/plain');
  return { id: m.id, subject: head('subject'), from: head('from'), date: Number(m.internalDate), html: html, text: text };
}
function part_(m, p, type) {
  if (p.mimeType === type && p.body && !p.filename) {
    let d = p.body.data;
    if (!d && p.body.attachmentId) d = Gmail.Users.Messages.Attachments.get('me', m.id, p.body.attachmentId).data;
    if (d) {
      const bytes = typeof d === 'string' ? Utilities.base64DecodeWebSafe(d) : d;
      const ct = ((p.headers || []).filter(h => h.name.toLowerCase() === 'content-type')[0] || {}).value || '';
      const cs = (/charset="?([\w-]+)/i.exec(ct) || [])[1] || 'UTF-8';
      try { return Utilities.newBlob(bytes).getDataAsString(cs); } catch (e) { return Utilities.newBlob(bytes).getDataAsString(); }
    }
  }
  for (const c of p.parts || []) { const t = part_(m, c, type); if (t) return t; }
  return '';
}

/* Emails your notes to you. The address is always your own. */
function note_(q) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const p = PropertiesService.getScriptProperties(), sent = JSON.parse(p.getProperty('sent') || '[]');
    if (q.nid && sent.indexOf(q.nid) >= 0) return { ok: true };
    MailApp.sendEmail({ to: me_(), subject: String(q.subject || 'Reading notes').slice(0, 200), body: String(q.text || ''), htmlBody: String(q.html || '') });
    if (q.nid) { sent.push(q.nid); p.setProperty('sent', JSON.stringify(sent.slice(-60))); }
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* A safe copy of what you have read, bookmarked, highlighted and noted, in case the phone loses it. */
function save_(s) {
  if (s.length > 420000) return { error: 'too big' };
  JSON.parse(s);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const p = PropertiesService.getUserProperties(), old = Number(p.getProperty('n') || 0), set = {};
    let n = 0;
    for (let i = 0; i < s.length; i += 8000) set['s' + n++] = s.slice(i, i + 8000);
    set.n = String(n);
    p.setProperties(set);
    for (let i = n; i < old; i++) p.deleteProperty('s' + i);
    return { ok: true };
  } finally { lock.releaseLock(); }
}
function load_() {
  const all = PropertiesService.getUserProperties().getProperties();
  let s = '';
  for (let i = 0; i < Number(all.n || 0); i++) s += all['s' + i] || '';
  return s;
}
