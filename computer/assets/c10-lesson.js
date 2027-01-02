/* Grade 10 Computer Science — Shared Slide Deck & MCQ Engine */
(function(){
  var LESSONS = window.LESSONS || {};
  var MCQ = window.MCQ || {};
  var SELS = window.SELS || [];
  var CODE_LANG = (document.body && document.body.getAttribute("data-code")) || "sql";
  var LETTERS = ["A","B","C","D"];

  var main = document.getElementById("main");
  if (!main) return;
  var slides = Array.prototype.slice.call(main.querySelectorAll(".slide"));
  var cur = 0;
  var updatingHash = false;

  function buildMcq(s, key){
    var d = MCQ[key];
    if (!d) return;
    s.dataset.title = "Checkpoint";
    s.setAttribute("data-title", "Checkpoint: " + d.q);
    var html = '<span class="q-tag">Checkpoint</span><h2 class="q-text"></h2><div class="opts"></div><div class="explain" hidden></div><button class="ghost reset" type="button" hidden>Reset question</button>';
    s.innerHTML = html;
    s.querySelector(".q-text").textContent = d.q;
    var box = s.querySelector(".opts");
    d.o.forEach(function(t, i){
      var b = document.createElement("button");
      b.type = "button"; b.className = "opt"; b.dataset.i = i;
      var k = document.createElement("span"); k.className = "k"; k.textContent = LETTERS[i];
      var tx = document.createElement("span"); tx.textContent = t;
      b.appendChild(k); b.appendChild(tx);
      b.addEventListener("click", function(){ answer(s, key, i); });
      box.appendChild(b);
    });
    s.querySelector(".reset").addEventListener("click", function(){ reset(s); });
  }

  function answer(s, key, i){
    if (s._done) return;
    s._done = true;
    var d = MCQ[key];
    var opts = s.querySelectorAll(".opt");
    opts.forEach(function(b, j){
      b.disabled = true;
      if (j === d.a) b.classList.add("correct");
      else if (j === i) b.classList.add("wrong");
      else b.classList.add("dim");
    });
    var ex = s.querySelector(".explain");
    var good = i === d.a;
    ex.className = "explain " + (good ? "good" : "bad");
    ex.innerHTML = "";
    var h = document.createElement("b"); h.textContent = good ? "Correct" : "Not quite. The answer is " + LETTERS[d.a] + ".";
    var p = document.createElement("span"); p.textContent = d.e;
    ex.appendChild(h); ex.appendChild(p);
    ex.hidden = false;
    var rs = s.querySelector(".reset");
    if (rs) rs.hidden = false;
  }

  function reset(s){
    s._done = false;
    s.querySelectorAll(".opt").forEach(function(b){ b.disabled = false; b.className = "opt"; });
    var ex = s.querySelector(".explain");
    if (ex) ex.hidden = true;
    var rs = s.querySelector(".reset");
    if (rs) rs.hidden = true;
  }

  slides.forEach(function(s){ if (s.dataset.q) buildMcq(s, s.dataset.q); });

  function goLesson(l){
    var target = String(l);
    for (var i = 0; i < slides.length; i++) {
      if (String(slides[i].dataset.lesson || "0") === target) { show(i); return; }
    }
  }

  if (CODE_LANG !== "none") {
    document.querySelectorAll("pre.code").forEach(function(c){
      var t = c.textContent.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
      if (CODE_LANG === "python") {
        c.innerHTML = t.replace(/\b(def|class|import|from|if|elif|else|while|for|in|return|print|input|len|range|append|insert|sum|min|max|get|keys|values|del|True|False|None|and|or|not|abs|pow|sqrt|int|float|str|list|dict|break|continue)\b/g,"<b>$1</b>");
      } else {
        c.innerHTML = t.replace(/\b(CREATE|DATABASE|TABLE|USE|DROP|ALTER|ADD|MODIFY|COLUMN|RENAME|TO|TRUNCATE|INSERT|INTO|VALUES|SELECT|FROM|WHERE|LIKE|ORDER|BY|ASC|DESC|UPDATE|SET|DELETE|NOT|NULL|UNIQUE|CHECK|DEFAULT|PRIMARY|KEY|AND|OR|BETWEEN|IN|IS|GROUP|HAVING|AS|INT|VARCHAR|DATE)\b/g,"<b>$1</b>");
      }
    });
  }

  var selBox = document.getElementById("sel");
  var selBtns = [];
  if (selBox && SELS.length) {
    selBtns = SELS.map(function(x){
      var b = document.createElement("button");
      b.type = "button"; b.dataset.l = x[0]; b.textContent = x[1]; b.title = LESSONS[x[0]] || "";
      b.addEventListener("click", function(){ goLesson(x[0]); });
      selBox.appendChild(b);
      return b;
    });
  } else if (selBox) {
    selBtns = Array.prototype.slice.call(selBox.querySelectorAll("button[data-l]"));
    selBtns.forEach(function(b){
      b.addEventListener("click", function(){ goLesson(b.dataset.l); });
    });
  }

  document.querySelectorAll("[data-go]").forEach(function(b){
    b.addEventListener("click", function(){ goLesson(b.dataset.go); });
  });

  slides.forEach(function(s){
    var r = s.querySelector("[data-reveal]");
    if (r) r.addEventListener("click", function(){
      var on = s.classList.toggle("shown");
      r.textContent = on ? "Hide answers" : "Show answers";
    });
  });

  var count = document.getElementById("count");
  var bar = document.getElementById("bar");
  var prev = document.getElementById("prev");
  var next = document.getElementById("next");

  function reserveAnswer(s){
    if (!s.dataset.q || s._done) return function(){};
    var ex = s.querySelector(".explain"), rs = s.querySelector(".reset");
    if (!ex || !rs) return function(){};
    var h0 = ex.hidden, r0 = rs.hidden, html0 = ex.innerHTML;
    ex.innerHTML = "<b>Not quite. The answer is A.</b><span></span>";
    ex.lastChild.textContent = MCQ[s.dataset.q].e;
    ex.hidden = false; rs.hidden = false;
    return function(){ ex.hidden = h0; rs.hidden = r0; ex.innerHTML = html0; };
  }

  function fitSlide(){
    var s = slides[cur];
    if (!s) return;
    if (s.classList.contains("ddl-sheet-slide") || window.innerWidth <= 768) {
      s.style.fontSize = "";
      return;
    }
    var base = parseFloat(getComputedStyle(document.body).fontSize) || 20;
    var lo = Math.max(14, base * 0.6), hi = base * 1.8;
    var restore = reserveAnswer(s);
    function fits(px){
      s.style.fontSize = px + "px";
      if (s.offsetHeight > main.clientHeight + 1) return false;
      if (s.scrollWidth > s.clientWidth + 1) return false;
      var sc = s.querySelectorAll(".scroll, .code");
      for (var k = 0; k < sc.length; k++) if (sc[k].scrollWidth > sc[k].clientWidth + 1) return false;
      return true;
    }
    var best;
    if (fits(hi)) best = hi;
    else if (!fits(lo)) best = lo;
    else {
      for (var n = 0; n < 10; n++) {
        var mid = (lo + hi) / 2;
        if (fits(mid)) lo = mid; else hi = mid;
      }
      best = lo;
    }
    s.style.fontSize = best + "px";
    restore();
  }

  var fitTimer = null;
  function refit(){ cancelAnimationFrame(fitTimer); fitTimer = requestAnimationFrame(fitSlide); }
  window.addEventListener("resize", refit);
  document.addEventListener("fullscreenchange", function(){ setTimeout(refit, 120); setTimeout(refit, 600); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);

  function show(i, skipHash){
    if (!slides.length) return;
    cur = Math.max(0, Math.min(slides.length - 1, i));
    slides.forEach(function(s, j){ s.classList.toggle("active", j === cur); });
    var l = slides[cur].dataset.lesson || "0";
    document.body.dataset.lesson = l;
    selBtns.forEach(function(b){ b.classList.toggle("on", b.dataset.l === l); });
    if (count) count.textContent = (cur + 1) + " / " + slides.length;
    if (bar) bar.style.width = (((cur + 1) / slides.length) * 100) + "%";
    if (prev) prev.disabled = cur === 0;
    if (next) next.disabled = cur === slides.length - 1;
    main.scrollTop = 0;
    fitSlide();
    if (!skipHash) {
      try {
        updatingHash = true;
        history.replaceState(null, "", "#slide-" + (cur + 1));
        setTimeout(function(){ updatingHash = false; }, 0);
      } catch(e){ updatingHash = false; }
    }
  }

  if (prev) prev.addEventListener("click", function(){ show(cur - 1); });
  if (next) next.addEventListener("click", function(){ show(cur + 1); });

  function fromHash(){
    var m = location.hash.match(/^#slide-(\d+)$/);
    return m ? Math.max(0, Math.min(slides.length - 1, parseInt(m[1], 10) - 1)) : 0;
  }
  window.addEventListener("hashchange", function(){ if (!updatingHash) show(fromHash(), true); });

  /* contents panel */
  var toc = document.getElementById("toc"), tocPanel = document.getElementById("tocPanel");
  function buildToc(){
    if (!tocPanel) return;
    var byL = {};
    slides.forEach(function(s, i){
      var l = s.dataset.lesson || "0";
      (byL[l] = byL[l] || []).push({ i: i, title: s.dataset.title || ("Slide " + (i + 1)), q: !!s.dataset.q });
    });
    tocPanel.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--line);padding-bottom:.4em"><b>All slides (' + slides.length + ')</b><button class="ghost" id="tocClose" type="button">Close</button></div>';
    Object.keys(byL).forEach(function(l){
      var g = document.createElement("div"); g.className = "toc-group";
      var h = document.createElement("h4"); h.textContent = LESSONS[l] || ("Section " + l); g.appendChild(h);
      byL[l].forEach(function(item){
        var b = document.createElement("button"); b.type = "button";
        b.className = "toc-item" + (item.q ? " q" : "") + (item.i === cur ? " now" : "");
        b.innerHTML = '<span class="n">' + (item.i + 1) + '</span><span></span>';
        b.lastChild.textContent = item.title;
        b.addEventListener("click", function(){ if (toc) toc.hidden = true; show(item.i); });
        g.appendChild(b);
      });
      tocPanel.appendChild(g);
    });
    var tc = document.getElementById("tocClose");
    if (tc) tc.addEventListener("click", function(){ if (toc) toc.hidden = true; });
  }
  var tocBtn = document.getElementById("tocBtn");
  if (tocBtn && toc) tocBtn.addEventListener("click", function(){ buildToc(); toc.hidden = false; });
  if (toc) toc.addEventListener("click", function(e){ if (e.target === toc) toc.hidden = true; });

  /* full-screen toggle */
  var fsBtn = document.getElementById("fsBtn"), fsExit = document.getElementById("fsExit");
  function toggleFs(){
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      var el = document.documentElement;
      if (el.requestFullscreen) el.requestFullscreen();
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      document.body.classList.add("fs");
    } else {
      if (document.exitFullscreen) document.exitFullscreen();
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      document.body.classList.remove("fs");
    }
  }
  if (fsBtn) fsBtn.addEventListener("click", toggleFs);
  if (fsExit) fsExit.addEventListener("click", toggleFs);
  function syncFs(){
    var on = !!(document.fullscreenElement || document.webkitFullscreenElement);
    document.body.classList.toggle("fs", on);
    if (fsBtn) fsBtn.textContent = on ? "Exit full screen" : "Full screen";
  }
  document.addEventListener("fullscreenchange", syncFs);
  document.addEventListener("webkitfullscreenchange", syncFs);

  /* touch swipe */
  var tx = null, ty = null;
  main.addEventListener("touchstart", function(e){
    if (e.touches.length !== 1 || e.target.closest(".scroll, .code, .idle, input, textarea, button")) { tx = null; return; }
    tx = e.touches[0].clientX; ty = e.touches[0].clientY;
  }, { passive: true });
  main.addEventListener("touchend", function(e){
    if (tx === null) return;
    var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; tx = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) show(cur + (dx < 0 ? 1 : -1));
  }, { passive: true });

  /* keyboard */
  document.addEventListener("keydown", function(e){
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.isContentEditable) return;
    if (document.getElementById("cmtDrawer") && document.getElementById("cmtDrawer").contains(e.target)) return;
    if (toc && !toc.hidden) { if (e.key === "Escape") toc.hidden = true; return; }
    if (e.key === "Escape" && (document.fullscreenElement || document.webkitFullscreenElement)) { toggleFs(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    if (k === "ArrowRight" || k === "PageDown" || k === " ") { e.preventDefault(); show(cur + 1); }
    else if (k === "ArrowLeft" || k === "PageUp") { e.preventDefault(); show(cur - 1); }
    else if (k === "Home") { e.preventDefault(); show(0); }
    else if (k === "End") { e.preventDefault(); show(slides.length - 1); }
    else if (k === "f" || k === "F") { e.preventDefault(); toggleFs(); }
    else if (k === "t" || k === "T") { e.preventDefault(); if (toc) { buildToc(); toc.hidden = false; } }
    else {
      var s = slides[cur];
      if (s && s.dataset.q) {
        var idx = "1234".indexOf(k);
        if (idx === -1) idx = "abcd".indexOf(k.toLowerCase());
        if (idx > -1) { var b = s.querySelectorAll(".opt")[idx]; if (b && !b.disabled) b.click(); }
      }
    }
  });

  window.goLesson = goLesson;
  window.show = show;
  window.slides = slides;

  show(fromHash(), true);
})();
