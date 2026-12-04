/* =====================================================================
   CAMP SETTINGS — this is the ONLY file you need to edit each year.
   After editing, re-upload the site. Anything left as "" is hidden.
   ===================================================================== */
window.CAMP = {
  campName: "Astros Volleyball Camp",
  year: "2027",
  dates: "June 28 – July 1, 2027",        // <-- EDIT: confirm this year's dates
  time: "5:00 – 8:00 pm",
  location: "Pinkerton Academy Fieldhouse",
  locationAddress: "5 Pinkerton St., Derry, NH 03038",
  grades: "Girls entering grades 5–9",
  cost: 75,                                // dollars — price by check
  onlineCost: 80,                          // dollars — price online (PayPal/Venmo/card). Must match your PayPal button price.
  director: "Todd Royce",
  contactEmail: "troyce@pinkertonacademy.org",                        // <-- EDIT: email shown to parents for questions (optional)

  // Free t-shirt if registered BEFORE this date (YYYY-MM-DD)
  shirtDeadline: "2027-05-01",
  shirtSizes: ["Youth S", "Youth M", "Youth L", "Youth XL", "Adult S", "Adult M", "Adult L", "Adult XL", "Adult 2XL"],

  // Mail-in check
  checkPayableTo: "Todd Royce",
  checkMailTo: ["Todd Royce", "Pinkerton Academy", "5 Pinkerton St.", "Derry, NH 03038"],
  checkDays: 14,                           // check must be RECEIVED within this many days

  // Google Apps Script Web App URL (see SETUP.md, Step 2)
  scriptUrl: "https://script.google.com/macros/s/AKfycbzRDzIchRtiRpZDdDjA9TUasXgnM9mqPKf2uHRlBwctct9ICR48HwrrGJmkv_q1mVPfEQ/exec",

  // ---- Online payment links (see SETUP.md, Step 4). Leave "" to hide a button. ----
  paypalLink: "https://www.paypal.com/ncp/payment/9S2MNXTV3EPSS",      // e.g. "https://www.paypal.com/ncp/payment/XXXXXXX"  or  "https://paypal.me/YourName/75"
  venmoUsername: "",   // e.g. "Astros-Volleyball"  (no @). Use a Venmo BUSINESS profile.
  cardLink: ""         // Stripe / Square payment link — handles credit card, Apple Pay & Google Pay
};
