/* GulfCloser home warranty cost calculator (Florida). Estimates only, from typical public price ranges. */
(function () {
  var root = document.getElementById("calculator");
  var form = document.getElementById("calc-form");
  if (!root || !form) return;
  root.hidden = false;

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (id) { return document.getElementById(id); };

  // Typical monthly ranges by plan level (USD), matching the price table on this page.
  var PLAN = { appl: [40, 55], sys: [42, 60], both: [52, 85] };
  var TYPE = { house: 1, condo: 0.9, mobile: 0.95 };
  var ADDON = { pool: [100, 200], ac2: [50, 150], well: [50, 150] };
  var FEE_ADJ = { 75: 5, 100: 0, 125: -4 }; // a higher service fee lowers the monthly price
  // Rough expected service visits per year
  var AC_V = [0.2, 0.5, 0.9, 1.3], WH_V = [0.1, 0.2, 0.4];

  function val(name) {
    var el = form.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : null;
  }
  function money(n) { return "$" + Math.round(n).toLocaleString("en-US"); }

  // Smoothly count numbers toward their new values
  var shown = {};
  function setRange(id, lo, hi, suffix) {
    var el = $(id); if (!el) return;
    var from = shown[id] || [lo, hi];
    shown[id] = [lo, hi];
    var draw = function (a, b) { el.textContent = (a === b ? money(a) : money(a) + "–" + money(b)) + (suffix || ""); };
    if (reduce) { draw(lo, hi); return; }
    var t0 = null, dur = 420;
    function step(ts) {
      if (!t0) t0 = ts;
      var p = Math.min((ts - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      draw(from[0] + (lo - from[0]) * e, from[1] + (hi - from[1]) * e);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  var tracked = false;
  function update(e) {
    var plan = val("plan") || "both", type = val("type") || "house", size = val("size") || "std";
    var fee = +(val("fee") || 100), cushion = val("cushion") || "yes";
    var ac = +$("c-ac").value, wh = +$("c-wh").value;

    var mult = TYPE[type] * (size === "big" ? 1.15 : 1);
    var mLo = Math.max(30, PLAN[plan][0] * mult + FEE_ADJ[fee]);
    var mHi = Math.max(mLo + 10, PLAN[plan][1] * mult + FEE_ADJ[fee]);

    var aLo = 0, aHi = 0, pool = false;
    Array.prototype.forEach.call(form.querySelectorAll('input[name="addon"]:checked'), function (c) {
      aLo += ADDON[c.value][0]; aHi += ADDON[c.value][1];
      if (c.value === "pool") pool = true;
    });

    var yLo = Math.round((mLo * 12 + aLo) / 10) * 10;
    var yHi = Math.round((mHi * 12 + aHi) / 10) * 10;

    var visits = 0;
    if (plan !== "appl") visits += AC_V[ac] + WH_V[wh] + 0.2;
    if (plan !== "sys") visits += 0.5;
    if (pool) visits += 0.2;
    visits = Math.max(0.5, Math.round(visits * 2) / 2);
    var fees = visits * fee;

    setRange("co-mo", Math.round(mLo), Math.round(mHi));
    setRange("co-yr", yLo, yHi);
    setRange("co-fees", fees, fees);
    setRange("co-tot", yLo + fees, yHi + fees);
    setRange("co-mini-tot", yLo + fees, yHi + fees, "/yr");
    $("co-visits").textContent = (visits % 1 ? visits.toFixed(1) : visits) + (visits === 1 ? " visit" : " visits") + " × " + money(fee);

    // Worth-it meter
    var score = ac + wh + (cushion === "no" ? 2 : 0) + (plan === "appl" ? -1 : 0);
    var verdict, why, cls;
    if (score >= 4) {
      verdict = "Likely worth it"; cls = "hi";
      why = "Older systems plus a tight repair budget is where a plan usually pays off. Check the A/C coverage limit before you buy.";
    } else if (score >= 2) {
      verdict = "Could go either way"; cls = "mid";
      why = "Some systems are mid-life. Compare 2–3 quotes, the service fee and the A/C limit before you decide.";
    } else {
      verdict = "You might skip it"; cls = "lo";
      why = "Your systems are fairly new. A repair fund may cost less than a plan, at least for now.";
    }
    $("co-verdict").textContent = verdict;
    $("co-why").textContent = why;
    $("co-mini-v").textContent = verdict;
    var meter = root.querySelector(".co-meter");
    meter.className = "co-meter " + cls;
    $("co-fill").style.width = Math.max(10, Math.min(100, (Math.max(score, 0) / 6) * 100)) + "%";

    if (e && !tracked) {
      tracked = true;
      if (typeof window.gtag === "function") window.gtag("event", "calculator_use", { page: location.pathname });
    }
  }

  form.addEventListener("change", update);
  form.addEventListener("submit", function (e) { e.preventDefault(); });
  update(null);
})();
