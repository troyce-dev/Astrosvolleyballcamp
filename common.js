/* Fills any element with data-c="key" using values from config.js */
(function () {
  var C = window.CAMP || {};
  var d = new Date(C.shirtDeadline + "T00:00:00");
  C.shirtDeadlinePretty = isNaN(d) ? "" : d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  C.checkSavings = (C.onlineCost || 0) - (C.cost || 0);
  C.checkMailInline = (C.checkMailTo || []).join(", ");
  C.gradesLower = (C.grades || "").replace(/^Girls/, "girls");

  document.querySelectorAll("[data-c]").forEach(function (el) {
    var k = el.getAttribute("data-c");
    if (k === "contactEmailLink") {
      if (C.contactEmail) {
        el.appendChild(document.createTextNode(" at "));
        var a = document.createElement("a");
        a.href = "mailto:" + C.contactEmail;
        a.textContent = C.contactEmail;
        el.appendChild(a);
      }
      return;
    }
    if (C[k] !== undefined) el.textContent = C[k];
  });
})();
