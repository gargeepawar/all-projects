/**
 * 1. Run setup().  2. Run testEmail().  3. Fill the Projects tab.  4. Deploy > Web app (Execute as: Me, Access: Anyone).
 * After every change here: Deploy > Manage deployments > Edit > Version: New version > Deploy.
 */
const OWNER_EMAIL = '';   // where enquiries go; empty = the Google account that owns this script
const SITE_URL = 'https://gargeepawar.github.io/all-projects/';
const COLS = ['slug','title','description','type','price','image','buy_url','theme_url','live_url','about','technologies','guide','documentation','created_at'];
const ENQUIRY = ['Date','Form','Name','Email','Product','Message','Email status'];
const PRIVATE = ['docs_password'];   // an old column with this name is never sent to the website

function setup() {
  if (ScriptApp.requireAllScopes) ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);   // asks again if a permission was left unticked
  const book = SpreadsheetApp.getActiveSpreadsheet();
  [['Projects', COLS], ['Enquiries', ENQUIRY]].forEach(([n, head]) => {
    const s = book.getSheetByName(n) || book.insertSheet(n);
    if (s.getLastRow() === 0) { s.appendRow(head); s.setFrozenRows(1); }
    if (n === 'Projects') {   // adds new columns to an older sheet
      const have = s.getDataRange().getValues()[0];
      COLS.filter(c => !have.includes(c)).forEach((c, i) => s.getRange(1, have.length + i + 1).setValue(c));
    }
    if (n === 'Enquiries') s.getRange(1, 7).setValue('Email status');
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

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Portfolio').addItem('Send test emails', 'testEmail').addToUi();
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

  const sheet = book().getSheetByName('Enquiries'), lock = LockService.getScriptLock();
  let row;
  lock.waitLock(10000);
  try {
    sheet.appendRow([new Date()].concat([kind, name, email, product, message].map(cell)));
    SpreadsheetApp.flush(); row = sheet.getLastRow();
  } finally { lock.releaseLock(); }

  // The row is saved, so an email problem must not tell the visitor to send again. It is written in "Email status" instead.
  const status = 'You: ' + attempt(() => mailOwner(kind, name, email, product, message)) + ' | Customer: ' + attempt(() => mailCustomer(email));
  try { sheet.getRange(row, 7).setValue(status); } catch (err) { console.error(err); }
  return out({ ok: true });
}

/* Each email is tried on its own, so one failing does not stop the other. */
function attempt(fn) {
  try { fn(); return 'sent'; } catch (err) { console.error(err); return 'FAILED - ' + err.message; }
}

const owner = () => OWNER_EMAIL || Session.getEffectiveUser().getEmail();

const mailOwner = (kind, name, email, product, message) => send({
  to: owner(), replyTo: email, subject: kind + ' from ' + name, label: kind, title: name + ' sent you a message.',
  intro: 'Reply to this email to answer directly.', details: [['Name', name], ['Email', email], ['Product', product]], message: message,
  note: 'Sent from the form on your website. A copy is saved in the Enquiries tab of your sheet.'
});

const mailCustomer = email => send({
  to: email, replyTo: owner(), subject: 'I got your message', label: 'Message received', title: 'Thanks for getting in touch.',
  intro: 'Your message has reached me. I will read it and reply to this email address.', button: ['See my projects', SITE_URL + '#work'],
  note: 'You received this email because this address was entered in the form on my website. If that was not you, please ignore it.'
});

/* Run this from the editor or the Portfolio menu. It sends both emails to you and shows any error. */
function testEmail() {
  mailOwner('New enquiry', 'Test visitor', owner(), 'Test product', 'This is a test message.\nIf you can read this, the form emails work.');
  mailCustomer(owner());
  Logger.log('Both test emails sent to ' + owner() + '. Emails left today: ' + MailApp.getRemainingDailyQuota());
}

/* Edge to edge on phones, rounded card on wider screens. Colours: the website contact panel, a little darker. */
function send(m) {
  const lines = s => esc(s).replace(/\n/g, '<br>');
  const details = (m.details || []).filter(d => d[1]);
  const font = 'font-family:Manrope,Arial,sans-serif;';
  const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark">'
    + '<style>body{margin:0!important;padding:0!important;width:100%!important}'
    + '@media(min-width:620px){body{background:#0b0e10!important}.o{padding:40px 16px!important;background:#0b0e10!important}.c{max-width:600px!important;border-radius:22px!important}.i{padding:44px!important}.h{padding:24px 44px!important}.f{padding:28px 44px 32px!important}}</style></head>'
    + '<body bgcolor="#111518" style="margin:0;padding:0;width:100%;background:#111518">'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse"><tr><td class="o" align="center" bgcolor="#111518" style="padding:0;background:#111518">'
    + '<table class="c" role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#111518" style="width:100%;background:#111518"><tr><td class="h" style="padding:20px;border-bottom:1px solid #2b343b">'
    // Header
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>'
    + '<td align="left" style="' + font + 'font-size:19px;font-weight:800;letter-spacing:-.5px"><a href="' + SITE_URL + '" style="color:#ffffff;text-decoration:none">Gargee Pawar<span style="color:#7398d0">.</span></a></td>'
    + '<td align="right" style="' + font + 'font-size:13px;font-weight:700"><a href="' + SITE_URL + '" style="color:#a9c3ea;text-decoration:none">Visit website</a></td>'
    + '</tr></table></td></tr>'
    // Content
    + '<tr><td class="i" align="left" style="padding:32px 20px 36px;color:#ffffff;' + font + '">'
    + '<div style="font-family:Menlo,Consolas,monospace;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#8b959c">' + esc(m.label) + '</div>'
    + '<h1 style="margin:10px 0 0;font-size:26px;line-height:1.25;letter-spacing:-.6px;font-weight:800;color:#ffffff;word-break:break-word">' + esc(m.title) + '</h1>'
    + '<p style="margin:12px 0 0;font-size:15px;line-height:1.65;color:#b4babd">' + esc(m.intro) + '</p>'
    + (details.length ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px;border-bottom:1px solid #2b343b">' + details.map(d =>
        '<tr><td width="84" valign="top" style="padding:12px 12px 12px 0;border-top:1px solid #2b343b;font-size:14px;line-height:1.5;color:#8b959c;' + font + '">' + esc(d[0]) + '</td>'
        + '<td valign="top" style="padding:12px 0;border-top:1px solid #2b343b;font-size:14px;line-height:1.5;font-weight:700;color:#ffffff;word-break:break-word;' + font + '">' + esc(d[1]) + '</td></tr>').join('') + '</table>' : '')
    + (m.message ? '<div style="margin-top:28px;padding:18px;background:#1a2025;border:1px solid #333d45;border-radius:10px;font-size:15px;line-height:1.65;color:#ffffff;word-break:break-word">' + lines(m.message) + '</div>' : '')
    + (m.button ? '<a href="' + esc(m.button[1]) + '" style="display:inline-block;margin-top:28px;padding:14px 22px;background:#a9c3ea;border-radius:6px;color:#14202f;font-size:14px;font-weight:700;text-decoration:none">' + esc(m.button[0]) + '</a>' : '')
    + '</td></tr>'
    // Footer
    + '<tr><td class="f" align="left" style="padding:24px 20px 28px;border-top:1px solid #2b343b;' + font + 'font-size:13px;line-height:1.6;color:#8b959c">'
    + '<div>' + [['Projects', '#work'], ['About', '#about'], ['Support', 'support.html']].map(l =>
        '<a href="' + SITE_URL + l[1] + '" style="display:inline-block;margin-right:20px;padding:4px 0;color:#ffffff;font-weight:700;text-decoration:none">' + l[0] + '</a>').join('') + '</div>'
    + '<p style="margin:14px 0 0">' + esc(m.note) + '</p>'
    + '<p style="margin:14px 0 0">© ' + new Date().getFullYear() + ' Gargee Pawar · Built with intention</p>'
    + '</td></tr></table></td></tr></table></body></html>';
  const text = [m.title, m.intro, details.map(d => d[0] + ': ' + d[1]).join('\n'), m.message, m.button && m.button.join(': '), m.note, 'Gargee Pawar\n' + SITE_URL].filter(Boolean).join('\n\n');
  const mail = { to: m.to, subject: m.subject, htmlBody: html, body: text, name: 'Gargee Pawar' };
  if (m.replyTo) mail.replyTo = m.replyTo;
  MailApp.sendEmail(mail);
}
