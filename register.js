(function () {
  var C = window.CAMP;
  var form = document.getElementById("regForm");
  var today = new Date();

  /* ---------- T-shirt sizes + early-bird note ---------- */
  var shirtSel = document.getElementById("shirtSize");
  C.shirtSizes.forEach(function (s) { var o = document.createElement("option"); o.textContent = s; shirtSel.appendChild(o); });
  var deadline = new Date(C.shirtDeadline + "T00:00:00");
  var shirtEligible = today < deadline;
  var note = document.getElementById("shirtNote");
  var pretty = deadline.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  if (shirtEligible) {
    note.className = "shirt-note yes";
    note.textContent = "🎉 You're registering before " + pretty + " — your camper will receive a free camp t-shirt!";
  } else {
    note.className = "shirt-note no";
    note.textContent = "Free t-shirts were guaranteed for campers registered before " + pretty + ". Please still choose a size — we'll provide one if extras are available.";
  }

  /* ---------- Date ---------- */
  document.getElementById("sigDate").value = today.toLocaleDateString("en-US");

  /* ---------- Yes/No reveal ---------- */
  document.querySelectorAll("[data-reveal]").forEach(function (group) {
    var target = document.getElementById(group.getAttribute("data-reveal"));
    group.addEventListener("change", function (e) {
      target.classList.toggle("show", e.target.value === "Yes");
    });
  });

  /* ---------- Payment options ---------- */
  var methods = [];
  if (C.paypalLink) methods.push({ v: "PayPal", t: "PayPal", d: "Pay online with PayPal" });
  if (C.venmoUsername) methods.push({ v: "Venmo", t: "Venmo", d: "Pay @" + C.venmoUsername });
  if (C.cardLink) methods.push({ v: "Card / Apple Pay", t: "Card / Apple Pay", d: "Credit/debit card, Apple Pay, or Google Pay" });
  methods.push({ v: "Mail-in check", t: "Mail a check", d: "Must be received within " + C.checkDays + " days" });

  var payBox = document.getElementById("payOptions");
  methods.forEach(function (m) {
    var l = document.createElement("label");
    l.className = "pay-opt";
    l.innerHTML = '<input type="radio" name="payMethod" required value="' + m.v + '"><span><strong>' + m.t + "</strong><small>" + m.d + "</small></span>";
    payBox.appendChild(l);
  });
  document.getElementById("checkAddr").innerHTML = C.checkMailTo.join("<br>");
  payBox.addEventListener("change", function (e) {
    document.getElementById("checkInfo").classList.toggle("show", e.target.value === "Mail-in check");
  });

  /* ---------- Signature pad ---------- */
  var canvas = document.getElementById("sigPad");
  var box = document.getElementById("sigBox");
  var ctx = canvas.getContext("2d");
  var drawing = false, hasInk = false, last = null;

  function sizeCanvas() {
    var ratio = Math.max(window.devicePixelRatio || 1, 1);
    var saved = hasInk ? canvas.toDataURL() : null;
    canvas.width = canvas.offsetWidth * ratio;
    canvas.height = canvas.offsetHeight * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.lineWidth = 2.6; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#10224a";
    if (saved) { var img = new Image(); img.onload = function () { ctx.drawImage(img, 0, 0, canvas.offsetWidth, canvas.offsetHeight); }; img.src = saved; }
  }
  function pos(e) { var r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  canvas.addEventListener("pointerdown", function (e) {
    drawing = true; last = pos(e); canvas.setPointerCapture(e.pointerId);
    ctx.beginPath(); ctx.arc(last.x, last.y, 1.2, 0, Math.PI * 2); ctx.fillStyle = ctx.strokeStyle; ctx.fill();
    if (!hasInk) { hasInk = true; document.getElementById("sigHint").style.display = "none"; box.classList.remove("invalid"); }
  });
  canvas.addEventListener("pointermove", function (e) {
    if (!drawing) return;
    var p = pos(e);
    ctx.beginPath(); ctx.moveTo(last.x, last.y);
    ctx.quadraticCurveTo(last.x, last.y, (last.x + p.x) / 2, (last.y + p.y) / 2);
    ctx.lineTo(p.x, p.y); ctx.stroke();
    last = p;
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) { canvas.addEventListener(ev, function () { drawing = false; }); });
  document.getElementById("sigClear").addEventListener("click", function () {
    ctx.clearRect(0, 0, canvas.width, canvas.height); hasInk = false; document.getElementById("sigHint").style.display = "";
  });
  window.addEventListener("resize", sizeCanvas);
  sizeCanvas();

  function signaturePNG() {
    // white background, scaled down to keep the file small
    var out = document.createElement("canvas");
    out.width = 600; out.height = Math.round(600 * canvas.height / canvas.width);
    var o = out.getContext("2d");
    o.fillStyle = "#fff"; o.fillRect(0, 0, out.width, out.height);
    o.drawImage(canvas, 0, 0, out.width, out.height);
    return out.toDataURL("image/png");
  }

  /* ---------- Validation ---------- */
  function validate() {
    var problems = [];
    form.querySelectorAll(".invalid").forEach(function (el) { el.classList.remove("invalid"); });
    form.querySelectorAll("input[required], select[required], textarea[required]").forEach(function (el) {
      if (el.type === "radio") {
        if (!form.querySelector('input[name="' + el.name + '"]:checked')) {
          if (problems.indexOf(el.name) < 0) problems.push(el.name);
          el.closest(".yn, .pay-options").querySelectorAll("label").forEach(function (l) { l.style.borderColor = "#e11b22"; });
        }
      } else if (el.type === "checkbox") {
        if (!el.checked) { problems.push(el.name); el.parentElement.style.color = "#a8121a"; }
        else el.parentElement.style.color = "";
      } else if (!el.value.trim() || (el.type === "email" && !/^\S+@\S+\.\S+$/.test(el.value))) {
        el.classList.add("invalid"); problems.push(el.name);
      }
    });
    form.querySelectorAll("[data-req-if]").forEach(function (el) {
      var yes = form.querySelector('input[name="' + el.getAttribute("data-req-if") + '"]:checked');
      if (yes && yes.value === "Yes" && !el.value.trim()) { el.classList.add("invalid"); problems.push(el.name); }
    });
    if (!hasInk) { box.classList.add("invalid"); problems.push("signature"); }
    return problems;
  }
  form.addEventListener("change", function (e) {
    if (e.target.type === "radio") e.target.closest(".yn, .pay-options") && e.target.closest(".yn, .pay-options").querySelectorAll("label").forEach(function (l) { l.style.borderColor = ""; });
    if (e.target.type === "checkbox") e.target.parentElement.style.color = "";
    e.target.classList && e.target.classList.remove("invalid");
  });

  /* ---------- Submit ---------- */
  function regId() {
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", s = "";
    for (var i = 0; i < 5; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return "AVC-" + s;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var errBox = document.getElementById("errors");
    var problems = validate();
    if (problems.length) {
      errBox.textContent = "Please complete the highlighted items" + (problems.indexOf("signature") >= 0 ? ", including the parent signature" : "") + ".";
      errBox.classList.add("show");
      var first = form.querySelector(".invalid, .sig-box.invalid") || errBox;
      first.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    errBox.classList.remove("show");
    if (form.website.value) return; // spam bot

    var data = {};
    new FormData(form).forEach(function (v, k) { data[k] = v; });
    delete data.website;
    data.regId = regId();
    data.shirtEligible = shirtEligible ? "Yes" : "No";
    data.signature = signaturePNG();
    data.submittedLocal = new Date().toLocaleString("en-US");
    if (!data.epipen) data.epipen = "";

    var btn = document.getElementById("submitBtn");
    btn.disabled = true; btn.textContent = "Submitting…";

    var send = C.scriptUrl
      ? fetch(C.scriptUrl, { method: "POST", body: JSON.stringify(data) })
          .then(function (r) { return r.json(); })
          .then(function (res) { if (!res.ok) throw new Error(res.error || "Server error"); return res; })
      : Promise.resolve({ ok: true, demo: true });

    send.then(function (res) { showConfirmation(data, res); })
      .catch(function (err) {
        btn.disabled = false; btn.textContent = "Submit Registration";
        errBox.textContent = "Sorry — something went wrong sending your registration (" + err.message + "). Please try again, or contact the camp director.";
        errBox.classList.add("show"); errBox.scrollIntoView({ behavior: "smooth", block: "center" });
      });
  });

  function showConfirmation(d, res) {
    form.style.display = "none";
    document.getElementById("steps").style.display = "none";
    var due = new Date(); due.setDate(due.getDate() + C.checkDays);
    var dueStr = due.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
    var camper = d.camperFirst + " " + d.camperLast;
    var memo = "Volleyball Camp - " + camper + " (" + d.regId + ")";

    document.getElementById("confirmMsg").innerHTML =
      "Thank you! <strong>" + esc(camper) + "</strong> is registered for the " + esc(C.campName) + ". " +
      "A copy has been sent to <strong>" + esc(d.p1Email) + "</strong>. Your registration ID is <strong>" + d.regId + "</strong>." +
      (res.demo ? '<br><em style="color:#a8121a">(Preview mode — no Google Sheet is connected yet, so this was not saved.)</em>' : "");

    var pay = document.getElementById("confirmPay");
    var m = d.payMethod;
    if (m === "Mail-in check") {
      pay.innerHTML = '<div class="check-box" style="text-align:left;max-width:520px;margin:1rem auto">' +
        "<strong>Next step: mail your $" + C.cost + " check</strong><br>Payable to <strong>" + esc(C.checkPayableTo) + "</strong> — memo: <em>" + esc(camper) + "</em><address>" + C.checkMailTo.join("<br>") + "</address>" +
        '<strong style="color:#a8121a">Your check must be received by ' + dueStr + " to hold your spot.</strong></div>";
    } else {
      var btns = [];
      if (m === "PayPal" && C.paypalLink) btns.push('<a class="pay-btn paypal" target="_blank" rel="noopener" href="' + C.paypalLink + '">Pay $' + C.cost + " with PayPal</a>");
      if (m === "Venmo" && C.venmoUsername) btns.push('<a class="pay-btn venmo" target="_blank" rel="noopener" href="https://venmo.com/' + encodeURIComponent(C.venmoUsername) + "?txn=pay&amount=" + C.cost + "&note=" + encodeURIComponent(memo) + '">Pay $' + C.cost + " with Venmo</a>");
      if (m === "Card / Apple Pay" && C.cardLink) btns.push('<a class="pay-btn card" target="_blank" rel="noopener" href="' + C.cardLink + '">Pay $' + C.cost + " — Card / Apple Pay</a>");
      pay.innerHTML = "<p><strong>Next step: complete your $" + C.cost + " payment.</strong> Please include <em>" + esc(camper) + "</em> in the payment note.</p>" +
        '<div class="pay-buttons">' + btns.join("") + "</div>" +
        '<p style="font-size:.9rem;color:#555">Prefer to pay by check instead? Mail it to ' + esc(C.checkMailTo.join(", ")) + " — it must arrive by " + dueStr + ".</p>";
    }

    var rows = [["Camper", camper], ["Grade entering", d.grade], ["T-shirt size", d.shirtSize + (d.shirtEligible === "Yes" ? " (free shirt ✔)" : "")],
      ["Parent", d.p1Name], ["Emergency contact", d.ec1Name + " · " + d.ec1Phone], ["Payment", m], ["Waiver signed", d.sigName + " · " + d.sigDate]];
    document.getElementById("confirmTable").innerHTML = rows.map(function (r) { return "<tr><td>" + r[0] + "</td><td>" + esc(r[1]) + "</td></tr>"; }).join("");
    document.getElementById("confirm").classList.add("show");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
})();
