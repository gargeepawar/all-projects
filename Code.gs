/**
 * 1. Run setup() once.  2. Fill the Projects tab.  3. Deploy > Web app (Execute as: Me, Access: Anyone).
 */
const COLS = ['slug','title','description','type','price','image','buy_url','theme_url','live_url','about','guide','documentation','docs_password','created_at'];
const PRIVATE = ['documentation','docs_password'];

function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  [['Projects', COLS], ['Enquiries', ['Date','Form','Name','Email','Product','Message']]].forEach(([n, head]) => {
    const s = book.getSheetByName(n) || book.insertSheet(n);
    if (s.getLastRow() === 0) { s.appendRow(head); s.setFrozenRows(1); }
  });
  PropertiesService.getScriptProperties().setProperty('SHEET_ID', book.getId());
  Logger.log('Emails left today: ' + MailApp.getRemainingDailyQuota());
}

const book = () => SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID'));
const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);

function projects() {
  const [head, ...rows] = book().getSheetByName('Projects').getDataRange().getValues();
  return rows.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] instanceof Date ? r[i].toISOString() : String(r[i])])))
    .filter(p => p.slug && p.title);
}

function doGet() {
  return out({ ok: true, projects: projects().map(p => { PRIVATE.forEach(k => delete p[k]); return p; }) });
}

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.action === 'docs') return docs(d);
    if (d.action === 'form') return form(d);
    return out({ ok: false, error: 'Unknown request.' });
  } catch (err) {
    console.error(err);
    return out({ ok: false, error: 'Something went wrong. Please try again.' });
  }
}

/* Allows max tries per key in 10 minutes. */
function allow(key, max) {
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const c = CacheService.getScriptCache(), n = Number(c.get(key) || 0);
    if (n >= max) return false;
    c.put(key, String(n + 1), 600); return true;
  } finally { lock.releaseLock(); }
}

function docs(d) {
  if (!allow('docs:' + String(d.slug).slice(0, 80), 10)) return out({ ok: false, error: 'Too many tries. Wait 10 minutes.' });
  const p = projects().find(x => x.slug === d.slug);
  if (!p || !p.docs_password || !matches(String(d.password), p.docs_password)) return out({ ok: false, error: 'That password is not right.' });
  const file = String(p.documentation).match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/);
  if (file) return out({ ok: true, pdf: Utilities.base64Encode(DriveApp.getFileById(file[1]).getBlob().getBytes()) });
  return out({ ok: true, content: p.documentation });
}

/* Passwords are stored as salted hashes: sha256$salt$hash */
function hash(password, salt) {
  let v = salt + password;
  for (let i = 0; i < 1000; i++) v = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, v + salt, Utilities.Charset.UTF_8));
  return 'sha256$' + salt + '$' + v;
}
const matches = (typed, saved) => saved.indexOf('sha256$') === 0 ? hash(typed, saved.split('$')[1]) === saved : typed === saved;

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Portfolio').addItem('Protect passwords', 'protectPasswords').addToUi();
}

function protectPasswords() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Projects');
  const values = sheet.getDataRange().getValues(), col = values[0].indexOf('docs_password');
  values.slice(1).forEach((row, i) => {
    const p = String(row[col]);
    if (p && p.indexOf('sha256$') !== 0) sheet.getRange(i + 2, col + 1).setValue(hash(p, Utilities.getUuid()));
  });
}

const clean = (v, max) => String(v || '').trim().slice(0, max);
const cell = s => /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function form(d) {
  if (d.website) return out({ ok: true });
  const kind = ['New enquiry', 'Purchase request', 'Support request'].indexOf(d.kind) > -1 ? d.kind : 'New enquiry';
  const name = clean(d.name, 80).replace(/[\r\n]+/g, ' '), email = clean(d.email, 120), message = clean(d.message, 5000), product = clean(d.product, 80);
  if (!name || !message || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email)) return out({ ok: false, error: 'Please fill in your name, a valid email and a message.' });
  if (!allow('mail:' + email.toLowerCase(), 3) || !allow('all', 20)) return out({ ok: false, error: 'Too many messages. Please try again later.' });

  book().getSheetByName('Enquiries').appendRow([new Date()].concat([kind, name, email, product, message].map(cell)));
  // The row is saved, so an email problem must not tell the visitor to send again.
  try {
    send(Session.getEffectiveUser().getEmail(), kind + ' from ' + name, kind, 'Reply to this email to answer directly.',
      [name, email, product].filter(Boolean).join('\n'), message, email);
    send(email, 'I got your message', 'I got your message', 'Thanks for getting in touch. I will reply to this address.', '', '', '');
  } catch (err) { console.error(err); }
  return out({ ok: true });
}

/* Edge to edge on phones, rounded card on wider screens. */
function send(to, subject, title, intro, details, message, replyTo) {
  const lines = s => esc(s).replace(/\n/g, '<br>');
  const html = '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<style>@media(min-width:620px){.o{padding:32px 16px!important}.c{border-radius:22px!important}}</style></head>'
    + '<body style="margin:0;padding:0;background:#0b0d0f;font-family:Manrope,Arial,sans-serif"><table width="100%" cellpadding="0" cellspacing="0"><tr><td class="o" align="center">'
    + '<table class="c" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#171c20"><tr><td align="left" style="padding:28px 20px;color:#ffffff">'
    + '<b style="font-size:19px">Gargee Pawar<span style="color:#7398d0">.</span></b><h1 style="font-size:28px;margin:28px 0 12px">' + esc(title) + '</h1>'
    + '<p style="color:#c3c9ce;line-height:1.7">' + esc(intro) + '</p>'
    + (details ? '<p style="line-height:1.9"><b>' + lines(details) + '</b></p>' : '')
    + (message ? '<div style="padding:18px;background:#222a30;border-radius:14px;line-height:1.7">' + lines(message) + '</div>' : '')
    + '</td></tr></table></td></tr></table></body></html>';
  const mail = { to: to, subject: subject, htmlBody: html, body: [title, intro, details, message].filter(Boolean).join('\n\n'), name: 'Gargee Pawar' };
  if (replyTo) mail.replyTo = replyTo;
  MailApp.sendEmail(mail);
}
