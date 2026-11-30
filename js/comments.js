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
  var rawPath = location.pathname || '';
  // Strip GitHub repository prefix if loaded from username.github.io/personalwebsite/
  var cleanPath = rawPath.replace(/^\/personalwebsite\b/i, '');
  var pageKey = cleanPath
    .replace(/^\/+/, '')
    .replace(/\/+$/, '')
    .replace(/\.html$/i, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_');

  /* ── 2. Inject CSS ──────────────────────────────────────────────── */
  var style = document.createElement('style');
  style.textContent = [
    '/* ===== Subtle Semi-Transparent Vertical Tab on Right Edge ===== */',
    '#cmtToggle{position:fixed;right:0;top:50%;transform:translateY(-50%);z-index:200;',
    '  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.35em;',
    '  background:rgba(26,79,176,0.38);color:rgba(255,255,255,0.92);',
    '  border:1px solid rgba(255,255,255,0.45);border-right:0;',
    '  border-radius:10px 0 0 10px;',
    '  padding:.55em .28em .5em .32em;cursor:pointer;',
    '  backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);',
    '  box-shadow:-2px 3px 12px rgba(15,27,58,0.1);opacity:0.65;',
    '  transition:all .2s cubic-bezier(.4,0,.2,1);}',
    '#cmtToggle:hover{background:rgba(26,79,176,0.88);color:#fff;opacity:1;',
    '  transform:translateY(-50%) translateX(-4px);box-shadow:-4px 6px 18px rgba(15,27,58,0.22);}',
    '#cmtToggle svg{width:1.05em;height:1.05em;flex:none;stroke-width:2;}',
    '#cmtToggle .cmt-label{writing-mode:vertical-rl;transform:rotate(180deg);font:700 .74em/1 var(--f-body,system-ui,sans-serif);letter-spacing:.04em;}',
    '#cmtBadge{background:#fff;color:#1a4fb0;border-radius:50%;width:1.25em;height:1.25em;display:none;place-items:center;font-size:.7em;font-weight:800;line-height:1;box-shadow:0 1px 3px rgba(0,0,0,0.15);}',
    '#cmtBadge.show{display:grid;}',

    /* Comment Sidebar on Desktop (Slides onto the right without covering slide center) */
    '#cmtDrawer{position:fixed;top:0;right:0;bottom:0;width:100%;max-width:320px;z-index:400;',
    '  transform:translateX(100%);transition:transform .3s cubic-bezier(.4,0,.2,1);',
    '  background:rgba(255,255,255,0.92);border-left:1px solid rgba(205,215,234,0.8);',
    '  backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);',
    '  box-shadow:-6px 0 30px rgba(15,27,58,0.16);display:flex;flex-direction:column;',
    '  padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);}',
    '#cmtDrawer.open{transform:translateX(0);}',

    '#cmtHeader{display:flex;align-items:center;gap:.5em;padding:.6em .9em;border-bottom:1px solid rgba(205,215,234,0.6);background:rgba(255,255,255,0.7);flex:none;}',
    '#cmtHeader h2{margin:0;font:800 .9em/1 var(--f-display,system-ui,sans-serif);color:#0f1a35;flex:1;}',
    '#cmtClose{background:rgba(0,0,0,0.06);border:0;cursor:pointer;color:#475674;font-size:.95em;width:1.8em;height:1.8em;display:grid;place-items:center;border-radius:50%;transition:background .15s;}',
    '#cmtClose:hover{background:rgba(0,0,0,0.12);color:#0f1a35;}',

    '#cmtList{flex:1;overflow-y:auto;padding:.65em .85em;display:flex;flex-direction:column;gap:.5em;}',
    '#cmtList .cmt-empty{text-align:center;color:#6b7c9e;font-size:.82em;margin:auto;padding:2em 0;}',
    '.cmt-item{background:rgba(255,255,255,0.85);border:1px solid rgba(205,215,234,0.6);border-radius:.5em;padding:.45em .7em;font-size:.8em;line-height:1.35;box-shadow:0 1px 3px rgba(15,27,58,0.03);}',
    '.cmt-item .cmt-meta{display:flex;justify-content:space-between;align-items:center;gap:.4em;margin-bottom:.15em;}',
    '.cmt-item .cmt-name{font-weight:700;color:#1a4fb0;font-size:.88em;}',
    '.cmt-item .cmt-time{color:#8898b8;font-size:.72em;white-space:nowrap;}',
    '.cmt-item .cmt-text{color:#0f1a35;white-space:pre-wrap;word-break:break-word;font-size:.88em;}',
    '.cmt-item .cmt-del{background:transparent;border:0;color:#b3261e;cursor:pointer;font-size:.78em;padding:.05em .25em;border-radius:.2em;opacity:.7;}',
    '.cmt-item .cmt-del:hover{opacity:1;background:rgba(179,38,30,0.1);}',

    '#cmtForm{flex:none;border-top:1px solid rgba(205,215,234,0.6);padding:.6em .85em;background:rgba(255,255,255,0.82);}',
    '#cmtAuthMsg{font-size:.74em;color:#556585;text-align:center;padding-bottom:.3em;}',
    '#cmtAuthMsg a{color:#1a4fb0;font-weight:700;text-decoration:none;}',
    '#cmtNameRow{display:flex;gap:.4em;margin-bottom:.35em;}',
    '#cmtNameInput{flex:1;border:1px solid rgba(201,212,230,0.9);border-radius:.4em;padding:.3em .5em;font:inherit;font-size:.78em;color:#0f1a35;background:#fff;min-width:0;outline:none;}',
    '#cmtNameInput:focus{border-color:#1a4fb0;}',
    '#cmtTextarea{width:100%;box-sizing:border-box;border:1px solid rgba(201,212,230,0.9);border-radius:.4em;padding:.35em .5em;font:inherit;font-size:.8em;color:#0f1a35;background:#fff;resize:vertical;min-height:50px;max-height:110px;outline:none;display:block;}',
    '#cmtTextarea:focus{border-color:#1a4fb0;}',
    '#cmtSubmit{margin-top:.3em;background:#1a4fb0;color:#fff;border:0;border-radius:.4em;padding:.32em .9em;font:700 .78em system-ui,sans-serif;cursor:pointer;float:right;box-shadow:0 2px 5px rgba(26,79,176,0.2);}',
    '#cmtSubmit:hover{background:#0f3a9a;}',
    '#cmtSubmit:disabled{opacity:.5;cursor:default;}',
    '#cmtErr{color:#b3261e;font-size:.74em;margin-top:.2em;clear:both;}',
    '/* Semi-transparent backdrop scrim */',
    '#cmtScrim{position:fixed;inset:0;z-index:399;background:rgba(15,26,53,0.2);backdrop-filter:blur(2px);-webkit-backdrop-filter:blur(2px);display:none;}',
    '#cmtScrim.open{display:block;}',
  ].join('\n');
  document.head.appendChild(style);

  /* ── 3. Inject HTML ─────────────────────────────────────────────── */
  var html = [
    '<!-- Vertical comment edge tab -->',
    '<button id="cmtToggle" aria-label="Open comments" aria-expanded="false" title="Open comments">',
    '  <span id="cmtBadge"></span>',
    '  <span class="cmt-label">Comments</span>',
    '  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
    '    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    '  </svg>',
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
