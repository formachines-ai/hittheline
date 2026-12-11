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
  var f = document.querySelector("form[data-fb]");
  if (!f || !window.fetch || !window.FormData || !window.URLSearchParams) return;
  var st = f.querySelector(".fb-status"), btn = f.querySelector("button[type=submit]");
  var q = new URLSearchParams(location.search);
  function show(ok, msg) {
    st.hidden = false;
    st.className = "fb-status " + (ok ? "fb-ok" : "fb-err");
    st.setAttribute("role", ok ? "status" : "alert");
    st.textContent = msg;
  }
  if (q.get("feedback") === "thanks") {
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
})();
