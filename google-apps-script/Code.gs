/**
 * Astros Volleyball Camp — registration receiver
 * Paste this into Extensions > Apps Script in your Google Sheet. See SETUP.md.
 *
 * Security notes:
 *  - This web app can ONLY add new rows. There is no code here that reads the
 *    sheet back out, so the public URL cannot be used to view registrations.
 *  - Everything sent from the website is re-checked here (required fields,
 *    lengths, allowed values), because a browser can be tampered with.
 */

var SHEET_NAME = 'Registrations';
var SIGNATURE_FOLDER = 'Volleyball Camp Signatures';
var CAMP_NAME = 'Astros Volleyball Camp';
var CAMP_COST = 75;           // price by check
var ONLINE_COST = 80;         // price online (must match your PayPal button)
var CHECK_DAYS = 14;
var CHECK_PAYABLE_TO = 'Todd Royce';
var CHECK_ADDRESS = 'Todd Royce, Pinkerton Academy, 5 Pinkerton St., Derry, NH 03038';
var SHIRT_DEADLINE = '2027-05-01';     // free shirt if registered BEFORE this date (keep in sync with config.js)
var SEND_PARENT_EMAIL = true;          // confirmation email to the parent
var SEND_COACH_EMAIL = true;           // notification email to you for each registration
var MAX_PER_HOUR = 60;                 // flood protection: max registrations accepted per hour

var PAY_METHODS = ['PayPal', 'Venmo', 'Card / Apple Pay', 'Mail-in check'];
var REQUIRED = ['planPinkerton', 'camperFirst', 'camperLast', 'dob', 'grade', 'school', 'street', 'town', 'state', 'zip', 'shirtSize',
  'p1Name', 'p1Rel', 'p1Phone', 'p1Email', 'ec1Name', 'ec1Rel', 'ec1Phone',
  'hasAllergies', 'hasMeds', 'hasConditions', 'hasInjuries', 'doctor', 'doctorPhone',
  'agreeWaiver', 'agreeMedical', 'agreeAccurate', 'agreeRefund', 'sigName', 'payMethod', 'signature'];

// Column order in the sheet: [Header, key in submitted data or a function]
var COLUMNS = [
  ['Timestamp',               function () { return new Date(); }],
  ['Reg ID',                  'regId'],
  ['Payment Method',          'payMethod'],
  ['PAID?',                   function () { return false; }],          // becomes a checkbox
  ['Check Due By',            function (d) { if (d.payMethod !== 'Mail-in check') return ''; var x = new Date(); x.setDate(x.getDate() + CHECK_DAYS); return x; }],
  ['Plans to Attend Pinkerton', 'planPinkerton'],
  ['Camper First',            'camperFirst'],
  ['Camper Last',             'camperLast'],
  ['DOB',                     'dob'],
  ['Grade Entering',          'grade'],
  ['School',                  'school'],
  ['Experience',              'experience'],
  ['T-Shirt Size',            'shirtSize'],
  ['Free Shirt?',             'shirtEligible'],
  ['Street',                  'street'],
  ['Town',                    'town'],
  ['State',                   'state'],
  ['ZIP',                     'zip'],
  ['Parent 1 Name',           'p1Name'],
  ['Parent 1 Relationship',   'p1Rel'],
  ['Parent 1 Phone',          'p1Phone'],
  ['Parent 1 Email',          'p1Email'],
  ['Parent 2 Name',           'p2Name'],
  ['Parent 2 Phone',          'p2Phone'],
  ['Emergency 1 Name',        'ec1Name'],
  ['Emergency 1 Relationship','ec1Rel'],
  ['Emergency 1 Phone',       'ec1Phone'],
  ['Emergency 2 Name',        'ec2Name'],
  ['Emergency 2 Relationship','ec2Rel'],
  ['Emergency 2 Phone',       'ec2Phone'],
  ['Authorized Pickup',       'pickup'],
  ['Allergies?',              'hasAllergies'],
  ['Allergy Details',         'allergies'],
  ['EpiPen?',                 'epipen'],
  ['Medications?',            'hasMeds'],
  ['Medication Details',      'medications'],
  ['Medical Conditions?',     'hasConditions'],
  ['Condition Details',       'conditions'],
  ['Injuries/Concussion?',    'hasInjuries'],
  ['Injury Details',          'injuries'],
  ['Doctor',                  'doctor'],
  ['Doctor Phone',            'doctorPhone'],
  ['Insurance',               'insurance'],
  ['Policy #',                'policy'],
  ['Other Notes',             'notes'],
  ['Agreed to Waiver',        'agreeWaiver'],
  ['Medical Treatment Consent','agreeMedical'],
  ['Info Accurate',           'agreeAccurate'],
  ['No-Refund Policy Agreed', 'agreeRefund'],
  ['Signed By',               'sigName'],
  ['Signature Date',          'sigDate'],
  ['Signature Image',         '__signatureLink']
];

