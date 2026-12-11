/* T-0388: header «Find a team». Static, no server, no third-party code: suggestions from /teams.json. */
(function () {
  var box = document.getElementById("find");
  if (!box) return;
  var input = box.querySelector("input"), list = box.querySelector("ul"), data = null, items = [], cur = -1;
  box.hidden = false;
  function fold(s) { return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
  function load() {
    if (data) return;
    data = [];
    fetch("/teams.json").then(function (r) { return r.json(); }).then(function (d) {
      data = d.map(function (t) { t.k = fold(t.n + " " + (t.s || "")); return t; });
      show();
    }).catch(function () { data = null; });
  }
  function close() { list.hidden = true; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); cur = -1; }
  function mark(i) {
    items.forEach(function (a, j) { a.parentNode.setAttribute("aria-selected", j === i ? "true" : "false"); });
    cur = i;
    if (i >= 0) input.setAttribute("aria-activedescendant", items[i].parentNode.id); else input.removeAttribute("aria-activedescendant");
  }
  function show() {
    var q = fold(input.value.trim());
    list.textContent = ""; items = []; cur = -1;
    if (q.length < 2 || !data || !data.length) { close(); return; }
    var hits = data.filter(function (t) { return t.k.indexOf(q) >= 0; });
    hits.sort(function (a, b) {
      var pa = (" " + a.k).indexOf(" " + q) >= 0 ? 0 : 1, pb = (" " + b.k).indexOf(" " + q) >= 0 ? 0 : 1;
      return pa - pb || a.n.localeCompare(b.n);
    });
    hits.slice(0, 8).forEach(function (t, i) {
      var li = document.createElement("li"), a = document.createElement("a"), s = document.createElement("span");
      li.id = "find-o" + i; li.setAttribute("role", "option");
      a.href = t.u; a.tabIndex = -1; a.textContent = t.n;
      s.textContent = t.l; a.appendChild(s); li.appendChild(a); list.appendChild(li); items.push(a);
    });
    if (!items.length) {
      var e = document.createElement("li"); e.className = "none"; e.textContent = "No team found"; list.appendChild(e);
    }
    list.hidden = false; input.setAttribute("aria-expanded", "true");
  }
  input.addEventListener("focus", load);
  input.addEventListener("input", function () { load(); show(); });
  input.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!items.length) return;
      e.preventDefault();
      var n = items.length;
      mark(e.key === "ArrowDown" ? (cur + 1) % n : (cur <= 0 ? n - 1 : cur - 1));
    } else if (e.key === "Enter") {
      var a = items[cur >= 0 ? cur : 0];
      if (a) { e.preventDefault(); location.href = a.href; }
    } else if (e.key === "Escape") { close(); }
  });
  document.addEventListener("click", function (e) { if (!box.contains(e.target)) close(); });
})();
/* T-0737: «Argue with the numbers» strip. Sends the form to our own /feedback (same origin, JSON, no cookies:
   credentials "omit"; nothing kept in storage). Any failure (404 while the receiver is not routed, 5xx, network)
   shows a calm message in place; the page never reloads to an error page. Without JS the form posts natively. */
