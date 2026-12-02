// Shared behaviour for the workshop guide. No tracking, no external requests.
(function () {
  var PAGES = [
    { id: "scripting", href: "scripting.html", label: "Script" },
    { id: "voice-images", href: "voice-images.html", label: "Voice and images" },
    { id: "filming", href: "filming.html", label: "Film yourself" },
    { id: "editing", href: "editing.html", label: "Edit" }
  ];
  var store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem("hvg:" + k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem("hvg:" + k, JSON.stringify(v)); } catch (e) {} }
  };
  var here = document.body.dataset.page || "home";

  // top navigation
  var top = document.createElement("header");
  top.className = "top";
  var links = PAGES.map(function (p, i) {
    var done = store.get("done:" + p.id);
    return '<a href="' + p.href + '" class="' + (p.id === here ? "on " : "") + (done ? "done" : "") + '"><b>' + (done ? "✓" : i + 1) + "</b><span>" + p.label + "</span></a>";
  }).join("");
  top.innerHTML = '<div class="wrap wide"><a class="brand" href="index.html">Research <span>on camera</span></a><nav class="steps-nav" aria-label="Workshops">' + links + '</nav></div><div class="bar"></div>';
  document.body.prepend(top);
  var bar = top.querySelector(".bar");
  function onScroll() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
  }
  document.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // home page: mark finished workshops
  document.querySelectorAll(".path a[data-id]").forEach(function (a) {
    if (store.get("done:" + a.dataset.id)) a.classList.add("done");
  });

  // copy buttons
  document.querySelectorAll(".prompt").forEach(function (box) {
    if (box.dataset.nocopy !== undefined) return;
    var b = document.createElement("button");
    b.className = "copy"; b.type = "button"; b.textContent = "Copy";
    b.addEventListener("click", function () {
      var clone = box.cloneNode(true);
      clone.querySelectorAll(".copy, .label").forEach(function (n) { n.remove(); });
      var text = clone.textContent.trim();
      var ok = function () { b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy"; }, 1500); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, function () {});
      else { var t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); ok(); }
    });
    box.appendChild(b);
  });

  // checklists (saved in this browser only)
  document.querySelectorAll(".check").forEach(function (list) {
    var key = "check:" + here + ":" + (list.dataset.key || "main");
    var saved = store.get(key) || [];
    var boxes = list.querySelectorAll("input[type=checkbox]");
    var out = document.querySelector('[data-progress="' + (list.dataset.key || "main") + '"]');
    function update() {
      var state = [].map.call(boxes, function (c) { return c.checked; });
      store.set(key, state);
      var n = state.filter(Boolean).length;
      if (out) out.textContent = n + " of " + boxes.length + " done" + (n === boxes.length ? ". You are ready for the next step." : "");
      if (list.dataset.final !== undefined) store.set("done:" + here, n === boxes.length);
    }
    boxes.forEach(function (c, i) { c.checked = !!saved[i]; c.addEventListener("change", update); });
    update();
  });

  // guess-the-audience quiz
  document.querySelectorAll(".guess article").forEach(function (art) {
    var reveal = art.querySelector(".reveal");
    art.querySelectorAll("button.opt").forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.dataset.ok !== undefined) { b.classList.add("right"); reveal.classList.add("show"); }
        else b.classList.add("wrong");
      });
    });
  });

  // before / after switchers
  document.querySelectorAll(".ba").forEach(function (ba) {
    ba.querySelectorAll(".tabs button").forEach(function (b) {
      b.addEventListener("click", function () {
        ba.dataset.v = b.dataset.v;
        ba.querySelectorAll(".tabs button").forEach(function (x) { x.classList.toggle("on", x === b); });
      });
    });
  });

  // prompt builders: fields with data-f fill a template with {name} slots
  document.querySelectorAll(".builder").forEach(function (form) {
    var out = document.getElementById(form.dataset.out);
    var tpl = document.getElementById(form.dataset.tpl).textContent;
    var fields = form.querySelectorAll("[data-f]");
    var key = "builder:" + form.dataset.out;
    var saved = store.get(key) || {};
    function render() {
      var vals = {};
      fields.forEach(function (f) { vals[f.dataset.f] = f.value.trim(); });
      store.set(key, vals);
      var html = tpl.replace(/\{(\w+)\}/g, function (_, k) {
        var v = vals[k] || ("[" + (form.querySelector('[data-f="' + k + '"]').dataset.empty || k) + "]");
        return "<mark>" + v.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</mark>";
      });
      var btn = out.querySelector(".copy");
      out.innerHTML = '<span class="label">Your prompt</span>' + html.trim();
      if (btn) out.appendChild(btn);
    }
    fields.forEach(function (f) { if (saved[f.dataset.f]) f.value = saved[f.dataset.f]; f.addEventListener("input", render); });
    render();
  });

  // script length meter
  var draft = document.getElementById("draft");
  if (draft) {
    var w = document.getElementById("m-words"), s = document.getElementById("m-secs"), v = document.getElementById("m-verdict");
    draft.value = store.get("draft") || "";
    var meter = function () {
      var n = (draft.value.trim().match(/\S+/g) || []).length;
      var secs = Math.round(n / 2.5);
      store.set("draft", draft.value);
      w.textContent = n; s.textContent = secs + " s";
      v.textContent = n === 0 ? "Paste a script to check its length." : secs <= 45 ? "Short and punchy. Good for a reel." : secs <= 65 ? "Right around one minute." : secs <= 95 ? "Over a minute. Fine for an explainer, long for a reel." : "Long. Decide what to cut before you record.";
    };
    draft.addEventListener("input", meter); meter();
  }
})();
