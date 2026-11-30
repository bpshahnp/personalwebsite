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
    '/* ===== Comments Widget ===== */',
    '#cmtToggle{position:fixed;bottom:calc(env(safe-area-inset-bottom,0px)+14px);right:max(14px,env(safe-area-inset-right,0px));z-index:200;',
    '  display:flex;align-items:center;gap:.45em;background:#1a4fb0;color:#fff;border:0;border-radius:99px;',
    '  padding:.52em 1.15em .52em .9em;font:700 .82em/1 system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 16px rgba(15,27,58,.22);',
    '  transition:background .15s,transform .15s;}',
    '#cmtToggle:hover{background:#0f3a9a;transform:translateY(-1px);}',
    '#cmtToggle svg{width:1.3em;height:1.3em;flex:none;}',
    '#cmtBadge{background:#fff;color:#1a4fb0;border-radius:99px;padding:.05em .4em;font-size:.85em;font-weight:800;min-width:1.3em;text-align:center;display:none;}',
    '#cmtBadge.show{display:inline-block;}',

    '#cmtDrawer{position:fixed;bottom:0;right:0;left:0;z-index:300;',
    '  transform:translateY(100%);transition:transform .3s cubic-bezier(.4,0,.2,1);',
    '  background:#fff;border-top:1.5px solid #cdd7ea;border-radius:16px 16px 0 0;',
    '  display:flex;flex-direction:column;max-height:70vh;',
    '  padding-bottom:env(safe-area-inset-bottom,0px);}',
    '#cmtDrawer.open{transform:translateY(0);}',
    '@media(min-width:720px){',
    '  #cmtDrawer{left:auto;right:max(14px,env(safe-area-inset-right,0px));bottom:calc(env(safe-area-inset-bottom,0px)+62px);',
    '    width:380px;border:1.5px solid #cdd7ea;border-radius:12px;max-height:72vh;}}',

    '#cmtHeader{display:flex;align-items:center;gap:.6em;padding:.7em 1em .6em;border-bottom:1px solid #e8eef8;flex:none;}',
    '#cmtHeader h2{margin:0;font:700 .95em system-ui,sans-serif;color:#0f1a35;flex:1;}',
    '#cmtClose{background:transparent;border:0;cursor:pointer;color:#475674;font-size:1.3em;line-height:1;padding:.1em .3em;border-radius:.3em;}',
    '#cmtClose:hover{background:#e8eef8;}',

    '#cmtList{flex:1;overflow-y:auto;padding:.7em 1em;display:flex;flex-direction:column;gap:.7em;}',
    '#cmtList .cmt-empty{text-align:center;color:#8898b8;font-size:.9em;margin:auto;padding:1.5em 0;}',
    '.cmt-item{background:#f3f6fb;border-radius:.6em;padding:.6em .85em;font-size:.88em;line-height:1.45;}',
    '.cmt-item .cmt-meta{display:flex;justify-content:space-between;align-items:center;gap:.5em;margin-bottom:.25em;}',
    '.cmt-item .cmt-name{font-weight:700;color:#1a4fb0;}',
    '.cmt-item .cmt-time{color:#8898b8;font-size:.8em;white-space:nowrap;}',
    '.cmt-item .cmt-text{color:#0f1a35;white-space:pre-wrap;word-break:break-word;}',
    '.cmt-item .cmt-del{background:transparent;border:0;color:#b3261e;cursor:pointer;font-size:.82em;padding:.1em .35em;border-radius:.25em;opacity:.7;}',
    '.cmt-item .cmt-del:hover{opacity:1;background:#fbe4e2;}',

    '#cmtForm{flex:none;border-top:1px solid #e8eef8;padding:.7em 1em;}',
    '#cmtAuthMsg{font-size:.85em;color:#475674;text-align:center;padding:.4em 0;}',
    '#cmtAuthMsg a{color:#1a4fb0;font-weight:700;text-decoration:none;}',
    '#cmtNameRow{display:flex;gap:.5em;margin-bottom:.45em;}',
    '#cmtNameInput{flex:1;border:1.5px solid #c9d4e6;border-radius:.45em;padding:.38em .6em;font:inherit;font-size:.88em;color:#0f1a35;background:#fff;min-width:0;outline:none;}',
    '#cmtNameInput:focus{border-color:#1a4fb0;}',
    '#cmtTextarea{width:100%;box-sizing:border-box;border:1.5px solid #c9d4e6;border-radius:.45em;padding:.4em .6em;font:inherit;font-size:.88em;color:#0f1a35;resize:vertical;min-height:62px;max-height:140px;outline:none;display:block;}',
    '#cmtTextarea:focus{border-color:#1a4fb0;}',
    '#cmtSubmit{margin-top:.45em;background:#1a4fb0;color:#fff;border:0;border-radius:.45em;padding:.45em 1.1em;font:700 .9em system-ui,sans-serif;cursor:pointer;float:right;}',
    '#cmtSubmit:hover{background:#0f3a9a;}',
    '#cmtSubmit:disabled{opacity:.5;cursor:default;}',
    '#cmtErr{color:#b3261e;font-size:.8em;margin-top:.3em;clear:both;}',
    '#cmtScrim{position:fixed;inset:0;z-index:299;background:rgba(15,26,53,.4);display:none;}',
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
