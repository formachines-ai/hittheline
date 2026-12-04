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
