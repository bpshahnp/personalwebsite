/* ============================================================
   comments.js  — Slide Comments Widget
   Loads a floating comment panel for Computer Science slide pages.
   Requires: Firebase compat SDK (auth + firestore) already loaded.

   Usage: add the following just before </body> in a slide HTML file:
     <script src="../../../js/comments.js"></script>
     (adjust relative path depth as needed)
   ============================================================ */

(function () {
  'use strict';

  /* ── 1. Derive a stable page key from the URL path ─────────────── */
  var pageKey = location.pathname
    .replace(/^\//, '')
    .replace(/\.html$/, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_');

  /* ── 2. Inject CSS ──────────────────────────────────────────────── */
  var style = document.createElement('style');
  style.textContent = [
    '/* ===== Comments Glassmorphism Floating Button & Transparent Drawer ===== */',
    '#cmtToggle{position:fixed;bottom:calc(env(safe-area-inset-bottom,0px)+18px);right:max(18px,env(safe-area-inset-right,0px));z-index:200;',
    '  display:flex;align-items:center;justify-content:center;gap:.4em;',
    '  background:rgba(26,79,176,0.65);color:#fff;border:1px solid rgba(255,255,255,0.4);border-radius:999px;',
    '  padding:.55em 1em;font:700 .82em/1 system-ui,-apple-system,sans-serif;cursor:pointer;',
    '  backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);',
    '  box-shadow:0 8px 24px rgba(15,27,58,0.22);transition:all .2s ease;}',
    '#cmtToggle:hover{background:rgba(26,79,176,0.85);transform:translateY(-2px);box-shadow:0 12px 28px rgba(15,27,58,0.3);}',
    '#cmtToggle svg{width:1.25em;height:1.25em;flex:none;stroke-width:2.2;}',
    '#cmtBadge{background:#fff;color:#1a4fb0;border-radius:99px;padding:.1em .45em;font-size:.82em;font-weight:800;min-width:1.2em;text-align:center;display:none;box-shadow:0 2px 6px rgba(0,0,0,0.15);}',
    '#cmtBadge.show{display:inline-block;}',

    '#cmtDrawer{position:fixed;bottom:0;right:0;left:0;z-index:300;',
    '  transform:translateY(100%);transition:transform .3s cubic-bezier(.4,0,.2,1);',
    '  background:rgba(255,255,255,0.78);border-top:1px solid rgba(205,215,234,0.7);border-radius:18px 18px 0 0;',
    '  backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);',
    '  box-shadow:0 -10px 35px rgba(15,27,58,0.14);display:flex;flex-direction:column;max-height:75vh;',
    '  padding-bottom:env(safe-area-inset-bottom,0px);}',
    '#cmtDrawer.open{transform:translateY(0);}',
    '@media(min-width:720px){',
    '  #cmtDrawer{left:auto;right:max(18px,env(safe-area-inset-right,0px));bottom:calc(env(safe-area-inset-bottom,0px)+68px);',
    '    width:390px;border:1px solid rgba(255,255,255,0.6);border-radius:16px;max-height:72vh;',
    '    box-shadow:0 18px 45px rgba(15,27,58,0.18);}}',

    '#cmtHeader{display:flex;align-items:center;gap:.6em;padding:.75em 1.1em .65em;border-bottom:1px solid rgba(205,215,234,0.45);flex:none;}',
    '#cmtHeader h2{margin:0;font:800 .95em system-ui,-apple-system,sans-serif;color:#0f1a35;flex:1;letter-spacing:-0.01em;}',
    '#cmtClose{background:rgba(0,0,0,0.06);border:0;cursor:pointer;color:#475674;font-size:1.1em;line-height:1;width:1.8em;height:1.8em;display:grid;place-items:center;border-radius:50%;transition:background .15s;}',
    '#cmtClose:hover{background:rgba(0,0,0,0.12);color:#0f1a35;}',

    '#cmtList{flex:1;overflow-y:auto;padding:.75em 1.1em;display:flex;flex-direction:column;gap:.7em;}',
    '#cmtList .cmt-empty{text-align:center;color:#6b7c9e;font-size:.9em;margin:auto;padding:1.6em 0;}',
    '.cmt-item{background:rgba(255,255,255,0.65);border:1px solid rgba(255,255,255,0.7);border-radius:.65em;padding:.65em .9em;font-size:.88em;line-height:1.45;box-shadow:0 2px 8px rgba(15,27,58,0.04);}',
    '.cmt-item .cmt-meta{display:flex;justify-content:space-between;align-items:center;gap:.5em;margin-bottom:.25em;}',
    '.cmt-item .cmt-name{font-weight:700;color:#1a4fb0;}',
    '.cmt-item .cmt-time{color:#8898b8;font-size:.8em;white-space:nowrap;}',
    '.cmt-item .cmt-text{color:#0f1a35;white-space:pre-wrap;word-break:break-word;}',
    '.cmt-item .cmt-del{background:transparent;border:0;color:#b3261e;cursor:pointer;font-size:.85em;padding:.1em .35em;border-radius:.25em;opacity:.7;}',
    '.cmt-item .cmt-del:hover{opacity:1;background:rgba(179,38,30,0.1);}',

    '#cmtForm{flex:none;border-top:1px solid rgba(205,215,234,0.45);padding:.7em 1.1em;background:rgba(255,255,255,0.4);border-radius:0 0 16px 16px;}',
    '#cmtAuthMsg{font-size:.82em;color:#556585;text-align:center;padding:.2em 0 .4em;}',
    '#cmtAuthMsg a{color:#1a4fb0;font-weight:700;text-decoration:none;}',
    '#cmtNameRow{display:flex;gap:.5em;margin-bottom:.45em;}',
    '#cmtNameInput{flex:1;border:1px solid rgba(201,212,230,0.8);border-radius:.5em;padding:.4em .65em;font:inherit;font-size:.88em;color:#0f1a35;background:rgba(255,255,255,0.85);min-width:0;outline:none;transition:border-color .15s;}',
    '#cmtNameInput:focus{border-color:#1a4fb0;background:#fff;}',
    '#cmtTextarea{width:100%;box-sizing:border-box;border:1px solid rgba(201,212,230,0.8);border-radius:.5em;padding:.45em .65em;font:inherit;font-size:.88em;color:#0f1a35;background:rgba(255,255,255,0.85);resize:vertical;min-height:62px;max-height:140px;outline:none;display:block;transition:border-color .15s;}',
    '#cmtTextarea:focus{border-color:#1a4fb0;background:#fff;}',
    '#cmtSubmit{margin-top:.45em;background:#1a4fb0;color:#fff;border:0;border-radius:.5em;padding:.45em 1.2em;font:700 .88em system-ui,-apple-system,sans-serif;cursor:pointer;float:right;box-shadow:0 3px 8px rgba(26,79,176,0.25);transition:background .15s;}',
    '#cmtSubmit:hover{background:#0f3a9a;}',
    '#cmtSubmit:disabled{opacity:.5;cursor:default;}',
    '#cmtErr{color:#b3261e;font-size:.8em;margin-top:.3em;clear:both;}',
    '#cmtScrim{position:fixed;inset:0;z-index:299;background:rgba(15,26,53,0.25);backdrop-filter:blur(2px);-webkit-backdrop-filter:blur(2px);display:none;}',
    '#cmtScrim.open{display:block;}',
    '@media(min-width:720px){#cmtScrim{display:none!important;}}',
  ].join('\n');
  document.head.appendChild(style);

  /* ── 3. Inject HTML ─────────────────────────────────────────────── */
  var html = [
    '<!-- Comment toggle button -->',
    '<button id="cmtToggle" aria-label="Open comments" aria-expanded="false">',
    '  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
    '    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    '  </svg>',
    '  Comments <span id="cmtBadge"></span>',
    '</button>',

    '<!-- Mobile backdrop scrim -->',
    '<div id="cmtScrim"></div>',

    '<!-- Comment drawer panel -->',
    '<div id="cmtDrawer" role="dialog" aria-label="Comments" aria-hidden="true">',
    '  <div id="cmtHeader">',
    '    <h2>Comments</h2>',
    '    <button id="cmtClose" aria-label="Close comments">✕</button>',
    '  </div>',
    '  <div id="cmtList"><p class="cmt-empty">Loading comments…</p></div>',
    '  <div id="cmtForm">',
    '    <div id="cmtAuthMsg"></div>',
    '    <div id="cmtNameRow" style="display:none">',
    '      <input id="cmtNameInput" type="text" placeholder="Your name (optional)" maxlength="40">',
    '    </div>',
    '    <textarea id="cmtTextarea" placeholder="Write a comment…" maxlength="1000" rows="2" style="display:none"></textarea>',
    '    <button id="cmtSubmit" type="button" style="display:none">Post</button>',
    '    <div id="cmtErr"></div>',
    '  </div>',
    '</div>',
  ].join('\n');

  var tmp = document.createElement('div');
  tmp.innerHTML = html;
  while (tmp.firstChild) document.body.appendChild(tmp.firstChild);

  /* ── 4. Grab elements ───────────────────────────────────────────── */
  var toggle   = document.getElementById('cmtToggle');
  var drawer   = document.getElementById('cmtDrawer');
  var scrim    = document.getElementById('cmtScrim');
  var close    = document.getElementById('cmtClose');
  var list     = document.getElementById('cmtList');
  var authMsg  = document.getElementById('cmtAuthMsg');
  var nameRow  = document.getElementById('cmtNameRow');
  var nameInput= document.getElementById('cmtNameInput');
  var textarea = document.getElementById('cmtTextarea');
  var submit   = document.getElementById('cmtSubmit');
  var errEl    = document.getElementById('cmtErr');
  var badge    = document.getElementById('cmtBadge');

  /* ── 5. Open / close ────────────────────────────────────────────── */
  function openDrawer() {
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    scrim.classList.add('open');
    toggle.setAttribute('aria-expanded', 'true');
  }
  function closeDrawer() {
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    scrim.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  }
  toggle.addEventListener('click', function() {
    drawer.classList.contains('open') ? closeDrawer() : openDrawer();
  });
  close.addEventListener('click', closeDrawer);
  scrim.addEventListener('click', closeDrawer);

  /* ── 6. Firebase integration ────────────────────────────────────── */
  function waitForFirebase(cb) {
    if (typeof firebase !== 'undefined' && firebase.firestore) { cb(); return; }
    var t = setInterval(function() {
      if (typeof firebase !== 'undefined' && firebase.firestore) {
        clearInterval(t); cb();
      }
    }, 100);
  }

  waitForFirebase(function() {
    var db   = firebase.firestore();
    var auth = firebase.auth();
    var col  = db.collection('slideComments').doc(pageKey).collection('comments');
    var currentUser = null;
    var adminEmails = typeof ADMIN_EMAILS !== 'undefined' ? ADMIN_EMAILS : [];

    /* ── 6a. Auth state ─────────────────────────────────────────── */
    auth.onAuthStateChanged(function(user) {
      currentUser = user;
      renderForm(user);
    });

    /* ── 6b. Render form based on auth ─────────────────────────── */
    function renderForm(user) {
      if (user) {
        authMsg.innerHTML = 'Signed in as <strong>' + escHtml(user.email || user.displayName || 'You') + '</strong>';
        nameRow.style.display = 'none'; // use real display name from auth
        textarea.style.display = 'block';
        submit.style.display   = 'inline-block';
      } else {
        authMsg.innerHTML = 'Comment as a guest — or <a href="javascript:void(0)" id="cmtSignIn">sign in</a> to identify yourself.';
        var signInLink = document.getElementById('cmtSignIn');
        if (signInLink) {
          signInLink.addEventListener('click', function() {
            var provider = new firebase.auth.GoogleAuthProvider();
            auth.signInWithPopup(provider).catch(function(){});
          });
        }
        nameRow.style.display  = 'flex';
        textarea.style.display = 'block';
        submit.style.display   = 'inline-block';
      }
    }

    /* ── 6c. Listen to comments in real-time ────────────────────── */
    col.orderBy('ts', 'asc').onSnapshot(function(snap) {
      var count = snap.size;
      if (count > 0) {
        badge.textContent = count;
        badge.classList.add('show');
      } else {
        badge.classList.remove('show');
      }

      list.innerHTML = '';
      if (snap.empty) {
        list.innerHTML = '<p class="cmt-empty">No comments yet. Be the first!</p>';
        return;
      }

      snap.forEach(function(doc) {
        var d = doc.data();
        var el = document.createElement('div');
        el.className = 'cmt-item';

        var isOwner = currentUser && currentUser.uid === d.uid;
        var isAdmin = currentUser && adminEmails.indexOf(currentUser.email) !== -1;

        el.innerHTML = [
          '<div class="cmt-meta">',
          '  <span class="cmt-name">' + escHtml(d.name || 'Anonymous') + '</span>',
          '  <span style="display:flex;align-items:center;gap:.4em">',
          '    <span class="cmt-time">' + formatTime(d.ts) + '</span>',
          (isOwner || isAdmin ? '    <button class="cmt-del" data-id="' + doc.id + '" title="Delete">✕</button>' : ''),
          '  </span>',
          '</div>',
          '<div class="cmt-text">' + escHtml(d.text) + '</div>',
        ].join('');

        list.appendChild(el);
      });

      // scroll to bottom so latest is visible
      list.scrollTop = list.scrollHeight;

      // wire up delete buttons
      list.querySelectorAll('.cmt-del').forEach(function(btn) {
        btn.addEventListener('click', function() {
          var id = btn.getAttribute('data-id');
          col.doc(id).delete().catch(function(e) { showErr('Delete failed: ' + e.message); });
        });
      });
    }, function(err) {
      list.innerHTML = '<p class="cmt-empty" style="color:#b3261e">Could not load comments: ' + escHtml(err.message || err.code || err) + '</p>';
      console.warn('slideComments error:', err);
    });

    /* ── 6d. Submit ─────────────────────────────────────────────── */
    submit.addEventListener('click', function() {
      var text = textarea.value.trim();
      if (!text) { showErr('Please write something before posting.'); return; }
      clearErr();
      submit.disabled = true;

      var name = currentUser
        ? (currentUser.displayName || currentUser.email || 'Student')
        : (nameInput.value.trim() || 'Anonymous');

      var payload = {
        text : text,
        name : name,
        ts   : firebase.firestore.FieldValue.serverTimestamp(),
        page : pageKey,
      };
      if (currentUser) payload.uid = currentUser.uid;

      col.add(payload).then(function() {
        textarea.value = '';
        submit.disabled = false;
      }).catch(function(err) {
        showErr('Could not post: ' + err.message);
        submit.disabled = false;
      });
    });

    /* ── 6e. Enter key shortcut ─────────────────────────────────── */
    textarea.addEventListener('keydown', function(e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        submit.click();
      }
    });
  });

  /* ── 7. Helpers ─────────────────────────────────────────────────── */
  function escHtml(s) {
    return String(s)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }

  function formatTime(ts) {
    if (!ts) return '';
    var d = ts.toDate ? ts.toDate() : new Date(ts);
    var now = new Date();
    var diff = Math.floor((now - d) / 1000);
    if (diff < 60) return 'just now';
    if (diff < 3600) return Math.floor(diff/60) + 'm ago';
    if (diff < 86400) return Math.floor(diff/3600) + 'h ago';
    return d.toLocaleDateString(undefined, {month:'short', day:'numeric'});
  }

  function showErr(msg) { errEl.textContent = msg; }
  function clearErr()   { errEl.textContent = ''; }

})();
