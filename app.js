/* Harrison Carter Group - Smoke & Carbon Monoxide Alarm Inspection and Tenant Acknowledgement.
   Static app (GitHub Pages). Everything stays on this device (localStorage) until the signed PDF is emailed.
   The PDF reproduces the HCG_Alarm_Acknowledgement.pdf page: same geometry, fonts (Helvetica), colours and wording.
   Email = the same ITRS relay route the inspection app uses (/pm-inspection). The relay keeps the recipient list for the client key
   (Harrison Carter: To the company, Cc ITRS): nothing in this app can choose a recipient. */
(function () {
  "use strict";
  var RELAY = "https://itrs-form-relay.onrender.com/pm-inspection";
  var SLUG = "harrison-carter-alarm";
  var COMPANY = "Harrison Carter Group";
  var KEY = "hca.alarm.v1";
  var MAX_ROWS = 6; // rows on the form; more go on a continuation page

  var TYPES = [["S", "S", "smoke"], ["CO", "CO", "carbon monoxide"], ["C", "C", "combination"]];
  var POWERS = [["B", "B", "battery"], ["H", "H", "hardwired"], ["HB", "HB", "hardwired with battery backup"]];
  var RESULTS = [["Pass", "Pass"], ["Fail", "Fail"], ["Not tested", "Not tested"]];
  var CHECKS = [
    ["locations", "Required alarm locations checked"],
    ["instructions", "Operating and testing instructions provided"],
    ["witnessed", "Tenant witnessed testing"],
    ["passed", "All tested alarms passed"],
    ["followup", "Follow-up required"]
  ];
  var ACK = [
    "I acknowledge the inspection results recorded above and agree to test alarms monthly in accordance with the manufacturer\u2019s instructions, promptly report any missing, damaged, expired or malfunctioning alarm or low-battery warning to the landlord or property manager, and cooperate with required maintenance.",
    "I will not remove, disconnect, cover, disable or tamper with any smoke or carbon monoxide alarm or other fire safety device. Tampering may result in enforcement or tenancy proceedings as permitted by law.",
    "The landlord remains responsible for required installation, testing, maintenance, battery replacement and repair or replacement of alarms. Signing this form does not transfer those duties or waive any legal rights."
  ];
  var SIGNERS = [
    ["tenant1", "Tenant signature:"],
    ["tenant2", "Tenant signature:"],
    ["landlord", "Landlord / representative:"],
    ["agent", "HCG agent:"]
  ];
  var STEPS = [
    { id: "details", num: "", title: "Property and inspection details", rail: "Details" },
    { id: "alarms", num: "01", title: "Alarm inventory and testing", rail: "Alarm inventory and testing" },
    { id: "safety", num: "02", title: "Safety verification and follow-up", rail: "Safety verification and follow-up" },
    { id: "ack", num: "03", title: "Tenant acknowledgement and responsibilities", rail: "Tenant acknowledgement" },
    { id: "sign", num: "04", title: "Signatures", rail: "Signatures" },
    { id: "review", num: "", title: "Review and send", rail: "Review and send" }
  ];

  function today() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function blank() {
    var sig = {};
    SIGNERS.forEach(function (s) { sig[s[0]] = { img: "", date: "" }; });
    return {
      v: 1, step: 0, id: "",
      d: { address: "", unit: "", tenants: "", date: today(), landlord: "", inspector: "" },
      alarms: [newAlarm()],
      checks: {}, deficiencies: "", responsible: "", target: "",
      sig: sig, sent: null
    };
  }
  function newAlarm() { return { loc: "", type: "", power: "", result: "", replace: "" }; }

  var S;
  try { S = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { S = null; }
  if (!S || S.v !== 1) S = blank();
  var saveT = 0;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(function () { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full: keep going */ } }, 150);
  }
  function saveNow() { clearTimeout(saveT); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmtDate(iso) {
    if (!iso) return "";
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!m) return iso;
    var M = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    return M[+m[2] - 1] + " " + (+m[3]) + ", " + m[1];
  }

  function shortDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!m) return iso || "";
    return ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][+m[2] - 1] + " " + (+m[3]) + ", " + m[1];
  }

  /* ---------------- rendering ---------------- */
  var stepEl = $("step");
  function head(st) {
    if (st.num) return '<h2 class="step-title" tabindex="-1" id="stepTitle"><span class="sec-inline">' + st.num + ' <span class="slash">/</span></span> ' + esc(st.title) + "</h2>";
    return '<p><span class="sec-num">' + (st.id === "details" ? "Form details" : "Finish") + '</span></p><h2 class="step-title" tabindex="-1" id="stepTitle">' + esc(st.title) + "</h2>";
  }
  function field(id, label, val, attrs) {
    return '<label class="field cell"><span class="field-label">' + esc(label) + '</span><input id="' + id + '" value="' + esc(val) + '" ' + (attrs || 'type="text"') + "></label>";
  }
  function chipGroup(name, label, opts, val, idx) {
    var h = '<fieldset class="group"><legend class="group-label">' + esc(label) + '</legend><div class="chips">';
    opts.forEach(function (o) {
      h += '<label class="chip"><input type="radio" name="' + name + idx + '" data-k="' + name + '" data-i="' + idx + '" value="' + esc(o[0]) + '"' + (val === o[0] ? " checked" : "") + '><span class="chip-tick"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg></span>' + esc(o[1]) + (o[2] ? ' <small>' + esc(o[2]) + "</small>" : "") + "</label>";
    });
    return h + "</div></fieldset>";
  }

  var R = {};
  R.details = function () {
    var d = S.d;
    return head(STEPS[0]) + '<div class="step-body stack-md">' +
      '<p class="lede-sm">Fill in the top of the form. It prints exactly as on the Harrison Carter Group form.</p>' +
      '<div class="info-grid">' +
      field("f_address", "Property address:", d.address, 'type="text" autocomplete="street-address"') +
      field("f_unit", "Unit:", d.unit) +
      field("f_tenants", "Tenant(s):", d.tenants) +
      field("f_date", "Inspection date:", d.date, 'type="date"') +
      field("f_landlord", "Landlord / owner:", d.landlord) +
      field("f_inspector", "Inspected by:", d.inspector) +
      "</div><p class=\"error-summary\" id=\"err\" hidden></p></div>";
  };
  R.alarms = function () {
    var h = head(STEPS[1]) + '<div class="step-body">' +
      '<p class="form-note">Record each device separately. Type: S = smoke, CO = carbon monoxide, C = combination. Power: B = battery, H = hardwired, HB = hardwired with battery backup.</p><div style="margin-top:20px" id="alarmList">';
    S.alarms.forEach(function (a, i) {
      h += '<div class="alarm" data-i="' + i + '"><div class="alarm-head"><h3>Alarm ' + (i + 1) + '</h3>' +
        (S.alarms.length > 1 ? '<button type="button" class="btn btn-quiet btn-sm" data-remove="' + i + '">Remove</button>' : "") + '</div><div class="alarm-body">' +
        '<label class="field"><span class="field-label">Location / floor</span><input type="text" data-k="loc" data-i="' + i + '" value="' + esc(a.loc) + '" placeholder="e.g. Hallway outside bedrooms, 2nd floor"></label>' +
        chipGroup("type", "Type", TYPES, a.type, i) +
        chipGroup("power", "Power", POWERS, a.power, i) +
        chipGroup("result", "Test result", RESULTS, a.result, i) +
        '<label class="field"><span class="field-label">Replace by / expiry</span><input type="text" data-k="replace" data-i="' + i + '" value="' + esc(a.replace) + '" placeholder="e.g. 2034-06"></label>' +
        "</div></div>";
    });
    h += '</div><button type="button" class="btn btn-quiet btn-block add-row" id="addAlarm"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Add another alarm</button>' +
      '<p class="form-small alarm-count">' + S.alarms.length + " of 6 rows on the form" + (S.alarms.length > MAX_ROWS ? " - the rest print on an additional inventory page" : "") + ".</p>" +
      '<p class="form-small" style="margin-top:6px">Test result: Pass / Fail / Not tested. Attach additional inventory if required.</p><p class="error-summary" id="err" hidden></p></div>';
    return h;
  };
  R.safety = function () {
    var h = head(STEPS[2]) + '<div class="step-body stack-md"><div class="checks">';
    CHECKS.forEach(function (c) {
      h += '<label class="check"><input type="checkbox" data-check="' + c[0] + '"' + (S.checks[c[0]] ? " checked" : "") + '><span class="check-box"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg></span><span class="check-text"><span class="check-label">' + esc(c[1]) + "</span></span></label>";
    });
    h += '</div><label class="field"><span class="field-label">Deficiencies / corrective action</span><textarea id="f_def" rows="3" style="min-height:96px">' + esc(S.deficiencies) + "</textarea></label>" +
      '<div class="grid-2"><label class="field"><span class="field-label">Responsible person</span><input type="text" id="f_resp" value="' + esc(S.responsible) + '"></label>' +
      '<label class="field"><span class="field-label">Target date</span><input type="date" id="f_target" value="' + esc(S.target) + '"></label></div></div>';
    return h;
  };
  R.ack = function () {
    return head(STEPS[3]) + '<div class="step-body stack-md"><div class="ack">' + ACK.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") +
      '</div><p class="form-small">The tenant signs on the next screen. This text prints on the form word for word.</p></div>';
  };
  R.sign = function () {
    var h = head(STEPS[4]) + '<div class="step-body">';
    SIGNERS.forEach(function (s, i) {
      var v = S.sig[s[0]];
      h += '<div class="sig-card" data-signer="' + s[0] + '"><p class="field-label">' + esc(s[1]) + (i === 0 ? "" : ' <span class="sig-opt">(if applicable)</span>') + "</p>" +
        '<div class="sig"><div class="sig-frame"><canvas class="sig-canvas" role="img" aria-label="' + esc(s[1]) + ' signature pad. Sign with your finger."></canvas>' +
        '<span class="sig-hint" aria-hidden="true"' + (v.img ? " hidden" : "") + '>Sign here</span><span class="sig-line" aria-hidden="true"></span></div>' +
        '<div class="sig-foot"><span class="sig-state">' + (v.img ? "Signed" : "Use a finger to sign") + '</span><button type="button" class="link link-edit sig-clear"' + (v.img ? "" : " disabled") + ">Clear</button></div></div>" +
        '<label class="field sig-date"><span class="field-label">Date:</span><input type="date" data-sigdate="' + s[0] + '" value="' + esc(v.date) + '"></label></div>';
    });
    return h + '<p class="error-summary" id="err" hidden></p></div>';
  };
  R.review = function () {
    var sent = S.sent;
    var h = head(STEPS[5]) + '<div class="step-body stack-md">';
    if (sent) {
      h += '<div class="note"><span><strong>Sent.</strong> The signed form ' + esc(S.id) + " was emailed as a PDF" + (sent.at ? " at " + esc(new Date(sent.at).toLocaleString("en-CA", { timeZone: "America/Toronto", dateStyle: "medium", timeStyle: "short" })) + " ET" : "") + ".</span></div>";
    } else {
      h += '<p class="lede-sm">This is the form as it will be emailed. Check it, then send.</p>';
    }
    h += '<div id="pdfWrap"><p class="form-small">Preparing the PDF\u2026</p></div>' +
      '<div class="review-actions"><button type="button" class="btn btn-quiet" id="viewPdf" disabled>View / download PDF</button>' +
      (sent ? '<button type="button" class="btn btn-primary" id="newForm">Start a new form</button>' : '<button type="button" class="btn btn-primary" id="sendPdf" disabled>Email the signed PDF</button>') +
      '</div><p class="status" id="status" role="status"></p></div>';
    return h;
  };

  function renderRail() {
    var h = "";
    STEPS.forEach(function (st, i) {
      var cls = "rail-step" + (i === S.step ? " is-current" : "") + (i < S.step ? " is-done" : "");
      h += '<li class="' + cls + '"><button type="button" class="rail-jump" data-jump="' + i + '"' + (i === S.step ? ' aria-current="step"' : "") + '><span class="rail-num">' + (st.num || (i === 0 ? "\u2022" : "\u2713")) + '</span><span class="rail-label">' + esc(st.rail) + "</span></button></li>";
    });
    $("railSteps").innerHTML = h;
  }

  var pdfUrl = "", pdfBlob = null;
  function render(focus) {
    var st = STEPS[S.step];
    stepEl.innerHTML = R[st.id]();
    renderRail();
    $("progLabel").textContent = st.num ? st.num + " / " + st.rail : st.rail;
    $("progCount").textContent = "Step " + (S.step + 1) + " of " + STEPS.length;
    $("progBar").style.width = ((S.step + 1) / STEPS.length * 100) + "%";
    $("backBtn").style.visibility = S.step === 0 ? "hidden" : "visible";
    var last = st.id === "review";
    $("nextBtn").hidden = last;
    $("nextLabel").textContent = st.id === "sign" ? "Review the form" : "Next";
    wire(st.id);
    if (focus) {
      var page = document.querySelector(".page");
      if (page) page.scrollTop = 0;
      window.scrollTo(0, 0);
      var t = $("stepTitle"); if (t) t.focus({ preventScroll: true });
    }
  }

  function wire(id) {
    if (id === "details") {
      [["f_address", "address"], ["f_unit", "unit"], ["f_tenants", "tenants"], ["f_date", "date"], ["f_landlord", "landlord"], ["f_inspector", "inspector"]].forEach(function (p) {
        $(p[0]).addEventListener("input", function (e) { S.d[p[1]] = e.target.value; e.target.closest(".field").classList.remove("has-error"); var er = $("err"); if (er) er.hidden = true; save(); });
      });
    }
    if (id === "alarms") {
      $("addAlarm").onclick = function () { S.alarms.push(newAlarm()); save(); render(false); var list = stepEl.querySelectorAll(".alarm"); var el = list[list.length - 1]; el.scrollIntoView({ block: "start", behavior: "smooth" }); var inp = el.querySelector("input"); if (inp) inp.focus({ preventScroll: true }); };
      stepEl.querySelectorAll("[data-remove]").forEach(function (b) {
        b.onclick = function () { S.alarms.splice(+b.getAttribute("data-remove"), 1); save(); render(false); };
      });
    }
    if (id === "safety") {
      stepEl.querySelectorAll("[data-check]").forEach(function (c) { c.addEventListener("change", function () { S.checks[c.getAttribute("data-check")] = c.checked; save(); }); });
      $("f_def").addEventListener("input", function (e) { S.deficiencies = e.target.value; save(); });
      $("f_resp").addEventListener("input", function (e) { S.responsible = e.target.value; save(); });
      $("f_target").addEventListener("input", function (e) { S.target = e.target.value; save(); });
    }
    if (id === "sign") {
      stepEl.querySelectorAll(".sig-card").forEach(function (card) { pad(card, card.getAttribute("data-signer")); });
      stepEl.querySelectorAll("[data-sigdate]").forEach(function (inp) { inp.addEventListener("input", function () { S.sig[inp.getAttribute("data-sigdate")].date = inp.value; save(); }); });
    }
    if (id === "review") buildAndShow();
  }
  function onAlarmInput(e) {
    var t = e.target, k = t.getAttribute("data-k"), i = t.getAttribute("data-i");
    if (!k || i == null || !S.alarms[+i]) return;
    if (t.type === "radio") { if (t.checked) S.alarms[+i][k] = t.value; } else S.alarms[+i][k] = t.value;
    save();
  }

  /* ---------------- signature pad (port of the inspection app's SignaturePad) ---------------- */
  function pad(card, who) {
    var c = card.querySelector("canvas"), hint = card.querySelector(".sig-hint"), state = card.querySelector(".sig-state"), clr = card.querySelector(".sig-clear");
    var drawing = false, dirty = false, last = null, w = 0, h = 0;
    function fit() {
      var r = c.getBoundingClientRect(); if (!r.width) return;
      var dpr = Math.min(Math.max(window.devicePixelRatio || 1, 2), 3);
      c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
      var ctx = c.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.lineWidth = 2.2; ctx.strokeStyle = "#14172e";
      w = r.width; h = r.height;
      var v = S.sig[who].img;
      if (v) { var img = new Image(); img.onload = function () { ctx.drawImage(img, 0, 0, r.width, r.height); }; img.src = v; }
    }
    fit();
    var ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(function () {
      if (drawing) return; var r = c.getBoundingClientRect();
      if (Math.round(r.width) !== Math.round(w) || Math.round(r.height) !== Math.round(h)) fit();
    }) : null;
    if (ro) ro.observe(c);
    function pos(e) { var r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    c.addEventListener("pointerdown", function (e) {
      e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (x) {}
      drawing = true; last = pos(e);
      var ctx = c.getContext("2d"); ctx.beginPath(); ctx.arc(last.x, last.y, 1.1, 0, Math.PI * 2); ctx.fillStyle = "#14172e"; ctx.fill();
      dirty = true; hint.hidden = true;
    });
    c.addEventListener("pointermove", function (e) {
      if (!drawing) return; var p = pos(e), ctx = c.getContext("2d");
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); last = p;
    });
    function up() {
      if (!drawing) return; drawing = false;
      if (dirty) {
        S.sig[who].img = c.toDataURL("image/png");
        if (!S.sig[who].date) { S.sig[who].date = today(); var di = card.querySelector("[data-sigdate]"); if (di) di.value = S.sig[who].date; }
        saveNow(); state.textContent = "Signed"; clr.disabled = false;
      }
    }
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) { c.addEventListener(ev, up); });
    clr.addEventListener("click", function () {
      c.getContext("2d").clearRect(0, 0, c.width, c.height); dirty = false;
      S.sig[who].img = ""; saveNow(); hint.hidden = false; state.textContent = "Use a finger to sign"; clr.disabled = true;
    });
  }

  /* ---------------- validation + navigation ---------------- */
  function showErr(msg) { var e = $("err"); if (!e) return false; e.textContent = msg; e.hidden = false; return false; }
  function valid() {
    var id = STEPS[S.step].id;
    if (id === "details") {
      if (!S.d.address.trim()) { $("f_address").closest(".field").classList.add("has-error"); $("f_address").focus(); return showErr("Enter the property address."); }
    }
    if (id === "alarms") {
      if (!S.alarms.some(function (a) { return a.loc.trim(); })) return showErr("Record at least one alarm (location / floor).");
    }
    if (id === "sign") {
      if (!SIGNERS.some(function (s) { return S.sig[s[0]].img; })) return showErr("At least one signature is needed before the form can be sent.");
    }
    return true;
  }
  function go(i) {
    if (i < 0 || i >= STEPS.length) return;
    if (i > S.step) { for (var k = S.step; k < i; k++) { if (k === S.step && !valid()) return; } }
    S.step = i; saveNow(); render(true);
  }
  $("nextBtn").addEventListener("click", function () { go(S.step + 1); });
  $("backBtn").addEventListener("click", function () { go(S.step - 1); });
  $("railSteps").addEventListener("click", function (e) {
    var b = e.target.closest("[data-jump]"); if (!b) return;
    var to = +b.getAttribute("data-jump");
    if (to > S.step && !valid()) return;
    S.step = to; saveNow(); render(true);
  });
  $("homeBtn").addEventListener("click", function () { S.step = 0; saveNow(); render(true); });

  /* ---------------- PDF (matches HCG_Alarm_Acknowledgement.pdf, US Letter 612x792 pt) ---------------- */
  var NAVY = [7, 87, 130], GREY = [67, 83, 93], LINE = [169, 185, 194], HEAD = [234, 244, 248], BLACK = [0, 0, 0];
  var logoData = null;
  function loadLogo() {
    if (logoData) return Promise.resolve(logoData);
    return fetch("logo.png", { cache: "force-cache" }).then(function (r) { return r.blob(); }).then(function (b) {
      return new Promise(function (res) { var fr = new FileReader(); fr.onload = function () { logoData = fr.result; res(logoData); }; fr.readAsDataURL(b); });
    });
  }
  function trimSig(dataUrl) {
    return new Promise(function (res) {
      if (!dataUrl) return res(null);
      var img = new Image();
      img.onload = function () {
        var cv = document.createElement("canvas"); cv.width = img.naturalWidth; cv.height = img.naturalHeight;
        var ctx = cv.getContext("2d"); ctx.drawImage(img, 0, 0);
        var d = ctx.getImageData(0, 0, cv.width, cv.height).data, x0 = cv.width, y0 = cv.height, x1 = -1, y1 = -1;
        for (var y = 0; y < cv.height; y++) for (var x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (x1 < 0) return res(null);
        var pad = 6; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(cv.width - 1, x1 + pad); y1 = Math.min(cv.height - 1, y1 + pad);
        var o = document.createElement("canvas"); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
        o.getContext("2d").drawImage(cv, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
        res({ url: o.toDataURL("image/png"), w: o.width, h: o.height });
      };
      img.onerror = function () { res(null); };
      img.src = dataUrl;
    });
  }

  function buildPdf() {
    var jsPDF = window.jspdf && window.jspdf.jsPDF;
    if (!jsPDF) return Promise.reject(new Error("PDF library not loaded"));
    return Promise.all([loadLogo()].concat(SIGNERS.map(function (s) { return trimSig(S.sig[s[0]].img); }))).then(function (res) {
      var logo = res[0], sigs = {};
      SIGNERS.forEach(function (s, i) { sigs[s[0]] = res[i + 1]; });
      var doc = new jsPDF({ unit: "pt", format: "letter", compress: true });
      doc.setProperties({ title: "Smoke & Carbon Monoxide Alarm Inspection and Tenant Acknowledgement", subject: "Harrison Carter Group", author: "Harrison Carter Group", creator: "Harrison Carter Group alarm acknowledgement" });
      var col = function (c) { doc.setTextColor(c[0], c[1], c[2]); };
      // widths without kerning: PDF viewers place plain Helvetica text unkerned, so positions line up exactly
      var tw = function (str) { return doc.getStringUnitWidth(String(str), { doKerning: false }) * doc.internal.getFontSize(); };
      var font = function (b, size) { doc.setFont("helvetica", b ? "bold" : "normal"); doc.setFontSize(size); };
      var line = function (x1, y1, x2, y2, w) { doc.setDrawColor(LINE[0], LINE[1], LINE[2]); doc.setLineWidth(w || 0.45); doc.line(x1, y1, x2, y2); };
      var t = function (s, x, y) { doc.text(s, x, y, { baseline: "alphabetic" }); };
      // text that must fit a width: shrink to 6.5pt, then cut with an ellipsis
      var fit = function (s, x, y, maxW, size, bold) {
        s = String(s || "").replace(/\s+/g, " ").trim(); if (!s) return;
        var sz = size; font(bold, sz);
        while (tw(s) > maxW && sz > 6.5) { sz -= 0.25; font(bold, sz); }
        if (tw(s) > maxW) { while (s.length > 1 && tw(s + "\u2026") > maxW) s = s.slice(0, -1); s += "\u2026"; }
        t(s, x, y);
      };
      var footer = function (n) {
        line(42, 760, 570, 760, 1.0);
        font(false, 8); col(NAVY);
        t("Harrison Carter Group  |  519-473-8300  |  harrisoncartergroup.com", 42, 771);
        t(String(n), 570 - tw(String(n)), 771);
      };
      var tableHead = function (y) {
        doc.setFillColor(HEAD[0], HEAD[1], HEAD[2]); doc.rect(42, y, 528, 22, "F");
        font(true, 8); col(BLACK);
        t("Location / floor", 48, y + 13); t("Type", 216, y + 13); t("Power", 264, y + 13); t("Test result", 316, y + 13); t("Replace by / expiry", 426, y + 13);
      };
      var tableGrid = function (y, rows) {
        var bottom = y + 22 * (rows + 1);
        for (var r = 0; r <= rows + 1; r++) line(42, y + 22 * r, 570, y + 22 * r);
        [42, 210, 258, 310, 420, 570].forEach(function (x) { line(x, y, x, bottom); });
      };
      var tableRows = function (y, list) {
        list.forEach(function (a, i) {
          var b = y + 22 * (i + 1) + 13; col(BLACK);
          fit(a.loc, 48, b, 156, 8); fit(a.type, 216, b, 38, 8); fit(a.power, 264, b, 42, 8); fit(a.result, 316, b, 100, 8); fit(a.replace, 426, b, 140, 8);
        });
      };

      /* ---- page 1 ---- */
      doc.addImage(logo, "PNG", 218.5, 28, 175, 52, "hcglogo", "FAST");
      font(true, 17); col(NAVY);
      t("Smoke & Carbon Monoxide Alarm", 169.03, 97);
      t("Inspection and Tenant Acknowledgement", 138.33, 117);
      // info grid
      [128, 150, 172, 194].forEach(function (y) { line(42, y, 570, y); });
      [42, 392, 570].forEach(function (x) { line(x, 128, x, 194); });
      var info = [["Property address:", S.d.address, 48, 141, 392], ["Unit:", S.d.unit, 398, 141, 570], ["Tenant(s):", S.d.tenants, 48, 163, 392], ["Inspection date:", fmtDate(S.d.date), 398, 163, 570], ["Landlord / owner:", S.d.landlord, 48, 185, 392], ["Inspected by:", S.d.inspector, 398, 185, 570]];
      info.forEach(function (f) {
        font(false, 8); col(BLACK); t(f[0], f[2], f[3]);
        var x = f[2] + tw(f[0]) + 4;
        fit(f[1], x, f[3], f[4] - 6 - x, 9, true);
      });
      // 01
      font(true, 10); col(NAVY); t("01 / Alarm inventory and testing", 48, 209);
      font(false, 8); col(GREY);
      t("Record each device separately. Type: S = smoke, CO = carbon monoxide, C = combination. Power: B = battery, H = hardwired, HB = hardwired", 48, 223);
      t("with battery backup.", 48, 233);
      var rows = S.alarms.filter(function (a) { return a.loc.trim() || a.type || a.power || a.result || a.replace.trim(); });
      var extra = rows.length > MAX_ROWS ? rows.slice(MAX_ROWS) : [];
      tableHead(240); tableGrid(240, MAX_ROWS); tableRows(240, rows.slice(0, MAX_ROWS));
      font(false, 8); col(GREY);
      t("Test result: Pass / Fail / Not tested. Attach additional inventory if required." + (extra.length ? "  (Additional inventory attached: " + extra.length + " more on page 2.)" : ""), 48, 402);
      // 02
      font(true, 10); col(NAVY); t("02 / Safety verification and follow-up", 48, 419);
      font(false, 9.1); col(BLACK);
      var cb1 = "[ ] Required alarm locations checked [ ] Operating and testing instructions provided";
      var cb2 = "[ ] Tenant witnessed testing [ ] All tested alarms passed [ ] Follow-up required";
      // the lines print whole (as on her form); "[ ]" x positions measured from HCG_Alarm_Acknowledgement.pdf
      font(false, 9.1); col(BLACK); t(cb1, 48, 434.1); t(cb2, 48, 445.1);
      var bx1 = [48, 197.7], bx2 = [48, 161.3, 273.08];
      var mark = function (xs, nth, y) {
        font(false, 9.1);
        var wl = tw("["), wr = tw("]"), wB = tw("[ ]");
        var cx = xs[nth] + wl + (wB - wl - wr) / 2, cy = y - 2.7, r = 1.25;
        doc.setDrawColor(0, 0, 0); doc.setLineWidth(0.75);
        doc.line(cx - r, cy - r, cx + r, cy + r); doc.line(cx - r, cy + r, cx + r, cy - r);
      };
      if (S.checks.locations) mark(bx1, 0, 434.1);
      if (S.checks.instructions) mark(bx1, 1, 434.1);
      if (S.checks.witnessed) mark(bx2, 0, 445.1);
      if (S.checks.passed) mark(bx2, 1, 445.1);
      if (S.checks.followup) mark(bx2, 2, 445.1);
      font(false, 9.1); col(BLACK);
      var l1 = "Deficiencies / corrective action: __________________________________________________________";
      var l2a = "Responsible person: __________________________ ", l2b = "Target date: _____________________________";
      t(l1, 48, 460.1); t(l2a + l2b, 48, 471.1);
      var defX = 48 + tw("Deficiencies / corrective action: ") + 2, defEnd = 48 + tw(l1);
      var defText = String(S.deficiencies || "").replace(/\s+/g, " ").trim(), defOverflow = "";
      font(true, 8.5);
      if (defText && tw(defText) > defEnd - defX) {
        // keep what fits on the form line; the rest goes on the additional page
        var cut = defText; while (cut.length && tw(cut + " (cont. p. 2)") > defEnd - defX) cut = cut.slice(0, -1);
        cut = cut.replace(/\s+\S*$/, "") || cut; defOverflow = defText; defText = cut + " (cont. p. 2)";
      }
      col(BLACK); if (defText) fit(defText, defX, 458.8, defEnd - defX, 8.5, true);
      font(false, 9.1);
      var rpX = 48 + tw("Responsible person: ") + 2, rpEnd = 48 + tw(l2a) - 3;
      var tdX = 48 + tw(l2a + "Target date: ") + 3, tdEnd = 48 + tw(l2a + l2b);
      fit(S.responsible, rpX, 469.8, rpEnd - rpX, 8.5, true);
      fit(fmtDate(S.target), tdX, 469.8, tdEnd - tdX, 8.5, true);
      // 03 (her line breaks, word for word)
      font(true, 10); col(NAVY); t("03 / Tenant acknowledgement and responsibilities", 48, 488);
      font(false, 9.1); col(BLACK);
      [["I acknowledge the inspection results recorded above and agree to test alarms monthly in accordance with the manufacturer\u2019s", 503.1],
       ["instructions, promptly report any missing, damaged, expired or malfunctioning alarm or low-battery warning to the landlord or", 514.1],
       ["property manager, and cooperate with required maintenance.", 525.1],
       ["I will not remove, disconnect, cover, disable or tamper with any smoke or carbon monoxide alarm or other fire safety device.", 540.1],
       ["Tampering may result in enforcement or tenancy proceedings as permitted by law.", 551.1],
       ["The landlord remains responsible for required installation, testing, maintenance, battery replacement and repair or replacement", 566.1],
       ["of alarms. Signing this form does not transfer those duties or waive any legal rights.", 577.1]].forEach(function (l) { t(l[0], 48, l[1]); });
      // 04
      font(true, 10); col(NAVY); t("04 / Signatures", 48, 594);
      [600, 622, 644, 666, 688].forEach(function (y) { line(42, y, 570, y); });
      [42, 247, 306, 511, 570].forEach(function (x) { line(x, 600, x, 688); });
      font(false, 8); col(BLACK);
      t("Tenant signature:", 48, 613); t("Date:", 253, 613); t("Tenant signature:", 312, 613); t("Date:", 517, 613);
      t("Landlord / representative:", 48, 657); t("Date:", 253, 657); t("HCG agent:", 312, 657); t("Date:", 517, 657);
      var place = function (who, x0, x1, y0, dateX, dateX1) {
        var s = sigs[who];
        if (s) {
          var bh = 20, bw = x1 - x0 - 8, h = bh, w = s.w * h / s.h;
          if (w > bw) { w = bw; h = s.h * w / s.w; }
          doc.addImage(s.url, "PNG", x0 + 5, y0 + 1 + (bh - h) / 2, w, h, "sig-" + who, "FAST");
        }
        if (S.sig[who].img || S.sig[who].date) { col(BLACK); fit(shortDate(S.sig[who].date), dateX + 1, y0 + 14.5, dateX1 - dateX - 5, 8, false); }
      };
      place("tenant1", 42, 247, 622, 251, 306);
      place("tenant2", 306, 511, 622, 515, 570);
      place("landlord", 42, 247, 666, 251, 306);
      place("agent", 306, 511, 666, 515, 570);
      footer(1);

      /* ---- page 2 only when needed: additional inventory / long deficiencies ---- */
      if (extra.length || defOverflow) {
        doc.addPage("letter", "portrait");
        doc.addImage(logo, "PNG", 218.5, 28, 175, 52, "hcglogo", "FAST");
        font(true, 17); col(NAVY);
        t("Smoke & Carbon Monoxide Alarm", 306 - tw("Smoke & Carbon Monoxide Alarm") / 2, 97);
        t("Inspection and Tenant Acknowledgement", 306 - tw("Inspection and Tenant Acknowledgement") / 2, 117);
        font(false, 8); col(BLACK);
        fit("Property address: " + S.d.address + (S.d.unit ? " | Unit: " + S.d.unit : "") + " | Inspection date: " + fmtDate(S.d.date), 48, 141, 516, 8, false);
        var y = 160;
        if (extra.length) {
          font(true, 10); col(NAVY); t("01 / Alarm inventory and testing (additional inventory)", 48, y);
          var perPage = 24, chunk = extra.slice(0, perPage);
          tableHead(y + 8); tableGrid(y + 8, chunk.length); tableRows(y + 8, chunk);
          y = y + 8 + 22 * (chunk.length + 1) + 22;
        }
        if (defOverflow) {
          font(true, 10); col(NAVY); t("02 / Deficiencies / corrective action (continued)", 48, y);
          font(false, 9.1); col(BLACK);
          doc.splitTextToSize(defOverflow, 516).forEach(function (ln, i) { if (y + 15 + i * 11 < 750) t(ln, 48, y + 15 + i * 11); });
        }
        footer(2);
      }
      return doc.output("blob");
    });
  }

  function newId() {
    var d = new Date(), A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", s = "";
    var a = new Uint8Array(4); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.random() * 256; });
    for (var i = 0; i < 4; i++) s += A[a[i] % A.length];
    return "MI-" + String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0") + "-" + s;
  }
  function fileName() {
    var base = "HCG Alarm Acknowledgement - " + (S.d.address || "property") + (S.d.unit ? " Unit " + S.d.unit : "") + " - " + (S.d.date || today());
    return base.replace(/[^A-Za-z0-9._ -]+/g, "").replace(/\s+/g, " ").slice(0, 110) + ".pdf";
  }

  function buildAndShow() {
    var wrap = $("pdfWrap"), status = $("status");
    buildPdf().then(function (blob) {
      pdfBlob = blob;
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
      pdfUrl = URL.createObjectURL(blob);
      wrap.innerHTML = '<iframe class="pdf-frame" title="The completed form (PDF)" src="' + pdfUrl + '#view=FitH"></iframe>';
      var v = $("viewPdf"); v.disabled = false;
      v.onclick = function () {
        var a = document.createElement("a"); a.href = pdfUrl; a.target = "_blank"; a.rel = "noopener";
        if (!/iPhone|iPad|iPod/.test(navigator.userAgent)) a.download = fileName();
        document.body.appendChild(a); a.click(); a.remove();
      };
      var sb = $("sendPdf"); if (sb) { sb.disabled = false; sb.onclick = send; }
      var nf = $("newForm"); if (nf) nf.onclick = function () { if (confirm("Clear this form and start a new one?")) { S = blank(); saveNow(); render(true); } };
      window.__hcaPdf = { size: blob.size, pages: null };
    }).catch(function (e) {
      wrap.innerHTML = ""; status.className = "status err"; status.textContent = "The PDF could not be made: " + (e && e.message || e);
    });
  }

  function send() {
    var sb = $("sendPdf"), status = $("status");
    if (!pdfBlob) return;
    if (navigator.onLine === false) { status.className = "status err"; status.textContent = "No signal. Try again when the phone is back online."; return; }
    if (!S.id) { S.id = newId(); saveNow(); }
    sb.disabled = true; status.className = "status"; status.textContent = "Sending\u2026 (the first send can take up to a minute)";
    var name = fileName();
    var attempt = function (n) {
      var f = new FormData();
      f.set("id", S.id); f.set("tenant", SLUG); f.set("company", COMPANY);
      f.set("address", (S.d.address + (S.d.unit ? ", Unit " + S.d.unit : "")).slice(0, 160));
      f.set("date", fmtDate(S.d.date)); f.set("inspector", S.d.inspector || ""); f.set("photos", "0");
      f.set("filename", name); f.set("kind", "Smoke and CO alarm acknowledgement"); f.set("report_type", "alarm-ack"); f.set("client", "harrison-carter");
      f.set("pdf", new Blob([pdfBlob], { type: "application/pdf" }), name);
      var ctl = new AbortController(), to = setTimeout(function () { ctl.abort(); }, 90000);
      return fetch(RELAY, { method: "POST", body: f, signal: ctl.signal, cache: "no-store" }).then(function (res) {
        clearTimeout(to);
        return res.json().catch(function () { return {}; }).then(function (body) {
          if (body.sent) { S.sent = { at: body.at || new Date().toISOString() }; saveNow(); render(true); return; }
          if (res.status === 429) throw { final: true, msg: "Too many sends in the last hour. Try again later." };
          if (res.status === 413) throw { final: true, msg: "The PDF is over the email size limit." };
          if (res.status >= 400 && res.status < 500) throw { final: true, msg: "The email service refused the form." };
          throw { msg: "Send failed" };
        });
      }).catch(function (e) {
        clearTimeout(to);
        if (e && e.final) throw e;
        if (n < 3) return new Promise(function (r) { setTimeout(r, [2000, 5000, 12000][n]); }).then(function () { return attempt(n + 1); });
        throw { final: true, msg: "The form could not be sent. Check the signal and try again." };
      });
    };
    attempt(0).catch(function (e) { status.className = "status err"; status.textContent = e && e.msg || "The form could not be sent."; sb.disabled = false; });
  }

  stepEl.addEventListener("input", onAlarmInput);
  stepEl.addEventListener("change", onAlarmInput);
  // test hook (read-only view of the state + PDF builder) for automated checks
  window.__hca = { state: function () { return S; }, buildPdf: buildPdf };
  render(false);
})();