(function () {
  if (!window.fetch || !window.FormData || !window.URLSearchParams) return;
  var q = new URLSearchParams(location.search);
  /* T-0758: two strips per page (top and bottom), each form works on its own; «thanks» opens the top one. */
  Array.prototype.forEach.call(document.querySelectorAll("form[data-fb]"), function (f, idx) {
  var st = f.querySelector(".fb-status"), btn = f.querySelector("button[type=submit]");
  function show(ok, msg) {
    st.hidden = false;
    st.className = "fb-status " + (ok ? "fb-ok" : "fb-err");
    st.setAttribute("role", ok ? "status" : "alert");
    st.textContent = msg;
  }
  if (idx === 0 && q.get("feedback") === "thanks") {
    var d = f.closest("details");
    if (d) d.open = true;
    show(true, "Thank you, your answer has been sent. We read every reply.");
  }
  f.addEventListener("submit", function (e) {
    e.preventDefault();
    var data = {};
    new FormData(f).forEach(function (v, k) { if (typeof v === "string" && v.trim()) data[k] = v.trim(); });
    if (!data.answer && !data.text) { show(false, "Pick an answer or write a line first."); return; }
    if (q.get("utm_source")) data.utm_source = q.get("utm_source").slice(0, 100);
    if (q.get("gclid")) data.gclid = q.get("gclid").slice(0, 200);
    btn.disabled = true;
    fetch(f.getAttribute("action"), {method: "POST", credentials: "omit", headers: {"Content-Type": "application/json"},
                                     body: JSON.stringify(data)})
      .then(function (r) {
        if (!r.ok) throw new Error("status " + r.status);
        f.reset();
        show(true, "Thank you, your answer has been sent. We read every reply.");
      })
      .catch(function () {
        show(false, "Sorry, your answer was not sent. Please try again later; your text is kept above.");
      })
      .then(function () { btn.disabled = false; });
  });
  });
})();
/* T-0745 (owner Q-0412, T-0729 mock): on an ad visit (utm_source or gclid in the address) one card «What were you
   looking for?» right under the page head. One tap sends the page, the choice and the source to our own /feedback
   (same origin, JSON, credentials "omit", nothing kept in storage; failure → calm message in place, like the strip).
   The values are exactly the T-0675 receiver's LOOKING_FOR (match preview → "preview"). × closes the card. */
(function () {
  if (!window.fetch || !window.URLSearchParams) return;
  var q = new URLSearchParams(location.search), utm = q.get("utm_source"), gclid = q.get("gclid");
  if (!utm && !gclid) return;
  var h1 = document.querySelector("main h1");
  if (!h1) return;
  var OPTIONS = [["Corners", "corners"], ["Cards", "cards"], ["BTTS", "btts"], ["Match preview", "preview"], ["Other", "other"]];
  var card = document.createElement("section"), x = document.createElement("button"), p = document.createElement("p");
  var ch = document.createElement("div"), st = document.createElement("p"), btns = [];
  card.className = "ask"; card.id = "ask"; card.setAttribute("aria-labelledby", "ask-q");
  x.type = "button"; x.className = "ask-x"; x.setAttribute("aria-label", "Close"); x.textContent = "×";
  p.id = "ask-q"; p.className = "ask-q"; p.textContent = "What were you looking for?";
  ch.className = "ask-ch";
  st.className = "ask-status"; st.hidden = true; st.setAttribute("aria-live", "polite");
  function show(ok, msg) {
    st.hidden = false; st.className = "ask-status " + (ok ? "fb-ok" : "fb-err");
    st.setAttribute("role", ok ? "status" : "alert"); st.textContent = msg;
  }
  function send(value) {
    var data = {page: location.pathname, looking_for: value};
    if (utm) data.utm_source = utm.slice(0, 100);
    if (gclid) data.gclid = gclid.slice(0, 200);
    btns.forEach(function (b) { b.disabled = true; });
    fetch("/feedback", {method: "POST", credentials: "omit", headers: {"Content-Type": "application/json"},
                        body: JSON.stringify(data)})
      .then(function (r) {
        if (!r.ok) throw new Error("status " + r.status);
        ch.hidden = true;
        show(true, "Thanks, noted.");
      })
      .catch(function () {
        btns.forEach(function (b) { b.disabled = false; });
        show(false, "Sorry, your answer was not sent. Please try again later.");
      });
  }
  OPTIONS.forEach(function (o) {
    var b = document.createElement("button");
    b.type = "button"; b.textContent = o[0]; b.setAttribute("data-value", o[1]);
    b.addEventListener("click", function () { send(o[1]); });
    btns.push(b); ch.appendChild(b);
  });
  x.addEventListener("click", function () { card.parentNode.removeChild(card); });
  card.appendChild(x); card.appendChild(p); card.appendChild(ch); card.appendChild(st);
  var head = h1.closest(".pagehead, .who") || h1;
  head.parentNode.insertBefore(card, head.nextSibling);
})();
