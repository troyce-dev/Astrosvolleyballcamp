# Astros Volleyball Camp website — setup guide

The site has two pages:
- **About** (`index.html`): camp details, what to bring, the 3 registration steps, the t-shirt offer, FAQ
- **Register** (`register.html`): a guided 6-step form (Camper → Parent → Emergency → Medical → Waiver & signature → Payment & review), with Next/Back buttons and a progress bar

Each registration goes into **your Google Sheet**. Signatures are saved as images in your Google Drive, and the sheet links to each one. You and the parent each get an email.

**Every year, edit only `config.js`:** dates, cost, t-shirt deadline, Apps Script URL, and payment links. If you change the cost, the check address, or the t-shirt deadline, also change the matching settings at the top of `google-apps-script/Code.gs`; those are used in the confirmation emails.

---

## Step 1: Create the Google Sheet (about 5 minutes)

1. Go to **sheets.google.com** and create a blank sheet named something like *Volleyball Camp 2027 Registrations*.
2. In the sheet, open **Extensions → Apps Script**.
3. Delete what's in the editor. Paste in the contents of `google-apps-script/Code.gs` and click 💾 **Save**.
4. In the function dropdown at the top, choose **`setup`** and click **▶ Run**.
5. Google asks for permission. Click **Review permissions**, choose your account, then **Allow**. If you see "Google hasn't verified this app," click **Advanced → Go to (project name)**. This is your own script, so it's safe.
6. The **Execution log** at the bottom of the editor prints two links: your **Registrations sheet** and your **Signatures folder**. Bookmark both.
7. Go back to the sheet. A red header row now sits on a **Registrations** tab.

### Where is my data?

Neither the sheet nor the folder exists until you do the steps above. They're created **in your own Google Drive**, so only you can open them.

| What | Where to find it |
|---|---|
| **Google Sheet** (all registrations, one row per camper) | The sheet you created in step 1, in **My Drive** at drive.google.com, under the name you gave it (for example *Volleyball Camp 2027 Registrations*). The **Registrations** tab holds the data. Every "New camp registration" email also links to it. |
| **Signatures folder** (one PNG image per waiver) | **My Drive → Volleyball Camp Signatures**, created automatically by `setup`. Each file is named *Last_First_RegID_signature.png*. The **Signature Image** column in the sheet links to each one. |

Use your **Pinkerton Google account** if you want the data in your school Drive, but see the warning in Step 2 first.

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

**First, check with Pinkerton's business office.** Many schools require camp money to go into a school account rather than a personal one. Checks are currently set to be made out to **Todd Royce** (`checkPayableTo` in `config.js`).

Each payment button only appears on the site once you paste a link into `config.js`. Leave any of them blank to hide it.

| Method | What you need | What to paste in `config.js` | Approx. fee on $75 |
|---|---|---|---|
| **PayPal** | A free **PayPal Business** account. Go to *Pay & Get Paid → PayPal buttons / Payment links*, create a **$75 "Volleyball Camp"** link, and turn on a "note to seller" or customer-info field. A PayPal.me link also works, with the amount on the end: `https://paypal.me/YourName/75`. | `paypalLink` | ~$3.10 |
| **Venmo** | A **Venmo business profile** (in the Venmo app: Me → switch profile → Create business profile). Venmo's rules don't allow taking business payments on a personal profile. | `venmoUsername` (no @) | ~$1.53 (1.9% + 10¢) |
| **Card + Apple Pay + Google Pay** | Apple Pay can't send money to you directly. It works through a payment processor. The easiest is a **Stripe Payment Link** (stripe.com → Payment Links → New → $75 product, and add a custom field for "Camper name"). **Square** (Online Checkout → Payment link) works too. Both show Apple Pay automatically on iPhone and Safari. | `cardLink` | ~$2.48 (2.9% + 30¢) |

Fees change, so check each provider's current pricing.

**Recommended:** For the fewest accounts, set up a **PayPal Business** payment link. On many phones, PayPal's checkout page also offers Venmo and credit/debit card. Add Stripe or Square if you want Apple Pay.

**Marking people paid:** payments don't update the sheet by themselves. When money arrives (PayPal, Venmo, or Stripe email, or a check in the mail), tick the **PAID?** checkbox on that camper's row. Each family gets a **Reg ID** (like `AVC-7KQ2M`), and the Venmo link fills it into the note so you can match payments.

**Checks:** the **Check Due By** column fills in automatically, 14 days after registration. To see unpaid families, sort or filter on **PAID?** and **Check Due By**.

---

## Step 5: Put the site online (GitHub Pages)

1. Go to the repository's **Settings → Pages**.
2. Set **Source** to **Deploy from a branch**, **Branch** to `main` and folder `/ (root)`, then click **Save**.
3. After a minute or two the site is live at **https://troyce-dev.github.io/Astrosvolleyballcamp/**.
4. Make sure **Enforce HTTPS** is checked on that same page.

To change a setting later, open `config.js` on GitHub, click the pencil icon, edit, and click **Commit changes**. The live site updates in a minute or two.

## Each new season

1. Edit `config.js`: `year`, `dates`, `shirtDeadline`, `cost`.
2. In the sheet, rename the **Registrations** tab (for example, "2027"). The script makes a fresh tab automatically.
3. Re-upload the site.

## Security & privacy

**What protects your data**
- **The Google Sheet is never public.** The web app can only *add* rows. It has no code that reads the sheet back out, so someone holding the web-app URL can't use it to see registrations. Only Google accounts you share the sheet with can open it.
- **Signatures** go into a private Drive folder that only you can open.
- **Encrypted in transit.** GitHub Pages and Google both use HTTPS.
- **The server re-checks everything.** Someone could tamper with the page in their own browser. So the script checks required fields, allowed values (grade, payment method), lengths and the signature itself. It ignores unexpected fields and decides the free-shirt status on its own.
- **Spreadsheet formula injection is blocked.** Text starting with `=`, `+`, `-` or `@` is stored as plain text, not run as a formula.
- **Spam and abuse protection:** a hidden bot trap, a limit of 60 registrations per hour, and names in emails are stripped of links so nobody can use your form to send phishing emails.
- **Nobody else can change the website.** The repository is public, so anyone can *view* the code, but only you can change it.

**What you need to do**
1. **Never share the sheet or the signature folder with "Anyone with the link."** Share only with specific coaches.
2. **Turn on 2-step verification** on your Google account and your GitHub account. These are the keys to everything.
3. **Never put passwords or API keys in `config.js`.** The repository is public. Payment links and your Venmo username are fine there, because they're meant to be public.
4. **Check payment amounts.** A person could edit the Venmo link in their own browser to send less. Fixed-price PayPal or Stripe links can't be changed this way. Tick **PAID?** only after you see the full $75.
5. **Expect the odd fake registration.** Anyone can submit the form, like any public sign-up form. They can't see or change other people's registrations, though. If you see a junk row, delete it.
6. After camp, think about deleting or archiving medical information you no longer need.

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
