/* Fills any element with data-c="key" using values from config.js */
(function () {
  var C = window.CAMP || {};
  var d = new Date(C.shirtDeadline + "T00:00:00");
  C.shirtDeadlinePretty = isNaN(d) ? "" : d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  C.checkMailInline = (C.checkMailTo || []).join(", ");
  C.contactEmailLink = C.contactEmail ? ' — <a href="mailto:' + C.contactEmail + '">' + C.contactEmail + "</a>" : "";

  document.querySelectorAll("[data-c]").forEach(function (el) {
    var k = el.getAttribute("data-c");
    if (C[k] === undefined) return;
    if (k === "contactEmailLink") el.innerHTML = C[k];
    else el.textContent = C[k];
  });
})();
