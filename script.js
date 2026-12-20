(function () {
  "use strict";

  /* Sample rates: units per 1 USD. Editable via "Apna rate" per pair.
     No live feed is connected — the page says so plainly. */
  var CUR = [
    { code: "INR", name: "Indian Rupee", sym: "₹", flag: "🇮🇳", rate: 88.5, dec: 2 },
    { code: "USD", name: "US Dollar", sym: "$", flag: "🇺🇸", rate: 1, dec: 2 },
    { code: "AED", name: "UAE Dirham", sym: "د.إ", flag: "🇦🇪", rate: 3.6725, dec: 2 },
    { code: "EUR", name: "Euro", sym: "€", flag: "🇪🇺", rate: 0.92, dec: 2 },
    { code: "GBP", name: "British Pound", sym: "£", flag: "🇬🇧", rate: 0.79, dec: 2 },
    { code: "SAR", name: "Saudi Riyal", sym: "﷼", flag: "🇸🇦", rate: 3.75, dec: 2 },
    { code: "SGD", name: "Singapore Dollar", sym: "S$", flag: "🇸🇬", rate: 1.34, dec: 2 },
    { code: "AUD", name: "Australian Dollar", sym: "A$", flag: "🇦🇺", rate: 1.52, dec: 2 },
    { code: "CAD", name: "Canadian Dollar", sym: "C$", flag: "🇨🇦", rate: 1.39, dec: 2 },
    { code: "CHF", name: "Swiss Franc", sym: "CHF", flag: "🇨🇭", rate: 0.88, dec: 2 },
    { code: "CNY", name: "Chinese Yuan", sym: "¥", flag: "🇨🇳", rate: 7.25, dec: 2 },
    { code: "JPY", name: "Japanese Yen", sym: "¥", flag: "🇯🇵", rate: 155, dec: 0 },
    { code: "THB", name: "Thai Baht", sym: "฿", flag: "🇹🇭", rate: 34.5, dec: 2 },
    { code: "NZD", name: "New Zealand Dollar", sym: "NZ$", flag: "🇳🇿", rate: 1.67, dec: 2 },
    { code: "NPR", name: "Nepalese Rupee", sym: "रू", flag: "🇳🇵", rate: 141.6, dec: 2 },
    { code: "BDT", name: "Bangladeshi Taka", sym: "৳", flag: "🇧🇩", rate: 122, dec: 2 },
    { code: "PKR", name: "Pakistani Rupee", sym: "Rs", flag: "🇵🇰", rate: 280, dec: 2 },
    { code: "LKR", name: "Sri Lankan Rupee", sym: "Rs", flag: "🇱🇰", rate: 300, dec: 2 }
  ];
  var byCode = {};
  CUR.forEach(function (c) { byCode[c.code] = c; });

  var $ = function (id) { return document.getElementById(id); };
  var amountEl = $("amount"), fromEl = $("fromCur"), toEl = $("toCur"),
      feeEl = $("fee"), ownRateEl = $("ownRate");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var LS_STATE = "badlidost-state-v1", LS_HIST = "badlidost-history-v1", LS_OWN = "badlidost-ownrates-v1";
  function load(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function save(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }

  var ownRates = load(LS_OWN, {});
  var history = load(LS_HIST, []);
  if (!Array.isArray(history)) history = [];

  /* ---------- formatting ---------- */
  function fmt(n, dec) {
    if (!isFinite(n)) return "—";
    var d = dec == null ? 2 : dec;
    if (Math.abs(n) >= 100000) d = Math.min(d, 0);
    return n.toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function fmtRate(n) {
    if (!isFinite(n) || n === 0) return "—";
    if (n >= 100) return fmt(n, 2);
    if (n >= 1) return n.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
    return n.toPrecision(4);
  }
  function parseAmount() {
    var raw = String(amountEl.value || "").replace(/,/g, "").trim();
    var n = parseFloat(raw);
    return isFinite(n) && n >= 0 ? n : 0;
  }

  /* ---------- selects ---------- */
  function fillSelect(sel, selected) {
    CUR.forEach(function (c) {
      var o = document.createElement("option");
      o.value = c.code;
      o.textContent = c.flag + " " + c.code + " — " + c.name;
      if (c.code === selected) o.selected = true;
      sel.appendChild(o);
    });
  }
  var state = load(LS_STATE, {});
  fillSelect(fromEl, byCode[state.from] ? state.from : "USD");
  fillSelect(toEl, byCode[state.to] ? state.to : "INR");
  if (state.amount) amountEl.value = state.amount;
  if (state.fee != null) feeEl.value = state.fee;

  function pairKey() { return fromEl.value + ":" + toEl.value; }
  function sampleRate() { return byCode[toEl.value].rate / byCode[fromEl.value].rate; }
  function activeRate() {
    var own = ownRates[pairKey()];
    return (typeof own === "number" && own > 0) ? own : sampleRate();
  }

  /* ---------- animated result ---------- */
  var shownVal = 0, animId = null;
  function animateResult(target, dec) {
    var el = $("resultVal");
    if (reduced) { shownVal = target; el.textContent = fmt(target, dec); return; }
    var start = shownVal, t0 = performance.now(), dur = 550;
    if (animId) cancelAnimationFrame(animId);
    function step(t) {
      var p = Math.min(1, (t - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      shownVal = start + (target - start) * eased;
      el.textContent = fmt(shownVal, dec);
      if (p < 1) animId = requestAnimationFrame(step);
      else { shownVal = target; el.textContent = fmt(target, dec); }
    }
    animId = requestAnimationFrame(step);
  }

  /* ---------- main render ---------- */
  function render() {
    var from = byCode[fromEl.value], to = byCode[toEl.value];
    var amt = parseAmount();
    var rate = activeRate();
    var result = amt * rate;
    var feePct = parseFloat(feeEl.value) || 0;
    var feeCut = result * feePct / 100;
    var net = result - feeCut;

    $("amountSym").textContent = from.sym;
    $("resultFrom").textContent = fmt(amt, amt % 1 ? 2 : 0) + " " + from.name + " =";
    $("resultSym").textContent = to.sym;
    animateResult(result, to.dec);
    $("resultCode").textContent = to.name + " (" + to.code + ")";
    $("rateLine").textContent = "1 " + from.code + " = " + to.sym + fmtRate(rate) +
      (ownRates[pairKey()] ? " (tumhara rate)" : "");
    $("rateBack").textContent = "1 " + to.code + " = " + from.sym + fmtRate(1 / rate);

    $("feeVal").textContent = (feePct % 1 ? feePct.toFixed(2).replace(/0$/, "") : feePct) + "%";
    $("netVal").textContent = to.sym + fmt(net, to.dec);
    $("feeCut").textContent = feePct > 0 ? "(fee mein " + to.sym + fmt(feeCut, to.dec) + " gaya)" : "(koi fee nahi kata)";

    $("ownRateLabel").textContent = "1 " + from.code + " = kitne " + to.code + "?";
    if (document.activeElement !== ownRateEl) {
      ownRateEl.value = ownRates[pairKey()] ? String(ownRates[pairKey()]) : "";
    }
    ownRateEl.placeholder = "sample: " + fmtRate(sampleRate());

    document.querySelectorAll(".pair-chip").forEach(function (chip) {
      chip.classList.toggle("active", chip.dataset.pair === pairKey());
    });
    document.querySelectorAll(".chip[data-amt]").forEach(function (chip) {
      chip.classList.toggle("active", parseFloat(chip.dataset.amt) === amt);
    });

    renderTable(from, to, rate, amt);
    renderAll(from, to, amt);
    save(LS_STATE, { from: from.code, to: to.code, amount: amountEl.value, fee: feeEl.value });
  }

  function renderTable(from, to, rate, amt) {
    $("tableSub").textContent = from.code + " se " + to.code + " mein — sample rate pe";
    $("thFrom").textContent = from.code;
    $("thTo").textContent = to.code;
    var steps = [1, 5, 10, 50, 100, 500, 1000, 5000];
    var html = "";
    steps.forEach(function (s) {
      var hl = s === amt ? ' class="hl"' : "";
      html += "<tr" + hl + "><td>" + from.sym + fmt(s, 0) + "</td><td>" + to.sym + fmt(s * rate, to.dec) + "</td></tr>";
    });
    $("tableBody").innerHTML = html;
  }

  function renderAll(from, to, amt) {
    $("allSub").textContent = fmt(amt, amt % 1 ? 2 : 0) + " " + from.code +
      " har currency mein kitna banta hai — kisi pe tap karo, wohi target ban jayegi.";
    var grid = $("allGrid");
    var values = CUR.map(function (c) {
      return { c: c, v: amt * c.rate / from.rate };
    });
    var maxLog = 0;
    values.forEach(function (x) { maxLog = Math.max(maxLog, Math.log10(x.v + 1)); });
    grid.innerHTML = "";
    values.forEach(function (x) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "cur-tile" + (x.c.code === to.code ? " target" : "");
      b.setAttribute("aria-label", "Target " + x.c.name + " karo: " + x.c.sym + fmt(x.v, x.c.dec));
      var pct = maxLog > 0 ? Math.max(4, Math.log10(x.v + 1) / maxLog * 100) : 4;
      b.innerHTML = '<span class="flag" aria-hidden="true">' + x.c.flag + '</span> ' +
        '<span class="code">' + x.c.code + '</span>' +
        '<div class="val">' + x.c.sym + fmt(x.v, x.c.dec) + '</div>' +
        '<div class="bar" aria-hidden="true"><i style="width:' + pct + '%"></i></div>';
      b.addEventListener("click", function () {
        if (x.c.code === fromEl.value) { toast("Yeh toh source hi hai — doosri chuno"); return; }
        toEl.value = x.c.code;
        render();
        toast("Target ab " + x.c.code + " hai");
        window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
      });
      grid.appendChild(b);
    });
  }

  /* ---------- history ---------- */
  function renderHistory() {
    var list = $("historyList");
    $("historyEmpty").hidden = history.length > 0;
    $("clearHistory").hidden = history.length === 0;
    list.innerHTML = "";
    history.forEach(function (h, i) {
      var li = document.createElement("li");
      var left = document.createElement("div");
      var main = document.createElement("div");
      main.className = "h-main";
      main.textContent = h.text;
      var sub = document.createElement("div");
      sub.className = "h-sub";
      sub.textContent = h.when;
      left.appendChild(main); left.appendChild(sub);
      var del = document.createElement("button");
      del.type = "button"; del.className = "h-del"; del.textContent = "×";
      del.setAttribute("aria-label", "Yeh conversion hatao");
      del.addEventListener("click", function () {
        history.splice(i, 1); save(LS_HIST, history); renderHistory(); toast("Hata diya");
      });
      li.appendChild(left); li.appendChild(del);
      list.appendChild(li);
    });
  }

  /* ---------- toast ---------- */
  var toastTimer = null;
  function toast(msg) {
    var t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2400);
  }

  /* ---------- events ---------- */
  amountEl.addEventListener("input", render);
  fromEl.addEventListener("change", render);
  toEl.addEventListener("change", render);
  feeEl.addEventListener("input", render);

  $("swapBtn").addEventListener("click", function () {
    var a = fromEl.value; fromEl.value = toEl.value; toEl.value = a;
    render();
  });

  document.querySelectorAll(".chip[data-amt]").forEach(function (chip) {
    chip.addEventListener("click", function () {
      amountEl.value = chip.dataset.amt;
      render();
    });
  });
  document.querySelectorAll(".pair-chip").forEach(function (chip) {
    chip.addEventListener("click", function () {
      var parts = chip.dataset.pair.split(":");
      fromEl.value = parts[0]; toEl.value = parts[1];
      render();
    });
  });

  ownRateEl.addEventListener("input", function () {
    var v = parseFloat(String(ownRateEl.value).replace(/,/g, ""));
    if (isFinite(v) && v > 0) ownRates[pairKey()] = v;
    else delete ownRates[pairKey()];
    save(LS_OWN, ownRates);
    render();
  });
  $("ownRateReset").addEventListener("click", function () {
    delete ownRates[pairKey()];
    save(LS_OWN, ownRates);
    ownRateEl.value = "";
    render();
    toast("Sample rate pe wapas aa gaye");
  });

  function resultText() {
    var from = byCode[fromEl.value], to = byCode[toEl.value];
    var amt = parseAmount(), rate = activeRate(), result = amt * rate;
    var feePct = parseFloat(feeEl.value) || 0;
    var net = result * (1 - feePct / 100);
    var txt = fmt(amt, amt % 1 ? 2 : 0) + " " + from.code + " = " + to.sym + fmt(result, to.dec) + " " + to.code +
      " (1 " + from.code + " = " + to.sym + fmtRate(rate) + ")";
    if (feePct > 0) txt += " · fee " + feePct + "% ke baad " + to.sym + fmt(net, to.dec);
    return txt;
  }

  $("copyBtn").addEventListener("click", function () {
    var txt = resultText();
    function done() { toast("Copy ho gaya: " + txt); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done, function () { fallbackCopy(txt); done(); });
    } else { fallbackCopy(txt); done(); }
  });
  function fallbackCopy(txt) {
    var ta = document.createElement("textarea");
    ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
  }

  $("saveBtn").addEventListener("click", function () {
    if (parseAmount() <= 0) { toast("Pehle amount daalo"); return; }
    var when = new Date().toLocaleString("en-IN", {
      day: "numeric", month: "short", hour: "numeric", minute: "2-digit"
    });
    history.unshift({ text: resultText(), when: when });
    history = history.slice(0, 30);
    save(LS_HIST, history);
    renderHistory();
    toast("Note kar liya ✓");
  });
  $("clearHistory").addEventListener("click", function () {
    history = []; save(LS_HIST, history); renderHistory(); toast("Sab saaf");
  });

  /* ---------- entrance + count-ups ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if (reduced || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en, i) {
        if (en.isIntersecting) {
          en.target.style.transitionDelay = Math.min(i, 4) * 80 + "ms";
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  }
  document.querySelectorAll("[data-count]").forEach(function (el) {
    var target = parseFloat(el.dataset.count), suffix = el.dataset.suffix || "";
    if (reduced || target === 0) { el.textContent = suffix + target; return; }
    var t0 = performance.now(), dur = 1100;
    function step(t) {
      var p = Math.min(1, (t - t0) / dur);
      el.textContent = suffix + Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  });

  render();
  renderHistory();
})();
