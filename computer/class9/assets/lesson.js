/* Grade 9 Computer Science — Shared Classroom Slide & MCQ Engine */
(function(){
  var LESSONS = window.LESSONS || {};
  var MCQ = window.MCQ || {};
  var LETTERS = ["A","B","C","D"];

  var main = document.getElementById("main");
  if (!main) return;
  var slides = Array.prototype.slice.call(main.querySelectorAll(".slide"));
  var cur = 0;

  var totalMcqs = Object.keys(MCQ).length;
  var answeredMap = {};
  var scorePill = document.getElementById("scorePill");

  function updateScore() {
    if (!scorePill) return;
    var keys = Object.keys(answeredMap);
    var correct = keys.filter(function(k){ return answeredMap[k]; }).length;
    scorePill.textContent = "MCQs: " + correct + " / " + totalMcqs;
    var fin = document.getElementById("finalScore");
    if (fin) fin.textContent = correct + " / " + totalMcqs + " answered correctly (" + keys.length + " attempted)";
  }

  function buildMcq(s, key){
    var d = MCQ[key];
    if (!d) return;
    var num = key.replace(/^[cq]/i, "");
    var label = key.charAt(0).toLowerCase() === "q" ? ("Review MCQ " + num) : ("Checkpoint Question " + num);
    s.setAttribute("data-title", "MCQ: " + d.q);
    s.innerHTML =
      '<span class="q-tag">' + label + '</span>' +
      '<h2 class="q-text"></h2>' +
      '<div class="opts"></div>' +
      '<div class="explain" hidden></div>' +
      '<button class="ghost reset" type="button" hidden style="margin-top:.4em">Reset question</button>';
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
    s.querySelector(".reset").addEventListener("click", function(){ reset(s, key); });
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
    var good = (i === d.a);
    answeredMap[key] = good;
    updateScore();

    ex.className = "explain " + (good ? "good" : "bad");
    ex.innerHTML = "";
    var h = document.createElement("b");
    h.textContent = good ? "✓ Correct!" : "✗ Not quite. The correct answer is " + LETTERS[d.a] + ".";
    var p = document.createElement("span");
    p.textContent = d.e || "";
    ex.appendChild(h); ex.appendChild(p);
    ex.hidden = false;
    s.querySelector(".reset").hidden = false;
  }

  function reset(s, key){
    s._done = false;
    if (key) delete answeredMap[key];
    updateScore();
    s.querySelectorAll(".opt").forEach(function(b){ b.disabled = false; b.className = "opt"; });
    s.querySelector(".explain").hidden = true;
    s.querySelector(".reset").hidden = true;
  }

  slides.forEach(function(s){ if (s.dataset.q) buildMcq(s, s.dataset.q); });
  updateScore();

  function reserveAnswer(s){
    if (!s.dataset.q || s._done || !MCQ[s.dataset.q]) return function(){};
    var ex = s.querySelector(".explain"), rs = s.querySelector(".reset");
    var h0 = ex.hidden, r0 = rs.hidden, html0 = ex.innerHTML;
    ex.innerHTML = "<b>Not quite. The answer is A.</b><span></span>";
    ex.lastChild.textContent = MCQ[s.dataset.q].e || "";
    ex.hidden = false; rs.hidden = false;
    return function(){ ex.hidden = h0; rs.hidden = r0; ex.innerHTML = html0; };
  }

  function fitSlide(){
    var s = slides[cur];
    if (!s) return;
    if (window.innerWidth <= 768) {
      s.style.fontSize = "";
      return;
    }
    var base = parseFloat(getComputedStyle(document.body).fontSize) || 20;
    var lo = Math.max(11, base * 0.45), hi = base * 1.8;
    var restore = reserveAnswer(s);
    function fits(px){
      s.style.fontSize = px + "px";
      if (s.offsetHeight > main.clientHeight + 1) return false;
      if (s.scrollWidth > s.clientWidth + 1) return false;
      var sc = s.querySelectorAll(".scroll, .code, pre.code");
      for (var k = 0; k < sc.length; k++) if (sc[k].scrollWidth > sc[k].clientWidth + 1) return false;
      return true;
    }
    var best;
    if (fits(hi)) best = hi;
    else if (!fits(lo)) best = lo;
    else {
      for (var n = 0; n < 12; n++) {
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
  document.addEventListener("fullscreenchange", function(){
    document.documentElement.classList.toggle("fs", !!document.fullscreenElement);
    setTimeout(refit, 120);
    setTimeout(refit, 450);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);

  function show(idx, skipPush){
    if (idx < 0) idx = 0;
    if (idx >= slides.length) idx = slides.length - 1;
    slides[cur].classList.remove("active");
    cur = idx;
    var s = slides[cur];
    s.classList.add("active");
    main.scrollTop = 0;
    fitSlide();

    var l = s.dataset.lesson || "0";
    document.body.setAttribute("data-lesson", l);
    document.querySelectorAll(".sel button").forEach(function(b){
      b.classList.toggle("on", b.dataset.l === l);
    });

    document.getElementById("count").textContent = (cur + 1) + " / " + slides.length;
    document.getElementById("bar").style.width = (((cur + 1) / slides.length) * 100) + "%";
    document.getElementById("prevBtn").disabled = (cur === 0);
    document.getElementById("nextBtn").disabled = (cur === slides.length - 1);

    if (!skipPush) {
      try { history.replaceState(null, "", "#" + (cur + 1)); } catch(e){}
    }
  }

  function fromHash(){
    var m = location.hash.match(/^#(\d+)$/);
    if (m) {
      var n = parseInt(m[1], 10) - 1;
      if (n >= 0 && n < slides.length) return n;
    }
    return 0;
  }

  document.getElementById("prevBtn").addEventListener("click", function(){ show(cur - 1); });
  document.getElementById("nextBtn").addEventListener("click", function(){ show(cur + 1); });

  document.querySelectorAll(".sel button").forEach(function(b){
    b.addEventListener("click", function(){
      var targetL = b.dataset.l;
      for (var i = 0; i < slides.length; i++) {
        if ((slides[i].dataset.lesson || "0") === targetL) { show(i); return; }
      }
    });
  });

  document.querySelectorAll("button[data-go]").forEach(function(b){
    b.addEventListener("click", function(){
      var v = b.dataset.go;
      if (/^L\d+$/i.test(v)) {
        var lNum = v.slice(1);
        for (var i = 0; i < slides.length; i++) {
          if ((slides[i].dataset.lesson || "0") === lNum) { show(i); return; }
        }
      } else {
        var targetIdx = parseInt(v, 10);
        if (!isNaN(targetIdx) && targetIdx >= 0 && targetIdx < slides.length) show(targetIdx);
      }
    });
  });

  var toc = document.getElementById("toc");
  var panel = document.getElementById("tocPanel");
  function buildToc(){
    panel.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--line);padding-bottom:.5em"><b>Contents (' + slides.length + ' slides)</b><button class="ghost" id="tocClose" type="button">Close (Esc)</button></div>';
    var last = null;
    slides.forEach(function(s, i){
      var l = s.dataset.lesson || "0";
      if (l !== last) {
        var h = document.createElement("h3");
        h.textContent = LESSONS[l] || ("Section " + l);
        panel.appendChild(h);
        last = l;
      }
      var b = document.createElement("button");
      b.type = "button";
      b.className = "toc-item" + (s.dataset.q ? " q" : "") + (i === cur ? " now" : "");
      var n = document.createElement("span"); n.className = "n"; n.textContent = i + 1;
      var t = document.createElement("span");
      t.textContent = s.dataset.title || (s.dataset.q ? ("MCQ: " + (MCQ[s.dataset.q] ? MCQ[s.dataset.q].q.substring(0, 48) : "Question")) : ("Slide " + (i + 1)));
      b.appendChild(n); b.appendChild(t);
      b.addEventListener("click", function(){ toc.hidden = true; show(i); });
      panel.appendChild(b);
    });
    document.getElementById("tocClose").addEventListener("click", function(){ toc.hidden = true; });
  }

  document.getElementById("tocBtn").addEventListener("click", function(){ buildToc(); toc.hidden = false; });
  toc.addEventListener("click", function(e){ if (e.target === toc) toc.hidden = true; });

  var fsBtn = document.getElementById("fsBtn");
  fsBtn.addEventListener("click", function(){
    if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(function(){});
    else document.exitFullscreen().catch(function(){});
  });

  document.addEventListener("keydown", function(e){
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.isContentEditable) return;
    if (document.getElementById("cmtDrawer") && document.getElementById("cmtDrawer").contains(e.target)) return;

    if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") {
      e.preventDefault(); show(cur + 1);
    } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
      e.preventDefault(); show(cur - 1);
    } else if (e.key === "Home") {
      e.preventDefault(); show(0);
    } else if (e.key === "End") {
      e.preventDefault(); show(slides.length - 1);
    } else if (e.key === "t" || e.key === "T") {
      if (toc.hidden) { buildToc(); toc.hidden = false; } else toc.hidden = true;
    } else if (e.key === "Escape") {
      toc.hidden = true;
    } else if (e.key === "f" || e.key === "F") {
      fsBtn.click();
    } else {
      var s = slides[cur];
      if (s && s.dataset.q) {
        var idx = -1;
        if (e.key === "1" || e.key === "a" || e.key === "A") idx = 0;
        else if (e.key === "2" || e.key === "b" || e.key === "B") idx = 1;
        else if (e.key === "3" || e.key === "c" || e.key === "C") idx = 2;
        else if (e.key === "4" || e.key === "d" || e.key === "D") idx = 3;
        if (idx > -1) {
          var b = s.querySelectorAll(".opt")[idx];
          if (b && !b.disabled) b.click();
        }
      }
    }
  });

  var startX = 0, startY = 0;
  main.addEventListener("touchstart", function(e){
    if (!e.touches || !e.touches[0]) return;
    startX = e.touches[0].clientX; startY = e.touches[0].clientY;
  }, {passive: true});
  main.addEventListener("touchend", function(e){
    if (!e.changedTouches || !e.changedTouches[0]) return;
    var dx = e.changedTouches[0].clientX - startX;
    var dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx < 0) show(cur + 1); else show(cur - 1);
    }
  }, {passive: true});

  window.addEventListener("popstate", function(){ show(fromHash(), true); });
  show(fromHash(), true);
})();
