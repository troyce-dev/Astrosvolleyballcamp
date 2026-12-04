# Astros Volleyball Camp website — setup guide

The site has two pages:
- **About** (`index.html`): camp details, what to bring, the t-shirt offer, FAQ
- **Register** (`register.html`): camper info, parents, emergency contacts, medical, waiver with an electronic signature, and payment choice

Each registration goes into **your Google Sheet**. Signatures are saved as images in your Google Drive, and the sheet links to each one. You and the parent each get an email.

**Every year, edit only `config.js`:** dates, cost, t-shirt deadline, Apps Script URL, and payment links.

---

## Step 1: Create the Google Sheet (about 5 minutes)

1. Go to **sheets.google.com** and create a blank sheet named something like *Volleyball Camp 2027 Registrations*.
2. In the sheet, open **Extensions → Apps Script**.
3. Delete what's in the editor. Paste in the contents of `google-apps-script/Code.gs` and click 💾 **Save**.
4. In the function dropdown at the top, choose **`setup`** and click **▶ Run**.
5. Google asks for permission. Click **Review permissions**, choose your account, then **Allow**. If you see "Google hasn't verified this app," click **Advanced → Go to (project name)**. This is your own script, so it's safe.
6. Go back to the sheet. A red header row now sits on a **Registrations** tab.

## Step 2: Publish the script as a web app

1. In Apps Script, click **Deploy → New deployment**.
2. Click the ⚙️ gear and choose **Web app**.
3. Set **Execute as: Me** and **Who has access: Anyone**.
4. Click **Deploy** and copy the **Web app URL**. It ends in `/exec`.

> ⚠️ **School Google accounts:** Pinkerton's Google Workspace might not offer **"Anyone"** (only "Anyone in Pinkerton Academy"). If so, parents outside the school can't submit. You have two options. You can ask IT to allow it for this script. Or you can do Steps 1–2 with a separate Google account just for camp, and share the sheet with your school account.

## Step 3: Connect the website

Open `config.js` and paste the URL:

```js
scriptUrl: "https://script.google.com/macros/s/XXXXXXXX/exec",
```

While `scriptUrl` is empty, the form runs in **preview mode**. It works, but saves nothing.

**Test it:** submit one fake registration. A new row should appear in the sheet, with a "View signature" link and a red-highlighted cell for any medical "Yes."

> If you change `Code.gs` later, use **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**. That keeps the same URL.

---

## Step 4: Online payments (PayPal, Venmo, Apple Pay)

**First, check with Pinkerton's business office.** Many schools require camp money to go into a school account rather than a personal one. Ask whose name the accounts should be in, and who checks should be made out to. Update `checkPayableTo` in `config.js` to match.

Each payment button only appears on the site once you paste a link into `config.js`. Leave any of them blank to hide it.

| Method | What you need | What to paste in `config.js` | Approx. fee on $40 |
|---|---|---|---|
| **PayPal** | A free **PayPal Business** account. Go to *Pay & Get Paid → PayPal buttons / Payment links*, create a **$40 "Volleyball Camp"** link, and turn on a "note to seller" or customer-info field. A PayPal.me link also works, with the amount on the end: `https://paypal.me/YourName/40`. | `paypalLink` | ~$1.90 |
| **Venmo** | A **Venmo business profile** (in the Venmo app: Me → switch profile → Create business profile). Venmo's rules don't allow taking business payments on a personal profile. | `venmoUsername` (no @) | ~$0.86 (1.9% + 10¢) |
| **Card + Apple Pay + Google Pay** | Apple Pay can't send money to you directly. It works through a payment processor. The easiest is a **Stripe Payment Link** (stripe.com → Payment Links → New → $40 product, and add a custom field for "Camper name"). **Square** (Online Checkout → Payment link) works too. Both show Apple Pay automatically on iPhone and Safari. | `cardLink` | ~$1.46 (2.9% + 30¢) |

Fees change, so check each provider's current pricing.

**Recommended:** For the fewest accounts, set up a **PayPal Business** payment link. On many phones, PayPal's checkout page also offers Venmo and credit/debit card. Add Stripe or Square if you want Apple Pay.

**Marking people paid:** payments don't update the sheet by themselves. When money arrives (PayPal, Venmo, or Stripe email, or a check in the mail), tick the **PAID?** checkbox on that camper's row. Each family gets a **Reg ID** (like `AVC-7KQ2M`), and the Venmo link fills it into the note so you can match payments.

**Checks:** the **Check Due By** column fills in automatically, 14 days after registration. To see unpaid families, sort or filter on **PAID?** and **Check Due By**.

---

## Step 5: Put the site online

The website is just the files in this folder. Free options:

- **Netlify Drop** (easiest): go to **app.netlify.com/drop** and drag in the whole `vball-camp` folder. You get a link right away. A free account lets you update it later.
- **GitHub Pages**: upload the folder to a GitHub repository and turn on Pages.
- **Pinkerton's web team** may be able to host it on the school site.

## Each new season

1. Edit `config.js`: `year`, `dates`, `shirtDeadline`, `cost`.
2. In the sheet, rename the **Registrations** tab (for example, "2027"). The script makes a fresh tab automatically.
3. Re-upload the site.

## Privacy note

The sheet and the signature folder hold medical information about minors. Keep both **private**. Share them only with coaches who need them, and don't use "anyone with the link" sharing.

## Files

```
index.html        About page
register.html     Registration form + waiver + signature + payment
config.js         ← all the settings you edit
styles.css        Look & colors
register.js       Form logic, signature pad, payment buttons
common.js         Fills in settings on the pages
images/           Astros logo + volleyball graphic
google-apps-script/Code.gs   Paste into your Google Sheet (Step 1)
```
