(function () {
  var C = window.CAMP;
  var form = document.getElementById("regForm");
  var steps = Array.prototype.slice.call(form.querySelectorAll(".step"));
  var TOTAL = steps.length;
  var current = 1, furthest = 1, dirty = false, submitted = false;
  var today = new Date();

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function val(name) { var el = form.querySelector('[name="' + name + '"]:checked') || form.querySelector('[name="' + name + '"]:not([type=radio])'); return el ? el.value.trim() : ""; }

  /* ---------- T-shirt sizes + early-bird note ---------- */
  var shirtSel = document.getElementById("shirtSize");
  C.shirtSizes.forEach(function (s) { var o = document.createElement("option"); o.textContent = s; shirtSel.appendChild(o); });
  var deadline = new Date(C.shirtDeadline + "T00:00:00");
  var shirtEligible = today < deadline;
  var pretty = deadline.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  var note = document.getElementById("shirtNote");
  note.className = "shirt-note " + (shirtEligible ? "yes" : "no");
  note.textContent = shirtEligible
    ? "✓ You're registering before " + pretty + ", so your camper gets a free camp t-shirt."
    : "Free t-shirts were for campers registered before " + pretty + ". Please still pick a size. We'll give one out if we have extras.";

  document.getElementById("sigDate").value = today.toLocaleDateString("en-US");

  /* ---------- Eligibility gate: must plan to attend Pinkerton ---------- */
  var eligible = null;
  document.getElementById("eligYN").addEventListener("change", function (e) {
    eligible = e.target.value === "Yes";
    document.getElementById("ineligMsg").classList.toggle("show", !eligible);
    document.getElementById("camperFields").classList.toggle("show", eligible);
    nextBtn.style.display = eligible ? "" : "none";
    errBox.classList.remove("show");
    steps[0].querySelectorAll(".invalid").forEach(function (el) { el.classList.remove("invalid"); });
    progressItems.forEach(function (li, i) { if (i > 0 && !eligible) li.classList.remove("done"); });
    if (!eligible) furthest = 1;
  });

  /* ---------- Yes/No reveal ---------- */
  document.querySelectorAll("[data-reveal]").forEach(function (group) {
    var target = document.getElementById(group.getAttribute("data-reveal"));
    group.addEventListener("change", function (e) { target.classList.toggle("show", e.target.value === "Yes"); });
  });

  /* ---------- Payment options ---------- */
  var methods = [];
  if (C.paypalLink) methods.push({ v: "PayPal", t: "PayPal or card: $" + C.onlineCost, d: "PayPal, or debit/credit card through PayPal" });
  if (C.venmoUsername) methods.push({ v: "Venmo", t: "Venmo: $" + C.onlineCost, d: "Pay @" + C.venmoUsername });
  if (C.cardLink) methods.push({ v: "Card / Apple Pay", t: "Card or Apple Pay: $" + C.onlineCost, d: "Credit/debit card, Apple Pay or Google Pay" });
  methods.push({ v: "Mail-in check", t: "Mail a check: $" + C.cost, d: "Must be received within " + C.checkDays + " days" });
  var payBox = document.getElementById("payOptions");
  methods.forEach(function (m) {
    var l = document.createElement("label");
    l.className = "pay-opt";
    l.innerHTML = '<input type="radio" name="payMethod" required value="' + esc(m.v) + '"><span><strong>' + esc(m.t) + "</strong><small>" + esc(m.d) + "</small></span>";
    payBox.appendChild(l);
  });
  var addr = document.getElementById("checkAddr");
  C.checkMailTo.forEach(function (line, i) { if (i) addr.appendChild(document.createElement("br")); addr.appendChild(document.createTextNode(line)); });
  payBox.addEventListener("change", function (e) {
    document.getElementById("checkInfo").classList.toggle("show", e.target.value === "Mail-in check");
    payBox.classList.remove("invalid");
  });

  /* ---------- Signature pad ---------- */
  var canvas = document.getElementById("sigPad"), box = document.getElementById("sigBox"), ctx = canvas.getContext("2d");
  var drawing = false, hasInk = false, last = null, sized = false;
  function sizeCanvas() {
    if (!canvas.offsetWidth) return;
    var ratio = Math.max(window.devicePixelRatio || 1, 1);
    var saved = hasInk ? canvas.toDataURL() : null;
    canvas.width = canvas.offsetWidth * ratio; canvas.height = canvas.offsetHeight * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.lineWidth = 2.6; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = ctx.fillStyle = "#10224a";
    if (saved) { var img = new Image(); img.onload = function () { ctx.drawImage(img, 0, 0, canvas.offsetWidth, canvas.offsetHeight); }; img.src = saved; }
    sized = true;
  }
  function pos(e) { var r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  canvas.addEventListener("pointerdown", function (e) {
    e.preventDefault(); drawing = true; last = pos(e); canvas.setPointerCapture(e.pointerId);
    ctx.beginPath(); ctx.arc(last.x, last.y, 1.2, 0, Math.PI * 2); ctx.fill();
    if (!hasInk) { hasInk = true; dirty = true; document.getElementById("sigHint").style.display = "none"; box.classList.remove("invalid"); box.classList.add("signed"); clearErrIfFixed(); }
  });
  canvas.addEventListener("pointermove", function (e) {
    if (!drawing) return;
    var p = pos(e);
    ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    last = p;
  });
  ["pointerup", "pointercancel"].forEach(function (ev) { canvas.addEventListener(ev, function () { drawing = false; }); });
  document.getElementById("sigClear").addEventListener("click", function () {
    ctx.clearRect(0, 0, canvas.width, canvas.height); hasInk = false;
    document.getElementById("sigHint").style.display = ""; box.classList.remove("signed");
  });
  window.addEventListener("resize", function () { if (current === 5) sizeCanvas(); });

  function signaturePNG() {
    var out = document.createElement("canvas");
    out.width = 600; out.height = Math.round(600 * canvas.height / canvas.width);
    var o = out.getContext("2d");
    o.fillStyle = "#fff"; o.fillRect(0, 0, out.width, out.height);
    o.drawImage(canvas, 0, 0, out.width, out.height);
    return out.toDataURL("image/png");
  }

  /* ---------- Step navigation ---------- */
  var backBtn = document.getElementById("backBtn"), nextBtn = document.getElementById("nextBtn"), submitBtn = document.getElementById("submitBtn");
  var progressItems = document.querySelectorAll("#progress li");
  var errBox = document.getElementById("errors");

  function show(n, focus) {
    current = n; furthest = Math.max(furthest, n);
    steps.forEach(function (s) { s.classList.toggle("active", +s.getAttribute("data-step") === n); });
    progressItems.forEach(function (li, i) {
      li.classList.toggle("current", i + 1 === n);
      li.classList.toggle("done", i + 1 < furthest || (i + 1 < n));
    });
    document.getElementById("bar").style.width = ((n - 1) / (TOTAL - 1) * 100) + "%";
    document.getElementById("mobileLabel").textContent = "Step " + n + " of " + TOTAL + ": " + steps[n - 1].getAttribute("data-title");
    backBtn.style.visibility = n === 1 ? "hidden" : "visible";
    nextBtn.style.display = n === TOTAL ? "none" : "";
    submitBtn.style.display = n === TOTAL ? "" : "none";
    errBox.classList.remove("show");
    if (n === 5 && !sized) sizeCanvas();
    if (n === TOTAL) buildReview();
    if (focus !== false) {
      document.getElementById("progress").scrollIntoView({ behavior: "smooth", block: "start" });
      var first = steps[n - 1].querySelector("input:not([type=hidden]):not([readonly]), select, textarea");
      if (first && window.matchMedia("(pointer: fine)").matches) setTimeout(function () { first.focus({ preventScroll: true }); }, 350);
    }
  }

  nextBtn.addEventListener("click", function () { if (validateStep(current)) show(current + 1); });
  backBtn.addEventListener("click", function () { show(current - 1); });
  progressItems.forEach(function (li, i) {
    li.querySelector("button").addEventListener("click", function () {
      var target = i + 1;
      if (target === current) return;
      if (target < current) return show(target);
      if (target <= furthest) {             // jumping forward: make sure steps in between are complete
        for (var s = current; s < target; s++) if (!validateStep(s)) { if (s !== current) show(s, false); validateStep(s); return; }
        show(target);
      }
    });
  });
  form.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && e.target.tagName === "INPUT" && current < TOTAL) { e.preventDefault(); nextBtn.click(); }
  });

  /* ---------- Validation ---------- */
  function setErr(el, on) {
    var host = el.type === "radio" ? el.closest(".yn, .pay-options, .choice-row") : el.type === "checkbox" ? el.closest(".agree") : el;
    if (host) host.classList.toggle("invalid", on);
  }
  function validateStep(n) {
    var step = steps[n - 1], bad = [];
    if (n === 1 && eligible === false) {
      errBox.textContent = "This camp is only for students planning to attend Pinkerton Academy.";
      errBox.classList.add("show");
      return false;
    }
    step.querySelectorAll("input[required], select[required], textarea[required]").forEach(function (el) {
      var ok;
      if (el.type === "radio") ok = !!step.querySelector('input[name="' + el.name + '"]:checked');
      else if (el.type === "checkbox") ok = el.checked;
      else if (el.type === "email") ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(el.value.trim());
      else if (el.type === "tel") ok = el.value.replace(/\D/g, "").length >= 10;
      else ok = !!el.value.trim();
      setErr(el, !ok);
      if (!ok) bad.push(el);
    });
    step.querySelectorAll("[data-req-if]").forEach(function (el) {
      var need = val(el.getAttribute("data-req-if")) === "Yes";
      var ok = !need || !!el.value.trim();
      setErr(el, !ok); if (!ok) bad.push(el);
    });
    if (n === 1) {
      var dob = form.dob.value ? new Date(form.dob.value) : null;
      if (dob && (dob > today || today.getFullYear() - dob.getFullYear() > 20)) { setErr(form.dob, true); bad.push(form.dob); }
    }
    var noSig = n === 5 && !hasInk;
    if (noSig) box.classList.add("invalid");

    if (bad.length || noSig) {
      var msg = "Please fix the highlighted fields before continuing.";
      if (bad.some(function (el) { return el.type === "tel"; })) msg = "Please check the highlighted fields. Phone numbers need 10 digits.";
      if (noSig && !bad.length) msg = "Please sign in the signature box.";
      errBox.textContent = msg; errBox.classList.add("show");
      var first = bad[0] ? (bad[0].type === "radio" || bad[0].type === "checkbox" ? bad[0].closest(".q, .agree, .pay-options") : bad[0]) : box;
      (first || errBox).scrollIntoView({ behavior: "smooth", block: "center" });
      if (bad[0] && bad[0].focus && bad[0].type !== "radio") setTimeout(function () { bad[0].focus({ preventScroll: true }); }, 300);
      return false;
    }
    errBox.classList.remove("show");
    return true;
  }
  form.addEventListener("input", function (e) { dirty = true; setErr(e.target, false); });
  form.addEventListener("change", function (e) { dirty = true; setErr(e.target, false); clearErrIfFixed(); });
  form.addEventListener("input", clearErrIfFixed);
  function clearErrIfFixed() {
    if (errBox.classList.contains("show") && !steps[current - 1].querySelector(".invalid")) errBox.classList.remove("show");
  }

  /* ---------- Review ---------- */
  function buildReview() {
    var flags = [];
    if (val("hasAllergies") === "Yes") flags.push("Allergies");
    if (val("hasMeds") === "Yes") flags.push("Medications");
    if (val("hasConditions") === "Yes") flags.push("Conditions");
    if (val("hasInjuries") === "Yes") flags.push("Injuries");
    var rows = [
      ["Camper", val("camperFirst") + " " + val("camperLast") + " · Grade " + val("grade"), 1],
      ["T-shirt", val("shirtSize") + (shirtEligible ? " (free shirt)" : ""), 1],
      ["Parent", val("p1Name") + " · " + val("p1Phone"), 2],
      ["Email", val("p1Email"), 2],
      ["Emergency", val("ec1Name") + " · " + val("ec1Phone"), 3],
      ["Medical", flags.length ? flags.join(", ") : "Nothing reported", 4],
      ["Waiver", "Signed by " + val("sigName"), 5]
    ];
    document.getElementById("review").innerHTML = '<h3>Review your registration</h3><dl>' + rows.map(function (r) {
      return "<dt>" + r[0] + "</dt><dd>" + esc(r[1]) + ' · <button type="button" class="linkbtn" data-edit="' + r[2] + '">Edit</button></dd>';
    }).join("") + "</dl>";
  }
  document.getElementById("review").addEventListener("click", function (e) {
    var n = e.target.getAttribute && e.target.getAttribute("data-edit");
    if (n) show(+n);
  });

  /* ---------- Submit ---------- */
  function regId() {
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", s = "", rnd = new Uint32Array(5);
    (window.crypto || window.msCrypto).getRandomValues(rnd);
    for (var i = 0; i < 5; i++) s += chars[rnd[i] % chars.length];
    return "AVC-" + s;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (current !== TOTAL) return nextBtn.click();
    for (var s = 1; s <= TOTAL; s++) if (!validateStep(s)) { if (s !== current) { show(s); validateStep(s); } return; }
    if (form.website.value) return; // spam bot

    var data = {};
    new FormData(form).forEach(function (v, k) { data[k] = typeof v === "string" ? v.trim() : v; });
    delete data.website;
    data.regId = regId();
    data.signature = signaturePNG();
    data.epipen = data.epipen || "";

    submitBtn.disabled = true; submitBtn.textContent = "Submitting…"; backBtn.disabled = true;

    var send = C.scriptUrl
      ? fetch(C.scriptUrl, { method: "POST", body: JSON.stringify(data), redirect: "follow" })
          .then(function (r) { return r.json(); })
          .then(function (res) { if (!res.ok) { var er = new Error(res.error || "Server error"); er.fromServer = true; throw er; } return res; })
      : Promise.resolve({ ok: true, demo: true });

    send.then(function (res) { submitted = true; afterSubmit(data, res); })
      .catch(function (err) {
        submitBtn.disabled = false; submitBtn.textContent = "Submit Registration"; backBtn.disabled = false;
        errBox.textContent = err.fromServer
          ? "Sorry, your registration couldn't be saved: " + err.message + ". Please check your answers and try again. If it keeps happening, contact the camp director" + (C.contactEmail ? " at " + C.contactEmail : "") + "."
          : "Sorry, we couldn't reach the registration system. Please check your internet connection and try again. If it keeps happening, contact the camp director" + (C.contactEmail ? " at " + C.contactEmail : "") + ".";
        errBox.classList.add("show"); errBox.scrollIntoView({ behavior: "smooth", block: "center" });
      });
  });

  var awaitingPayment = false;
  window.addEventListener("beforeunload", function (e) {
    if ((dirty && !submitted) || awaitingPayment) { e.preventDefault(); e.returnValue = ""; }
  });

  /* Online payers see a "pay now" screen first; the confirmation appears after they
     click through to PayPal (or Venmo/card) and come back to this tab. */
  function afterSubmit(d, res) {
    form.style.display = "none";
    document.getElementById("progress").style.display = "none";
    if (d.payMethod === "Mail-in check") return showConfirmation(d, res);

    var camper = d.camperFirst + " " + d.camperLast;
    var memo = "Volleyball Camp - " + camper + " (" + d.regId + ")";
    var m = d.payMethod, href = "", label = "", cls = "", site = "";
    if (m === "PayPal") { href = C.paypalLink; label = "Pay $" + C.onlineCost + " with PayPal"; cls = "paypal"; site = "PayPal"; }
    if (m === "Venmo") { href = "https://venmo.com/" + encodeURIComponent(C.venmoUsername) + "?txn=pay&amount=" + C.onlineCost + "&note=" + encodeURIComponent(memo); label = "Pay $" + C.onlineCost + " with Venmo"; cls = "venmo"; site = "Venmo"; }
    if (m === "Card / Apple Pay") { href = C.cardLink; label = "Pay $" + C.onlineCost + " by card or Apple Pay"; cls = "card"; site = "the payment page"; }

    document.getElementById("payStepTitle").textContent = "Pay $" + C.onlineCost + " to finish registering";
    document.getElementById("payStepMsg").innerHTML = "We've received <strong>" + esc(camper) + "</strong>'s registration. " +
      "To finish, pay the <strong>$" + C.onlineCost + "</strong> camp fee" + (site === "PayPal" ? " with PayPal or a debit/credit card" : "") + "." +
      (res.demo ? '<br><em style="color:#a50f16">Preview mode: no Google Sheet is connected yet, so this registration was not saved.</em>' : "");
    document.getElementById("payStepHint").textContent = (site === "the payment page" ? "The payment page" : site) +
      " opens in a new tab. When you've finished paying, come back to this tab to see your confirmation.";
    document.getElementById("payStepHelp").textContent = "Having trouble paying? Contact the camp director" + (C.contactEmail ? " at " + C.contactEmail : "") + " and mention registration ID " + d.regId + ".";

    var a = document.createElement("a");
    a.className = "pay-btn " + cls; a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = label;
    var holder = document.getElementById("payStepBtn"); holder.innerHTML = ""; holder.appendChild(a);

    var clickedAt = 0, done = false;
    awaitingPayment = true;
    function finish() {
      if (done) return; done = true; awaitingPayment = false;
      document.removeEventListener("visibilitychange", onBack); window.removeEventListener("focus", onBack);
      document.getElementById("payStep").classList.remove("show");
      showConfirmation(d, res);
    }
    function onBack() {
      if (clickedAt && document.visibilityState === "visible" && Date.now() - clickedAt > 2500) finish();
    }
    a.addEventListener("click", function () {
      clickedAt = Date.now(); awaitingPayment = false;
      document.getElementById("payReturn").classList.add("show");
    });
    document.addEventListener("visibilitychange", onBack);
    window.addEventListener("focus", onBack);
    document.getElementById("paidBtn").addEventListener("click", finish);

    var ps = document.getElementById("payStep");
    ps.classList.add("show");
    window.scrollTo({ top: 0, behavior: "smooth" });
    ps.focus({ preventScroll: true });
  }

  function showConfirmation(d, res) {
    form.style.display = "none";
    document.getElementById("progress").style.display = "none";
    var due = new Date(); due.setDate(due.getDate() + C.checkDays);
    var dueStr = due.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
    var camper = d.camperFirst + " " + d.camperLast;
    var memo = "Volleyball Camp - " + camper + " (" + d.regId + ")";

    document.getElementById("confirmMsg").innerHTML =
      "Thank you! <strong>" + esc(camper) + "</strong> is registered for the " + esc(C.campName) + ". " +
      "We sent a confirmation email to <strong>" + esc(d.p1Email) + "</strong>.<br>Your registration ID is <strong>" + esc(d.regId) + "</strong>." +
      (res.demo ? '<br><em style="color:#a50f16">Preview mode: no Google Sheet is connected yet, so this registration was not saved.</em>' : "");

    var pay = document.getElementById("confirmPay"), m = d.payMethod;
    var checkHtml = "Payable to <strong>" + esc(C.checkPayableTo) + "</strong>. Write <em>" + esc(camper) + "</em> on the memo line.<address>" + C.checkMailTo.map(esc).join("<br>") + "</address>";
    if (m === "Mail-in check") {
      pay.innerHTML = '<div class="check-box" style="text-align:left;max-width:520px;margin:1rem auto"><strong>Next step: mail your $' + C.cost + " check</strong><br>" + checkHtml +
        '<span class="due">Your check must be received by ' + esc(dueStr) + " to hold your spot.</span></div>";
    } else {
      var btn = "";
      if (m === "PayPal") btn = '<a class="pay-btn paypal" target="_blank" rel="noopener noreferrer" href="' + esc(C.paypalLink) + '">Pay $' + C.onlineCost + " with PayPal</a>";
      if (m === "Venmo") btn = '<a class="pay-btn venmo" target="_blank" rel="noopener noreferrer" href="https://venmo.com/' + encodeURIComponent(C.venmoUsername) + "?txn=pay&amount=" + C.onlineCost + "&note=" + encodeURIComponent(memo) + '">Pay $' + C.onlineCost + " with Venmo</a>";
      if (m === "Card / Apple Pay") btn = '<a class="pay-btn card" target="_blank" rel="noopener noreferrer" href="' + esc(C.cardLink) + '">Pay $' + C.onlineCost + " by card or Apple Pay</a>";
      pay.innerHTML = '<div class="check-box" style="text-align:left;max-width:520px;margin:1rem auto;background:var(--ok-soft);border-color:#bfe3ca">' +
        "<strong>Thank you for paying online.</strong> " + (m === "PayPal" ? "PayPal will email you a receipt. " : "") +
        "If your payment didn't go through, you can still pay here:" +
        '<div class="pay-buttons" style="justify-content:flex-start;margin:.7rem 0 0">' + btn + "</div></div>";
    }

    var rows = [["Camper", camper], ["Grade entering", d.grade], ["T-shirt size", d.shirtSize + (shirtEligible ? " (free shirt)" : "")],
      ["Parent", d.p1Name], ["Emergency contact", d.ec1Name + " · " + d.ec1Phone], ["Payment", m === "Mail-in check" ? "Check, $" + C.cost : m + ", $" + C.onlineCost], ["Waiver signed", d.sigName + " · " + d.sigDate]];
    document.getElementById("confirmTable").innerHTML = rows.map(function (r) { return "<tr><td>" + r[0] + "</td><td>" + esc(r[1]) + "</td></tr>"; }).join("");
    var c = document.getElementById("confirm");
    c.classList.add("show");
    window.scrollTo({ top: 0, behavior: "smooth" });
    c.focus({ preventScroll: true });
  }
  document.getElementById("printBtn").addEventListener("click", function () { window.print(); });

  show(1, false);
})();