/** Run this once from the editor (Run ▶ setup) to create the sheet and grant permissions. */
function setup() {
  var sheet = getSheet_();
  var folder = getFolder_();
  Logger.log('READY!');
  Logger.log('Registrations sheet: ' + sheet.getParent().getUrl());
  Logger.log('Signatures folder:   ' + folder.getUrl());
}

/** The public URL only ever says "running". It never returns registration data. */
function doGet() {
  return json_({ ok: true });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return json_({ ok: false, error: 'Busy, please try again' });
  try {
    if (!e || !e.postData || e.postData.contents.length > 400000) return json_({ ok: false, error: 'Invalid request' });
    var raw = JSON.parse(e.postData.contents);
    if (raw.website) return json_({ ok: true });  // honeypot: bots fill hidden field

    if (!underRateLimit_()) return json_({ ok: false, error: 'Too many registrations right now. Please try again later.' });

    var d = clean_(raw);
    var problem = validate_(d);
    if (problem) return json_({ ok: false, error: problem });

    // Values the server decides (never trust the browser for these)
    d.shirtEligible = new Date() < new Date(SHIRT_DEADLINE + 'T00:00:00') ? 'Yes' : 'No';
    d.sigDate = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'M/d/yyyy');
    if (!/^AVC-[A-Z0-9]{5}$/.test(d.regId)) d.regId = 'AVC-' + Utilities.getUuid().slice(0, 5).toUpperCase();

    // Save signature image to your private Drive folder
    var bytes = Utilities.base64Decode(raw.signature.split(',')[1]);
    var name = (d.camperLast + '_' + d.camperFirst + '_' + d.regId + '_signature.png').replace(/[^\w.-]+/g, '_');
    d.__signatureLink = getFolder_().createFile(Utilities.newBlob(bytes, 'image/png', name)).getUrl();

    var sheet = getSheet_();
    sheet.appendRow(COLUMNS.map(function (c) { return typeof c[1] === 'function' ? c[1](d) : (d[c[1]] || ''); }));
    var r = sheet.getLastRow();
    sheet.getRange(r, colOf_('PAID?')).insertCheckboxes();
    sheet.getRange(r, colOf_('Signature Image')).setFormula('=HYPERLINK("' + d.__signatureLink + '","View signature")');
    ['Allergies?', 'Medications?', 'Medical Conditions?', 'Injuries/Concussion?'].forEach(function (h) {
      if (d[COLUMNS[colOf_(h) - 1][1]] === 'Yes') sheet.getRange(r, colOf_(h)).setBackground('#ffd6d6').setFontWeight('bold');
    });

    try { sendEmails_(d); } catch (err) { Logger.log('Email failed: ' + err); }
    return json_({ ok: true, regId: d.regId });
  } catch (err) {
    Logger.log(err);
    return json_({ ok: false, error: 'Something went wrong saving your registration' });
  } finally {
    lock.releaseLock();
  }
}

/* ---------- validation ---------- */

// Keep only the fields we expect, trim them, cap their length, and block spreadsheet formulas.
function clean_(raw) {
  var keys = COLUMNS.map(function (c) { return c[1]; }).filter(function (k) { return typeof k === 'string' && k.indexOf('__') !== 0; });
  var d = {};
  keys.forEach(function (k) {
    var v = raw[k] == null ? '' : String(raw[k]);
    v = v.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim().slice(0, 800);
    if (/^[=+\-@\t\r]/.test(v)) v = "'" + v;          // stop formula injection into the sheet
    d[k] = v;
  });
  d.signature = validSignature_(raw.signature) ? 'ok' : '';
  return d;
}

function validate_(d) {
  for (var i = 0; i < REQUIRED.length; i++) if (!d[REQUIRED[i]]) return 'Missing required field: ' + REQUIRED[i];
  if (d.planPinkerton !== 'Yes') return 'This camp is only for students planning to attend Pinkerton Academy';
  if (PAY_METHODS.indexOf(d.payMethod) < 0) return 'Invalid payment method';
  if (['5', '6', '7', '8', '9'].indexOf(d.grade) < 0) return 'Invalid grade';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.p1Email)) return 'Invalid email';
  ['hasAllergies', 'hasMeds', 'hasConditions', 'hasInjuries'].forEach(function (k) { if (d[k] !== 'Yes' && d[k] !== 'No') d[k] = 'Yes'; });
  if (d.agreeWaiver !== 'Yes' || d.agreeMedical !== 'Yes' || d.agreeAccurate !== 'Yes' || d.agreeRefund !== 'Yes') return 'Waiver must be accepted';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.dob)) return 'Invalid date of birth';
  return '';
}

function validSignature_(s) {
  return typeof s === 'string' && s.indexOf('data:image/png;base64,') === 0 && s.length < 350000;
}

