/**
 * Astros Volleyball Camp — registration receiver
 * Paste this into Extensions > Apps Script in your Google Sheet. See SETUP.md.
 */

var SHEET_NAME = 'Registrations';
var SIGNATURE_FOLDER = 'Volleyball Camp Signatures';
var CAMP_NAME = 'Astros Volleyball Camp';
var CAMP_COST = 40;
var CHECK_DAYS = 14;
var SEND_PARENT_EMAIL = true;   // confirmation email to the parent
var SEND_COACH_EMAIL = true;    // notification email to you for each registration

// Column order in the sheet: [Header, key in submitted data or a function]
var COLUMNS = [
  ['Timestamp',               function (d) { return new Date(); }],
  ['Reg ID',                  'regId'],
  ['Payment Method',          'payMethod'],
  ['PAID?',                   function () { return false; }],          // becomes a checkbox
  ['Check Due By',            function (d) { if (d.payMethod !== 'Mail-in check') return ''; var x = new Date(); x.setDate(x.getDate() + CHECK_DAYS); return x; }],
  ['Camper First',            'camperFirst'],
  ['Camper Last',             'camperLast'],
  ['DOB',                     'dob'],
  ['Grade Entering',          'grade'],
  ['School',                  'school'],
  ['Experience',              'experience'],
  ['T-Shirt Size',            'shirtSize'],
  ['Free Shirt (before deadline)?', 'shirtEligible'],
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
  ['Signed By (printed)',     'sigName'],
  ['Signature Date',          'sigDate'],
  ['Signature Image',         '__signatureLink']
];

/** Run this once from the editor (Run ▶ setup) to create the sheet and grant permissions. */
function setup() {
  var sheet = getSheet_();
  getFolder_();
  Logger.log('Ready. Sheet: ' + sheet.getParent().getUrl());
}

function doGet() {
  return json_({ ok: true, message: CAMP_NAME + ' registration endpoint is running.' });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var d = JSON.parse(e.postData.contents);
    if (d.website) return json_({ ok: true });  // honeypot

    // Save signature image to Drive
    d.__signatureLink = '';
    if (d.signature && d.signature.indexOf('data:image/png;base64,') === 0) {
      var bytes = Utilities.base64Decode(d.signature.split(',')[1]);
      var name = (d.camperLast + '_' + d.camperFirst + '_' + d.regId + '_signature.png').replace(/[^\w.-]+/g, '_');
      var file = getFolder_().createFile(Utilities.newBlob(bytes, 'image/png', name));
      d.__signatureLink = file.getUrl();
    }

    var sheet = getSheet_();
    var row = COLUMNS.map(function (c) {
      var v = typeof c[1] === 'function' ? c[1](d) : (d[c[1]] || '');
      // stop spreadsheet formula injection
      if (typeof v === 'string' && /^[=+\-@]/.test(v)) v = "'" + v;
      return v;
    });
    sheet.appendRow(row);
    var r = sheet.getLastRow();
    sheet.getRange(r, colOf_('PAID?')).insertCheckboxes();
    var link = d.__signatureLink;
    if (link) sheet.getRange(r, colOf_('Signature Image')).setFormula('=HYPERLINK("' + link + '","View signature")');
    // Highlight medical flags so they stand out
    ['Allergies?', 'Medications?', 'Medical Conditions?', 'Injuries/Concussion?'].forEach(function (h) {
      var cell = sheet.getRange(r, colOf_(h));
      if (cell.getValue() === 'Yes') cell.setBackground('#ffd6d6').setFontWeight('bold');
    });

    try { sendEmails_(d); } catch (err) { Logger.log('Email failed: ' + err); }

    return json_({ ok: true, regId: d.regId });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function sendEmails_(d) {
  var camper = d.camperFirst + ' ' + d.camperLast;
  var due = new Date(); due.setDate(due.getDate() + CHECK_DAYS);
  var dueStr = Utilities.formatDate(due, Session.getScriptTimeZone(), 'EEEE, MMMM d');

  if (SEND_PARENT_EMAIL && d.p1Email) {
    var payLine = d.payMethod === 'Mail-in check'
      ? 'You chose to mail a check for $' + CAMP_COST + '. Your check must be RECEIVED by ' + dueStr + ' to hold ' + d.camperFirst + "'s spot."
      : 'You chose to pay by ' + d.payMethod + '. If you have not completed your $' + CAMP_COST + ' payment yet, please return to the registration confirmation page or contact us.';
    MailApp.sendEmail({
      to: d.p1Email,
      subject: CAMP_NAME + ' — registration received for ' + camper,
      body:
        'Hi ' + d.p1Name + ',\n\n' +
        'Thank you for registering ' + camper + ' for the ' + CAMP_NAME + '!\n\n' +
        'Registration ID: ' + d.regId + '\n' +
        'T-shirt size: ' + d.shirtSize + (d.shirtEligible === 'Yes' ? ' (free camp shirt included)' : '') + '\n' +
        'Waiver signed by: ' + d.sigName + ' on ' + d.sigDate + '\n\n' +
        payLine + '\n\n' +
        'Remember to bring a water bottle!\n\nSee you at camp,\nAstros Volleyball'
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
      subject: 'New camp registration: ' + camper + ' (grade ' + d.grade + ') — ' + d.payMethod,
      body:
        camper + ' — grade ' + d.grade + ', ' + d.school + '\n' +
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
  if (sheet.getLastRow() === 0) {
    var headers = COLUMNS.map(function (c) { return c[0]; });
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#e11b22').setFontColor('#ffffff');
    sheet.setFrozenRows(1);
    sheet.setFrozenColumns(0);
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