function underRateLimit_() {
  var cache = CacheService.getScriptCache();
  var key = 'count_' + Utilities.formatDate(new Date(), 'UTC', 'yyyyMMddHH');
  var n = Number(cache.get(key) || 0) + 1;
  cache.put(key, String(n), 3700);
  return n <= MAX_PER_HOUR;
}

// Names going into emails: letters, spaces and common punctuation only (no links)
function safeName_(s) { return String(s || '').replace(/[^A-Za-zÀ-ÿ' .\-]/g, '').slice(0, 60); }

/* ---------- emails ---------- */
function sendEmails_(d) {
  var camper = safeName_(d.camperFirst) + ' ' + safeName_(d.camperLast);
  var due = new Date(); due.setDate(due.getDate() + CHECK_DAYS);
  var dueStr = Utilities.formatDate(due, Session.getScriptTimeZone(), 'EEEE, MMMM d');

  if (SEND_PARENT_EMAIL && MailApp.getRemainingDailyQuota() > 5) {
    var payLine = d.payMethod === 'Mail-in check'
      ? 'You chose to mail a check for $' + CAMP_COST + ', payable to ' + CHECK_PAYABLE_TO + '. Mail it to: ' + CHECK_ADDRESS +
        '.\nYour check must be RECEIVED by ' + dueStr + ' to hold your camper\'s spot.'
      : 'You chose to pay by ' + d.payMethod + '. If you have not finished your $' + ONLINE_COST + ' payment yet, please do so soon.';
    MailApp.sendEmail({
      to: d.p1Email,
      subject: CAMP_NAME + ': registration received for ' + camper,
      name: CAMP_NAME,
      body:
        'Hello ' + safeName_(d.p1Name) + ',\n\n' +
        'Thank you for registering ' + camper + ' for the ' + CAMP_NAME + '.\n\n' +
        'Registration ID: ' + d.regId + '\n' +
        'T-shirt size: ' + d.shirtSize + (d.shirtEligible === 'Yes' ? ' (free camp shirt included)' : '') + '\n' +
        'Waiver signed by: ' + safeName_(d.sigName) + ' on ' + d.sigDate + '\n\n' +
        payLine + '\n\n' +
        'Please remember to bring a water bottle each day.\n\nSee you at camp,\nAstros Volleyball'
    });
  }

  if (SEND_COACH_EMAIL) {
    var flags = [];
    if (d.hasAllergies === 'Yes') flags.push('ALLERGIES: ' + d.allergies + (d.epipen === 'Yes' ? ' (EpiPen)' : ''));
    if (d.hasMeds === 'Yes') flags.push('MEDS: ' + d.medications);
    if (d.hasConditions === 'Yes') flags.push('CONDITIONS: ' + d.conditions);
    if (d.hasInjuries === 'Yes') flags.push('INJURIES: ' + d.injuries);
    MailApp.sendEmail({
      to: Session.getEffectiveUser().getEmail(),
      subject: 'New camp registration: ' + camper + ' (grade ' + d.grade + '), ' + d.payMethod,
      body:
        camper + ', grade ' + d.grade + ', ' + d.school + '\n' +
        'Parent: ' + d.p1Name + ' ' + d.p1Phone + ' ' + d.p1Email + '\n' +
        'Emergency: ' + d.ec1Name + ' (' + d.ec1Rel + ') ' + d.ec1Phone + '\n' +
        'Shirt: ' + d.shirtSize + ' | Free shirt: ' + d.shirtEligible + '\n' +
        'Payment: ' + d.payMethod + '\n\n' +
        (flags.length ? 'MEDICAL NOTES:\n' + flags.join('\n') : 'No medical flags.') + '\n\n' +
        'Sheet: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl()
    });
  }
}

/* ---------- helpers ---------- */
function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  var headers = COLUMNS.map(function (c) { return c[0]; });
  if (sheet.getLastRow() > 0) {
    // Keep the header row in step with COLUMNS if columns were added in an update
    var current = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    if (current.join('|') !== headers.join('|')) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers])
        .setFontWeight('bold').setBackground('#d7141c').setFontColor('#ffffff');
    }
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#d7141c').setFontColor('#ffffff');
    sheet.setFrozenRows(1);
    sheet.getRange('A:A').setNumberFormat('m/d/yyyy h:mm am/pm');
    sheet.getRange(1, colOf_('Check Due By'), sheet.getMaxRows(), 1).setNumberFormat('m/d/yyyy');
  }
  return sheet;
}
function colOf_(header) {
  for (var i = 0; i < COLUMNS.length; i++) if (COLUMNS[i][0] === header) return i + 1;
  throw new Error('No column ' + header);
}
function getFolder_() {
  var it = DriveApp.getFoldersByName(SIGNATURE_FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(SIGNATURE_FOLDER);
}
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
