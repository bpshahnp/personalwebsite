/* =========================================================================
   MCQ Paper Maker Core Engine
   ========================================================================= */

const L = ["A", "B", "C", "D", "E", "F"];
const L_KA = ["क", "ख", "ग", "घ", "ङ", "च"];
const L_A  = ["अ", "आ", "इ", "ई", "उ", "ऊ"];
const DEV_DIGITS = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];

const toDevDigits = val => String(val ?? "").replace(/\d/g, d => DEV_DIGITS[+d]);
const fromDevDigits = val => String(val ?? "").replace(/[०-९]/g, ch => String(DEV_DIGITS.indexOf(ch)));
const isDevScript = s => s && (s.script === "np-ka" || s.script === "np-a");
const optLabel = (j, s) => {
  if (s && s.script === "np-ka") return L_KA[j] || L[j] || "";
  if (s && s.script === "np-a")  return L_A[j]  || L[j] || "";
  return L[j] || "";
};
const numLabel = (n, s) => (isDevScript(s) ? toDevDigits(n) : String(n));
const safeFileName = (str, fallback = "Exam") => {
  const cleaned = String(str || "").replace(/[^\p{L}\p{N}\p{M}\s\-_]/gu, "").trim().replace(/\s+/g, "_");
  return cleaned || fallback;
};
const isLegacyNepaliFont = s => s && /Preeti|Kantipur|Fontasy|Sagarmatha/i.test(s.font || "");
const ic = (name, cls = "ui-ico") => `<svg class="${cls}" aria-hidden="true"><use href="#ic-${name}"></use></svg>`;

function preetiToUnicode(input) {
  if (!input) return "";
  const prePairs = [
    ["O{", "ई"], ["cf]", "ओ"], ["cf}", "औ"], ["cf", "आ"],
    ["P]", "ऐ"], ["pm", "ऊ"], ["em", "झ"], ["km", "फ"], ["qm", "फ्"]
  ];
  const extPairs = {
    "c+": "अं", "cfF": "आँ", "f]": "ो", "f}": "ौ", "s\\m": "क्", "t+": "तं"
  };
  const charMap = {
    "a": "ब", "b": "द", "c": "अ", "d": "म", "e": "भ", "f": "ा",
    "g": "न", "h": "ज", "i": "ष", "j": "व", "k": "प", "l": "ि",
    "m": "ः", "n": "ल", "o": "य", "p": "उ", "q": "त्र", "r": "च",
    "s": "क", "t": "त", "u": "ग", "v": "ख", "w": "ध", "x": "ह",
    "y": "थ", "z": "श",
    "A": "ब्", "B": "द्", "C": "ऋ", "D": "म्", "E": "भ्", "F": "ँ",
    "G": "न्", "H": "ज्", "I": "क्ष्", "J": "व्", "K": "प्", "L": "ी",
    "M": "ं", "N": "ल्", "O": "इ", "P": "ए", "Q": "त्त", "R": "च्",
    "S": "क्", "T": "त्", "U": "ग्", "V": "ख्", "W": "ध्", "X": "ह्",
    "Y": "थ्", "Z": "श्",
    "0": "ण्", "1": "ज्ञ", "2": "द्द", "3": "घ", "4": "द्ध",
    "5": "छ", "6": "ट", "7": "ठ", "8": "ड", "9": "ढ",
    "!": "१", "@": "२", "#": "३", "$": "४", "%": "५",
    "^": "६", "&": "७", "*": "८", "(": "९", ")": "०",
    "-": "(", "_": ")", "=": ".", "+": "ं",
    "[": "ृ", "]": "े", "{": "र्", "}": "ै",
    "\\": "्", "|": "्र",
    ";": "स", ":": "स्", "'": "ु", "\"": "ू",
    ",": ",", "<": "?", ".": "।", ">": "श्र",
    "/": "र", "?": "रु", "`": "ञ", "~": "ञ्"
  };

  const C = "[\\u0915-\\u0939\\u0958-\\u095F]";
  const N = "\\u093C?";
  const H = "\\u094D";
  const M = "[\\u093E-\\u094C\\u0901-\\u0903\\u094D]*";
  const ikarRe = new RegExp(`\\u093F((?:${C}${N}${H})*${C}${N})`, "g");
  const rephRe = new RegExp(`((?:${C}${N}${H})*${C}${N}${M})\\u0930\\u094D(?![\\u0915-\\u0939])`, "g");

  const convertChunk = s => {
    let out = "";
    let i = 0;
    while (i < s.length) {
      const sub3 = s.slice(i, i + 3);
      if (extPairs[sub3]) { out += extPairs[sub3]; i += 3; continue; }
      const sub2 = s.slice(i, i + 2);
      let matched = false;
      for (const [k, v] of prePairs) {
        if (sub2 === k) { out += v; i += 2; matched = true; break; }
      }
      if (matched) continue;
      if (extPairs[sub2]) { out += extPairs[sub2]; i += 2; continue; }
      const ch = s[i];
      out += (ch in charMap) ? charMap[ch] : ch;
      i++;
    }
    return out
      .replace(/\u094D\u093E/g, "")
      .replace(/अ\u093E/g, "आ")
      .replace(/आ\u0947/g, "ओ")
      .replace(/आ\u0948/g, "औ")
      .replace(/ए\u0947/g, "ऐ")
      .replace(/\u093E\u0947/g, "ो")
      .replace(/\u093E\u0948/g, "ौ")
      .replace(/\u094D\u094D/g, "\u094D")
      .replace(ikarRe, "$1\u093F")
      .replace(rephRe, "\u0930\u094D$1");
  };

  // Preserve LaTeX math segments ($...$, $$...$$, \(...\)) intact
  return segs(String(input))
    .map(g => (g.t !== undefined ? convertChunk(g.t) : (g.d ? `$$${g.m}$$` : `$${g.m}$`)))
    .join("");
}

function syncEditorFontMode(s) {
  const isLeg = isLegacyNepaliFont(s);
  document.documentElement.style.setProperty("--legacy-editor-font", isLeg ? paperFontCss(s.font) : "inherit");
  const ids = ["inst", "title", "subject", "grade", "time", "marks", "instructions"];
  ids.forEach(id => {
    const el = $(id);
    if (el) el.classList.toggle("legacy-editor-input", isLeg);
  });
  document.querySelectorAll("[data-q], [data-o], [data-exp]").forEach(el => {
    el.classList.toggle("legacy-editor-input", isLeg);
  });
}

const paperFontCss = font => {
  const f = String(font || "Times New Roman, serif");
  if (/Devanagari|Mangal|Kokila|Kalimati|Preeti|Kantipur|Fontasy|Sagarmatha/i.test(f)) return f;
  return `${f}, 'Noto Sans Devanagari', 'Mangal'`;
};
const getPaperUI = s => {
  if (isDevScript(s)) {
    return {
      subject: "विषय", grade: "कक्षा", time: "समय", fullMarks: "पूर्णाङ्क",
      marksUnit: "अङ्क", marksBracket: n => `${toDevDigits(n)} अङ्क`,
      instructions: "निर्देशन",
      name: "नाम", roll: "रोल नं.", sec: "खण्ड", date: "मिति",
      answerKey: "उत्तर कुञ्जिका:", answerKeyTitle: "आधिकारिक उत्तर कुञ्जिका र समाधान",
      quickMatrix: "छिटो उत्तर तालिका", qPrefix: "प्र.",
      detailedSol: "विस्तृत समाधान र व्याख्या",
      correctAns: "सही उत्तर:", optionWord: "विकल्प",
      solExpl: "समाधान / व्याख्या:",
      totalQs: "जम्मा प्रश्न",
      evalSig: "परीक्षकको हस्ताक्षर:", verifyDate: "जाँच मिति:", totalEval: "जम्मा जाँच:",
      examFallback: "परीक्षा प्रश्नपत्र", answerKeyFallback: "उत्तर कुञ्जिका",
      omrTitle: "ओ.एम.आर. (OMR) उत्तरपुस्तिका",
      omrInstTag: "निर्देशनहरू",
      omrInst1: "• निलो वा कालो डटपेन मात्र प्रयोग गर्नुहोस्।",
      omrInst2: "• गोलो घेरा पूरा र गाढा बनाउनुहोस्।",
      omrInst3: "• पाना नपट्याउनुहोस् र दाग नलगाउनुहोस्।",
      omrCandBox: "१. परीक्षार्थीको विवरण", omrName: "परीक्षार्थीको नाम:",
      omrFather: "बुबा/अभिभावकको नाम:", omrRollWords: "रोल नं. (अक्षरमा):", omrRoom: "कोठा नं.:",
      omrSigCand: "परीक्षार्थीको हस्ताक्षर", omrSigInv: "निरीक्षकको हस्ताक्षर",
      omrRollBox: "२. रोल नम्बर / सिम्बल नं.", omrSetBox: "३. प्रश्नपत्र सेट", omrSetSub: "सेट कोड",
      omrScore: "प्राप्ताङ्क:", omrRespTitle: "४. उत्तरपुस्तिका (प्रत्येक प्रश्नको सही विकल्पको घेरा गाढा बनाउनुहोस्)",
      omrQNo: "प्र.नं.", omrCorrectEx: "सही:", omrWrongEx: "गलत:"
    };
  }
  return {
    subject: "Subject", grade: "Class", time: "Time", fullMarks: "Full Marks",
    marksUnit: "Marks", marksBracket: n => `${n} mark${Number(n) === 1 ? "" : "s"}`,
    instructions: "Instructions",
    name: "Name", roll: "Roll No", sec: "Sec", date: "Date",
    answerKey: "ANSWER KEY:", answerKeyTitle: "OFFICIAL ANSWER KEY & SOLUTIONS",
    quickMatrix: "Quick Answer Key Matrix", qPrefix: "Q",
    detailedSol: "Detailed Solutions & Explanations",
    correctAns: "Correct Answer:", optionWord: "Option",
    solExpl: "Solution / Explanation:",
    totalQs: "Total Questions",
    evalSig: "Evaluator Signature:", verifyDate: "Date of Verification:", totalEval: "Total Evaluated:",
    examFallback: "Examination", answerKeyFallback: "OFFICIAL ANSWER KEY",
    omrTitle: "OMR RESPONSE & EVALUATION SHEET",
    omrInstTag: "INSTRUCTIONS",
    omrInst1: "• Use <b>Blue / Black Ballpoint Pen</b> only.",
    omrInst2: "• Darken circles <b>completely</b>.",
    omrInst3: "• Do not fold or make stray marks.",
    omrCandBox: "1. CANDIDATE PARTICULARS", omrName: "Candidate Name:",
    omrFather: "Father's/Guardian's Name:", omrRollWords: "Roll No (Words):", omrRoom: "Room No:",
    omrSigCand: "Signature of Candidate", omrSigInv: "Signature of Invigilator",
    omrRollBox: "2. ROLL NUMBER / ID", omrSetBox: "3. TEST SET", omrSetSub: "Booklet Code",
    omrScore: "Score:", omrRespTitle: "4. CANDIDATE RESPONSES (DARKEN THE APPROPRIATE CIRCLE FOR EACH QUESTION)",
    omrQNo: "Q.NO", omrCorrectEx: "CORRECT:", omrWrongEx: "WRONG:"
  };
};

// Default questions state
let qs = [
  {
    q: "Solve for $x$: $2x + 3 = 11$",
    o: ["$2$", "$3$", "$4$", "$5$"],
    a: 2,
    ol: "row",
    img: null,
    marks: 1,
    exp: "Subtract 3 from both sides: $2x = 8$, so $x = 4$."
  },
  {
    q: "The value of the definite integral $$\\int_0^1 x\\,dx$$ is",
    o: ["$0$", "$\\frac{1}{2}$", "$1$", "$2$"],
    a: 1,
    ol: "row",
    img: null,
    marks: 1,
    exp: "$\\int_0^1 x\\,dx = \\left[\\frac{x^2}{2}\\right]_0^1 = \\frac{1}{2} - 0 = \\frac{1}{2}$."
  },
  {
    q: "Which element is represented by the chemical symbol **Fe**?",
    o: ["Fluorine", "Iron", "Lead", "Zinc"],
    a: 1,
    ol: "grid",
    img: null,
    marks: 1,
    exp: "Fe comes from the Latin word *Ferrum*, meaning Iron."
  },
  {
    q: "The roots of the quadratic equation $f(x) = x^2 - 4$ are",
    o: ["$\\pm 2$", "$2$", "$-2$", "$4$"],
    a: 0,
    ol: "row",
    img: null,
    marks: 1,
    exp: "$x^2 = 4 \\implies x = \\pm 2$."
  },
  {
    q: "The formula for the volume of a sphere of radius $r$ is",
    o: ["$\\pi r^2$", "$2\\pi r$", "$\\frac{4}{3}\\pi r^3$", "$4\\pi r^2$"],
    a: 2,
    ol: "grid",
    img: null,
    marks: 1,
    exp: "Volume of a sphere is $V = \\frac{4}{3}\\pi r^3$."
  }
];

const $ = id => document.getElementById(id);
const esc = t => String(t ?? "").replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Toast notification helper
function showToast(msg, duration = 2400) {
  const c = $("toasts");
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  c.appendChild(el);
  requestAnimationFrame(() => el.classList.add("show"));
  setTimeout(() => {
    el.classList.remove("show");
    setTimeout(() => el.remove(), 250);
  }, duration);
}

// Sidebar Tab switching
document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-pane").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    const pane = $("tab-" + btn.dataset.tab);
    if (pane) pane.classList.add("active");
  };
});

// App Settings Getter
const S = () => ({
  inst: $("inst").value.trim(),
  title: $("title").value.trim(),
  subject: $("subject").value.trim(),
  grade: $("grade").value.trim(),
  time: $("time").value.trim(),
  marks: $("marks").value.trim(),
  instructions: $("instructions").value.trim(),
  showName: $("hdr-name").checked,
  showRoll: $("hdr-roll").checked,
  showSec: $("hdr-sec").checked,
  showDate: $("hdr-date").checked,
  size: $("size").value,
  or: $("or").value,
  margin: $("margin") ? $("margin").value : "compact",
  cols: +$("cols").value,
  copies: +$("copies").value,
  font: $("font").value,
  script: $("script") ? $("script").value : "en",
  fs: +$("fs").value || 11,
  ol: $("ol").value,
  mode: $("mode").value,
  keyMode: $("key-mode").value,
  keyExpl: $("key-expl").checked,
  showOMR: $("show-omr").checked
});

function totalMarksCalc() {
  const sum = qs.reduce((acc, q) => acc + (Number(q.marks) || 1), 0);
  $("total-marks-label").textContent = `Total: ${sum} Mark${sum !== 1 ? 's' : ''}`;
  return sum;
}

function tileCols(s) {
  return s.copies === 4 ? 2 : s.copies === 2 ? (s.or === "l" ? 2 : 1) : 1;
}

/* =========================================================================
   Rich Text & Markdown + LaTeX Parser
   ========================================================================= */

function mj() {
  return window.MathJax && typeof MathJax.tex2svg === "function";
}

const mcache = {};
function mathSVG(tex, d) {
  const k = (d ? "d" : "i") + tex;
  if (k in mcache) return mcache[k];
  let r = "";
  try {
    const el = MathJax.tex2svg(tex, { display: !!d });
    const svg = el.querySelector("svg");
    if (svg) r = svg.outerHTML;
  } catch (e) {
    r = "";
  }
  return (mcache[k] = r);
}

function segs(t) {
  const out = [];
  const re = /\$\$([\s\S]+?)\$\$|\$([^$]+?)\$|\\\(([\s\S]+?)\\\)/g;
  let i = 0, m;
  while ((m = re.exec(t))) {
    if (m.index > i) out.push({ t: t.slice(i, m.index) });
    out.push({ m: (m[1] ?? m[2] ?? m[3]).trim(), d: m[1] !== undefined });
    i = re.lastIndex;
  }
  if (i < t.length) out.push({ t: t.slice(i) });
  return out;
}

function formatMarkdown(str) {
  return esc(str)
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/__(.*?)__/g, '<u>$1</u>')
    .replace(/~([^~]+?)~/g, '<sub>$1</sub>')
    .replace(/\^([^\^]+?)\^/g, '<sup>$1</sup>')
    .replace(/`([^`]+)`/g, '<code style="background:#f1f5f9;padding:1px 4px;border-radius:3px;font-size:0.9em">$1</code>')
    // nth root: ⁿ√(...) — must come before cube and square root
    .replace(/ⁿ√\(([^)]*)\)/g, '<span class="math-root nrt"><span class="root-index">n</span><span class="root-radical">&#x221A;</span><span class="root-body">$1</span></span>')
    // cube root: ∛(...)
    .replace(/∛\(([^)]*)\)/g, '<span class="math-root cbrt"><span class="root-index">3</span><span class="root-radical">&#x221A;</span><span class="root-body">$1</span></span>')
    // square root: √(...)
    .replace(/√\(([^)]*)\)/g, '<span class="math-root sqrt"><span class="root-radical">&#x221A;</span><span class="root-body">$1</span></span>')
    .replace(/\n/g, '<br>');
}


function rich(t, inl) {
  return segs(t || "").map(g => {
    if (g.t !== undefined) return formatMarkdown(g.t);
    const dm = g.d && !inl;
    const v = mj() ? mathSVG(g.m, dm) : "";
    if (!v) return `<code style="color:#c00">$${esc(g.m)}$</code>`;
    return dm ? `<div class="dm">${v}</div>` : `<span class="im">${v}</span>`;
  }).join("");
}

/* =========================================================================
   Sidebar Questions List Rendering & Editing
   ========================================================================= */

let searchFilter = "";

function renderList() {
  const qcCount = qs.length;
  $("qcount").textContent = qcCount;
  totalMarksCalc();

  const filtered = qs.map((q, i) => ({ q, i })).filter(({ q }) => {
    if (!searchFilter) return true;
    const term = searchFilter.toLowerCase();
    return q.q.toLowerCase().includes(term) || q.o.some(o => (o || "").toLowerCase().includes(term));
  });

  if (!filtered.length) {
    $("list").innerHTML = qs.length
      ? '<div style="color:var(--mute);padding:16px;text-align:center">No questions match your search.</div>'
      : '<div style="color:var(--mute);padding:16px;text-align:center">No questions yet. Click "Add Question" or import questions.</div>';
    return;
  }

  const LO = [
    ["", "Layout: Paper Default"],
    ["row", "Layout: 1 × 4 Row"],
    ["grid", "Layout: 2 × 2 Grid"],
    ["col", "Layout: 4 × 1 Stacked"],
    ["auto", "Layout: Auto"]
  ];
  const curScript = S();

  $("list").innerHTML = filtered.map(({ q, i }) => `
    <div class="qc" data-i="${i}" id="qc-${i}">
      <div class="qc-top">
        <div class="qc-title">
          <span style="background:var(--primary);color:#fff;width:20px;height:20px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:11px">${numLabel(i + 1, curScript)}</span>
          <span>Question ${numLabel(i + 1, curScript)}</span>
        </div>
        <div class="qc-actions">
          <button class="btn btn-sm" data-act="up" data-i="${i}" title="Move Up" ${i === 0 ? "disabled" : ""}>↑</button>
          <button class="btn btn-sm" data-act="down" data-i="${i}" title="Move Down" ${i === qs.length - 1 ? "disabled" : ""}>↓</button>
          <button class="btn btn-sm" data-act="dup" data-i="${i}" title="Duplicate">${ic("copy")}</button>
          <button class="btn btn-sm btn-danger" data-act="del" data-i="${i}" title="Delete">${ic("trash")}</button>
        </div>
      </div>
      <div class="qc-body">
        <label>Question Text (Supports Devanagari, LaTeX $...$ &amp; Markdown **bold**):</label>
        <textarea data-q="${i}" rows="2" class="${isLegacyNepaliFont(curScript) ? "legacy-editor-input" : ""}">${esc(q.q)}</textarea>

        <div style="margin-top:8px">
          <label>Options &amp; Correct Answer:</label>
          ${q.o.map((o, j) => `
            <div class="oi">
              <input type="radio" name="ans-${i}" data-a="${i}:${j}" ${q.a === j ? "checked" : ""} title="Mark as correct answer">
              <span class="oi-letter ${q.a === j ? "correct" : ""}">${optLabel(j, curScript)}</span>
              <input type="text" data-o="${i}:${j}" value="${esc(o)}" placeholder="Option ${optLabel(j, curScript)}" class="${isLegacyNepaliFont(curScript) ? "legacy-editor-input" : ""}">
              ${q.o.length > 2 ? `<button class="oi-del" data-del-opt="${i}:${j}" title="Remove option">✕</button>` : ""}
            </div>
          `).join("")}
          ${q.o.length < 6 ? `
            <button class="btn btn-sm" data-add-opt="${i}" style="margin-top:6px">+ Add Option ${optLabel(q.o.length, curScript)}</button>
          ` : ""}
        </div>

        <div class="qc-footer">
          <div style="display:flex;gap:6px;align-items:center">
            <span style="color:var(--mute)">Layout:</span>
            <select data-ol="${i}" style="width:auto;padding:3px 6px">
              ${LO.map(([v, t]) => `<option value="${v}" ${(q.ol || "") === v ? "selected" : ""}>${t}</option>`).join("")}
            </select>
            <span style="color:var(--mute);margin-left:4px">Marks:</span>
            <input type="number" data-marks="${i}" value="${q.marks || 1}" min="0.5" step="0.5" style="width:52px;padding:3px 6px">
          </div>

          <div style="display:flex;gap:4px">
            <label class="btn btn-sm">${ic("image")} Image<input type="file" accept="image/*" data-img="${i}" hidden></label>
            <button class="btn btn-sm" data-plot="${i}">${ic("chart")} Plot</button>
            <button class="btn btn-sm" data-shape="${i}">${ic("shapes")} Shapes</button>
          </div>
        </div>

        ${q.img ? `
          <div class="qc-img-preview">
            <img src="${q.img.src}" alt="Question Image">
            <div style="flex:1">
              <div style="font-size:11px;color:var(--mute);margin-bottom:2px">Width: <span id="wlabel-${i}">${q.img.wmm}</span> mm</div>
              <input type="range" min="20" max="150" value="${q.img.wmm}" data-w="${i}">
            </div>
            <button class="btn btn-sm btn-danger" data-rm-img="${i}">Remove</button>
          </div>
        ` : ""}

        <details style="margin-top:8px">
          <summary style="font-size:11.5px;color:var(--mute);cursor:pointer">Add Explanation / Solution (Optional)</summary>
          <textarea data-exp="${i}" rows="1" placeholder="Explanation for answer key..." class="${isLegacyNepaliFont(curScript) ? "legacy-editor-input" : ""}" style="margin-top:4px">${esc(q.exp || "")}</textarea>
        </details>
      </div>
    </div>
  `).join("");
  syncEditorFontMode(curScript);
}

// Search filter listener
$("qsearch").addEventListener("input", e => {
  searchFilter = e.target.value.trim();
  renderList();
});

// Expand/Collapse All & Symbols Drawer Toggle
let allCollapsed = false;
$("btn-expand-all").onclick = () => {
  allCollapsed = !allCollapsed;
  document.querySelectorAll(".qc").forEach(el => {
    el.classList.toggle("collapsed", allCollapsed);
  });
  $("btn-expand-all").textContent = allCollapsed ? "Expand" : "Collapse";
};
const symBtn = $("btn-toggle-symbols");
const symWrap = $("math-toolbar-wrap");
if (symBtn && symWrap) {
  symBtn.onclick = () => {
    const open = symWrap.hidden;
    symWrap.hidden = !open;
    symBtn.setAttribute("aria-expanded", String(open));
    symBtn.classList.toggle("active", open);
  };
}

// Delegated inputs inside questions list
$("list").addEventListener("input", e => {
  const d = e.target.dataset;
  if (d.q !== undefined) qs[d.q].q = e.target.value;
  if (d.o) {
    const [i, j] = d.o.split(":");
    qs[i].o[j] = e.target.value;
  }
  if (d.a) {
    const [i, j] = d.a.split(":");
    qs[i].a = +j;
  }
  if (d.w !== undefined) {
    qs[d.w].img.wmm = +e.target.value;
    const lbl = $("wlabel-" + d.w);
    if (lbl) lbl.textContent = e.target.value;
  }
  if (d.ol !== undefined) qs[d.ol].ol = e.target.value;
  if (d.marks !== undefined) {
    qs[d.marks].marks = +e.target.value || 1;
    totalMarksCalc();
  }
  if (d.exp !== undefined) qs[d.exp].exp = e.target.value;
  debouncedPreview();
});

$("list").addEventListener("change", e => {
  const d = e.target.dataset;
  if (d.a) {
    const [i, j] = d.a.split(":");
    qs[i].a = +j;
    renderList();
    debouncedPreview();
  }
  if (d.img !== undefined && e.target.files[0]) {
    setImg(+d.img, e.target.files[0]);
  }
});

// Click handlers for question card buttons
$("list").addEventListener("click", e => {
  const t = e.target.closest("button");
  if (!t) return;
  const d = t.dataset;

  if (d.act === "del") {
    qs.splice(+d.i, 1);
    renderList();
    debouncedPreview();
    showToast("Question deleted");
  } else if (d.act === "dup") {
    const orig = qs[+d.i];
    const clone = JSON.parse(JSON.stringify(orig));
    qs.splice(+d.i + 1, 0, clone);
    renderList();
    debouncedPreview();
    showToast("Question duplicated");
  } else if (d.act === "up" && +d.i > 0) {
    const i = +d.i;
    [qs[i - 1], qs[i]] = [qs[i], qs[i - 1]];
    renderList();
    debouncedPreview();
  } else if (d.act === "down" && +d.i < qs.length - 1) {
    const i = +d.i;
    [qs[i + 1], qs[i]] = [qs[i], qs[i + 1]];
    renderList();
    debouncedPreview();
  } else if (d.addOpt !== undefined) {
    const i = +d.addOpt;
    if (qs[i].o.length < 6) {
      qs[i].o.push("");
      renderList();
      debouncedPreview();
    }
  } else if (d.delOpt !== undefined) {
    const [i, j] = d.delOpt.split(":").map(Number);
    if (qs[i].o.length > 2) {
      qs[i].o.splice(j, 1);
      if (qs[i].a >= qs[i].o.length) qs[i].a = qs[i].o.length - 1;
      renderList();
      debouncedPreview();
    }
  } else if (d.rmImg !== undefined) {
    qs[+d.rmImg].img = null;
    renderList();
    debouncedPreview();
  } else if (d.plot !== undefined) {
    plotQ = +d.plot;
    $("pd").showModal();
    drawPlot();
  } else if (d.shape !== undefined) {
    openShapesModal(+d.shape);
  }
});

// Add new question
$("add").onclick = () => {
  qs.push({
    q: "",
    o: ["", "", "", ""],
    a: 0,
    ol: "",
    img: null,
    marks: 1,
    exp: ""
  });
  renderList();
  debouncedPreview();
  // Scroll to new question in list
  setTimeout(() => {
    const last = document.getElementById("qc-" + (qs.length - 1));
    if (last) last.scrollIntoView({ behavior: "smooth", block: "center" });
  }, 50);
};

// Clear all questions
$("clr").onclick = () => {
  if (confirm("Are you sure you want to delete all questions?")) {
    qs = [];
    renderList();
    debouncedPreview();
    showToast("All questions cleared");
  }
};

// Shuffling
const shuffleArray = arr => {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

$("shq").onclick = () => {
  if (!qs.length) return;
  shuffleArray(qs);
  renderList();
  debouncedPreview();
  showToast("Questions shuffled");
};

$("sho").onclick = () => {
  if (!qs.length) return;
  qs.forEach(q => {
    const correctVal = q.o[q.a];
    shuffleArray(q.o);
    q.a = Math.max(0, q.o.indexOf(correctVal));
  });
  renderList();
  debouncedPreview();
  showToast("Options shuffled for all questions");
};

// Image Upload Helper
function setImg(i, file) {
  const r = new FileReader();
  r.onload = () => {
    const im = new Image();
    im.onload = () => {
      const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.round(im.naturalWidth * k);
      c.height = Math.round(im.naturalHeight * k);
      const g = c.getContext("2d");
      g.fillStyle = "#fff";
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(im, 0, 0, c.width, c.height);
      qs[i].img = {
        src: c.toDataURL("image/png"),
        wmm: Math.max(30, Math.min(90, Math.round(im.naturalWidth * 25.4 / 96))),
        nw: c.width,
        nh: c.height
      };
      renderList();
      debouncedPreview();
      showToast("Image attached to Question " + (i + 1));
    };
    im.src = r.result;
  };
  r.readAsDataURL(file);
}

// Paste image support
document.addEventListener("paste", e => {
  const c = e.target.closest && e.target.closest(".qc");
  if (!c) return;
  const f = [...e.clipboardData.files].find(f => f.type.startsWith("image/"));
  if (f) {
    e.preventDefault();
    setImg(+c.dataset.i, f);
  }
});

/* =========================================================================
   Math Toolbar & Symbol Palettes
   ========================================================================= */

const PALETTES = {
  alg: [
    ["x²", "²", "^{2}"], ["x³", "³", "^{3}"], ["x⁴", "⁴", "^{4}"],
    ["xⁿ", "^^", "^{n}", 1], ["xˣ", "^^", "^{x}", 1], ["x⁺", "^^", "^{+}", 1], ["x⁻", "^^", "^{-}", 1],
    ["x₀", "₀", "_{0}"], ["x₁", "₁", "_{1}"], ["x₂", "₂", "_{2}"], ["x₃", "₃", "_{3}"],
    ["xₙ", "~~", "_{n}", 1], ["xᵢ", "~~", "_{i}", 1],
    ["√x", "√()", "\\sqrt{x}", 2], ["∛x", "∛()", "\\sqrt[3]{x}", 2], ["ⁿ√x", "ⁿ√()", "\\sqrt[n]{x}", 3],
    ["|x|", "|x|", "\\left|x\\right|"],
    ["( )", "( )", "\\left( \\right)"], ["[ ]", "[ ]", "\\left[ \\right]"], ["{ }", "{ }", "\\left\\{ \\right\\}"],
    ["x̄", "x̄", "\\bar{x}"], ["x̂", "x̂", "\\hat{x}"]
  ],
  sym: [
    ["±", "±", "\\pm"], ["∓", "∓", "\\mp"], ["×", "×", "\\times"], ["÷", "÷", "\\div"],
    ["·", "·", "\\cdot"], ["=", "=", "="], ["≠", "≠", "\\neq"], ["≈", "≈", "\\approx"],
    ["<", "<", "<"], [">", ">", ">"], ["≤", "≤", "\\leq"], ["≥", "≥", "\\geq"],
    ["≡", "≡", "\\equiv"], ["∝", "∝", "\\propto"], ["∞", "∞", "\\infty"],
    ["%", "%", "\\%"], ["‰", "‰", "\\permil"], ["∗", "∗", "\\ast"]
  ],
  frac: [
    ["½", "½", "\\frac{1}{2}"], ["⅓", "⅓", "\\frac{1}{3}"], ["⅔", "⅔", "\\frac{2}{3}"],
    ["¼", "¼", "\\frac{1}{4}"], ["¾", "¾", "\\frac{3}{4}"], ["⅕", "⅕", "\\frac{1}{5}"],
    ["⅖", "⅖", "\\frac{2}{5}"], ["⅗", "⅗", "\\frac{3}{5}"], ["⅘", "⅘", "\\frac{4}{5}"],
    ["⅙", "⅙", "\\frac{1}{6}"], ["⅚", "⅚", "\\frac{5}{6}"],
    ["⅛", "⅛", "\\frac{1}{8}"], ["⅜", "⅜", "\\frac{3}{8}"], ["⅝", "⅝", "\\frac{5}{8}"], ["⅞", "⅞", "\\frac{7}{8}"],
    ["a/b", "a/b", "\\frac{a}{b}"], ["a:b", "a:b", "a:b"]
  ],
  geo: [
    ["°", "°", "^\\circ"], ["′", "′", "'"], ["″", "″", "''"],
    ["∠", "∠", "\\angle"], ["△", "△", "\\triangle"], ["⊥", "⊥", "\\perp"],
    ["∥", "∥", "\\parallel"], ["≅", "≅", "\\cong"], ["∼", "∼", "\\sim"],
    ["π", "π", "\\pi"], ["⌒", "⌒", "\\frown"], ["⊙", "⊙", "\\odot"],
    ["cm²", "cm²", "\\text{ cm}^2"], ["m²", "m²", "\\text{ m}^2"], ["m³", "m³", "\\text{ m}^3"],
    ["m/s", "m/s", "\\text{ m/s}"], ["m/s²", "m/s²", "\\text{ m/s}^2"], ["km/h", "km/h", "\\text{ km/h}"],
    ["℃", "℃", "^\\circ\\text{C}"], ["℉", "℉", "^\\circ\\text{F}"]
  ],
  greek: [
    ["α", "α", "\\alpha"], ["β", "β", "\\beta"], ["γ", "γ", "\\gamma"], ["δ", "δ", "\\delta"],
    ["ε", "ε", "\\epsilon"], ["θ", "θ", "\\theta"], ["λ", "λ", "\\lambda"], ["μ", "μ", "\\mu"],
    ["π", "π", "\\pi"], ["ρ", "ρ", "\\rho"], ["σ", "σ", "\\sigma"], ["τ", "τ", "\\tau"],
    ["φ", "φ", "\\phi"], ["ω", "ω", "\\omega"],
    ["Δ", "Δ", "\\Delta"], ["Θ", "Θ", "\\Theta"], ["Λ", "Λ", "\\Lambda"],
    ["Σ", "Σ", "\\Sigma"], ["Φ", "Φ", "\\Phi"], ["Ω", "Ω", "\\Omega"]
  ],
  sets: [
    ["∈", "∈", "\\in"], ["∉", "∉", "\\notin"], ["⊂", "⊂", "\\subset"], ["⊃", "⊃", "\\supset"],
    ["⊆", "⊆", "\\subseteq"], ["⊇", "⊇", "\\supseteq"],
    ["∪", "∪", "\\cup"], ["∩", "∩", "\\cap"], ["∅", "∅", "\\emptyset"], ["U", "U", "U"],
    ["∀", "∀", "\\forall"], ["∃", "∃", "\\exists"], ["∴", "∴", "\\therefore"], ["∵", "∵", "\\because"],
    ["⇒", "⇒", "\\Rightarrow"], ["⇔", "⇔", "\\Leftrightarrow"]
  ],
  calc: [
    ["∫", "∫", "\\int"], ["∬", "∬", "\\iint"], ["∮", "∮", "\\oint"],
    ["∑", "∑", "\\sum"], ["∏", "∏", "\\prod"],
    ["∂", "∂", "\\partial"], ["∇", "∇", "\\nabla"],
    ["lim", "lim", "\\lim_{x\\to 0}"], ["dy/dx", "dy/dx", "\\frac{dy}{dx}"],
    ["dx", "dx", "dx"], ["dt", "dt", "dt"],
    ["f(x)", "f(x)", "f(x)"], ["f'(x)", "f'(x)", "f'(x)"]
  ],
  sci: [
    ["→", "→", "\\to"], ["←", "←", "\\leftarrow"], ["⇌", "⇌", "\\rightleftharpoons"],
    ["↑", "↑", "\\uparrow"], ["↓", "↓", "\\downarrow"], ["⇄", "⇄", "\\leftrightarrow"],
    ["v⃗", "v⃗", "\\vec{v}"], ["F⃗", "F⃗", "\\vec{F}"], ["a⃗", "a⃗", "\\vec{a}"],
    ["ΔH", "ΔH", "\\Delta H"], ["mol", "mol", "\\text{ mol}"], ["Hz", "Hz", "\\text{ Hz}"],
    ["Ω", "Ω", "\\Omega"], ["Å", "Å", "\\text{Å}"], ["μm", "μm", "\\mu\\text{m}"]
  ],
  deva: [
    ["।", "।", "।"], ["॥", "॥", "॥"], ["०", "०", "०"], ["१", "१", "१"],
    ["२", "२", "२"], ["३", "३", "३"], ["४", "४", "४"], ["५", "५", "५"],
    ["६", "६", "६"], ["७", "७", "७"], ["८", "८", "८"], ["९", "९", "९"],
    ["क", "क", "क"], ["ख", "ख", "ख"], ["ग", "ग", "ग"], ["घ", "घ", "घ"],
    ["अ", "अ", "अ"], ["आ", "आ", "आ"], ["इ", "इ", "इ"], ["ई", "ई", "ई"],
    ["ँ", "ँ", "ँ"], ["ं", "ं", "ं"], ["ः", "ः", "ः"], ["्", "्", "्"],
    ["रू.", "रू.", "रू."], ["₹", "₹", "₹"], ["ॐ", "ॐ", "ॐ"]
  ]
};

let activePalette = "alg";
let paletteMode = "word"; // 'word' (Word-style natural symbols) | 'latex' ($...$)

function renderPalette() {
  const syms = PALETTES[activePalette] || [];
  $("tb").innerHTML = syms.map(([lbl, wordVal, texVal, cursorOffset]) => {
    const val = paletteMode === "word" ? wordVal : (texVal || wordVal);
    const title = paletteMode === "word" ? `Insert symbol: ${wordVal}` : `Insert LaTeX: ${texVal || wordVal}`;
    const cur = (paletteMode === "word" && cursorOffset) ? ` data-cursor="${cursorOffset}"` : "";
    return `<button class="math-sym-btn" data-val="${esc(val)}"${cur} title="${esc(title)}">${lbl}</button>`;
  }).join("");
}
renderPalette();

if ($("btn-mode-word")) {
  $("btn-mode-word").onclick = () => {
    paletteMode = "word";
    $("btn-mode-word").classList.add("active");
    if ($("btn-mode-latex")) $("btn-mode-latex").classList.remove("active");
    renderPalette();
  };
}
if ($("btn-mode-latex")) {
  $("btn-mode-latex").onclick = () => {
    paletteMode = "latex";
    $("btn-mode-latex").classList.add("active");
    if ($("btn-mode-word")) $("btn-mode-word").classList.remove("active");
    renderPalette();
  };
}

document.querySelectorAll(".math-cat-btn").forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll(".math-cat-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    activePalette = btn.dataset.cat;
    renderPalette();
  };
});

let lastFocusedField = null;
document.addEventListener("focusin", e => {
  if (e.target.matches("textarea, input[type=text]")) {
    lastFocusedField = e.target;
  }
});

$("tb").addEventListener("mousedown", e => e.preventDefault());
$("tb").addEventListener("click", e => {
  const btn = e.target.closest("button");
  if (!btn || !lastFocusedField) return;
  const sn = btn.dataset.val;
  const cursor = +btn.dataset.cursor || 0;
  const f = lastFocusedField;
  const p1 = f.selectionStart;
  const p2 = f.selectionEnd;
  const v = f.value;

  let insertText = sn;
  if (paletteMode === "latex") {
    const insideMath = (v.slice(0, p1).match(/\$/g) || []).length % 2 === 1;
    insertText = insideMath ? sn : `$${sn}$`;
  }

  f.value = v.slice(0, p1) + insertText + v.slice(p2);
  f.focus();
  const newPos = cursor ? p1 + cursor : p1 + insertText.length;
  f.setSelectionRange(newPos, newPos);
  f.dispatchEvent(new Event("input", { bubbles: true }));
});

/* =========================================================================
   Option Layouts & Question HTML
   ========================================================================= */

function lay(q, s) {
  let v = q.ol || s.ol;
  const len = q.o.length;
  if (v === "auto") {
    const maxChars = Math.max(...q.o.map(o =>
      (o || "")
        .replace(/\$|\\[a-zA-Z]+/g, "")
        .replace(/[\u0900-\u0903\u093A-\u094F\u0951-\u0957\u0962-\u0963]/g, "")
        .length
    ));
    if (len === 2) v = maxChars <= 18 ? "row-2" : "col";
    else if (len === 3) v = maxChars <= 14 ? "row-3" : "col";
    else if (len === 5) v = maxChars <= 8 ? "row-5" : "col";
    else v = maxChars <= 10 ? "row" : maxChars <= 28 ? "grid" : "col";
  } else if (v === "row") {
    if (len === 2) v = "row-2";
    else if (len === 3) v = "row-3";
    else if (len === 5) v = "row-5";
  }
  return v;
}

function qHTML(q, i, s) {
  const isTeacher = s.mode === "teacher";
  const ui = getPaperUI(s);
  const marksNum = Number(q.marks) || 1;
  const marksBadge = marksNum !== 1 ? `<span class="q-marks ui-lbl">[${ui.marksBracket(marksNum)}]</span>` : '';

  return `
    <div class="q">
      <div class="q-title">
        <div class="q-stem">
          <b class="q-num ui-lbl">${numLabel(i + 1, s)}.</b>
          <div class="q-text">${rich(q.q)}</div>
        </div>
        ${marksBadge}
      </div>
      ${q.img ? `
        <div class="qimg">
          <img src="${q.img.src}" style="width:${q.img.wmm}mm;aspect-ratio:${q.img.nw}/${q.img.nh}">
        </div>
      ` : ""}
      <div class="opts o-${lay(q, s)}">
        ${q.o.map((o, j) => {
          const isCorrect = isTeacher && q.a === j;
          return `
            <span class="op ${isCorrect ? "correct-marked" : ""}">
              <span class="ui-lbl">(${optLabel(j, s)})</span>
              <span class="ot">${rich(o, 1)}</span>
              ${isCorrect ? '<span class="teacher-tick ui-lbl">✓</span>' : ''}
            </span>
          `;
        }).join("")}
      </div>
    </div>
  `;
}

/* =========================================================================
   Answer Key & OMR Generator
   ========================================================================= */

function keyCompactHTML(s) {
  if (!qs.length) return "";
  s = s && typeof s === "object" ? s : S();
  const ui = getPaperUI(s);
  const items = qs.map((q, i) => `
    <span class="key-compact-item ui-lbl"><b>${numLabel(i + 1, s)}.</b> (${optLabel(q.a, s)})</span>
  `).join("");
  return `
    <div class="key-box">
      <div class="key-box-title ui-lbl">${ui.answerKey}</div>
      <div class="key-compact-items">${items}</div>
    </div>
  `;
}

function keyTableHTML(s) {
  if (!qs.length) return "";
  s = s && typeof s === "object" ? s : S();
  const ui = getPaperUI(s);
  const calculatedMarks = totalMarksCalc();
  const fullMarksText = s.marks && s.marks.toLowerCase() !== "auto"
    ? (isDevScript(s) ? toDevDigits(s.marks) : s.marks)
    : `${numLabel(calculatedMarks, s)} ${ui.marksUnit}`;

  // Quick Answer Matrix: 10 questions per row
  const CHUNK_SIZE = 10;
  let matrixRows = "";
  for (let i = 0; i < qs.length; i += CHUNK_SIZE) {
    const chunk = qs.slice(i, i + CHUNK_SIZE);
    matrixRows += `
      <table class="ak-matrix-table ui-lbl">
        <tr>${chunk.map((q, idx) => `<th>${ui.qPrefix}${numLabel(i + idx + 1, s)}</th>`).join("")}</tr>
        <tr class="ak-ans-row">${chunk.map(q => `<td><b>${optLabel(q.a, s)}</b></td>`).join("")}</tr>
      </table>
    `;
  }

  // Detailed Solutions and Explanations
  let solHtml = "";
  if (s.keyExpl) {
    const cards = qs.map((q, i) => {
      const correctText = q.o && q.o[q.a] ? rich(q.o[q.a], 1) : "";
      const expl = q.exp ? rich(q.exp) : "";
      const marksVal = Number(q.marks) || 1;
      return `
        <div class="ak-sol-card">
          <div class="ak-sol-header">
            <div class="q-stem">
              <b class="q-num ui-lbl">${numLabel(i + 1, s)}.</b>
              <div class="q-text">${rich(q.q)}</div>
            </div>
            <span class="ak-sol-marks ui-lbl">[${ui.marksBracket(marksVal)}]</span>
          </div>
          <div class="ak-sol-correct">
            <span class="ui-lbl">✓ ${ui.correctAns}</span> <b class="ui-lbl">${ui.optionWord} (${optLabel(q.a, s)})</b> ${correctText ? `<span class="ui-lbl">—</span> ${correctText}` : ""}
          </div>
          ${expl ? `<div class="ak-sol-expl"><b class="ui-lbl">${ui.solExpl}</b><br>${expl}</div>` : ""}
        </div>
      `;
    }).join("");

    if (cards) {
      solHtml = `
        <div class="ak-section-title ui-lbl">${ui.detailedSol}</div>
        <div class="ak-solutions-list">${cards}</div>
      `;
    }
  }

  return `
    <div class="ak-container">
      <div class="ak-header">
        ${s.inst ? `<div class="ak-inst">${esc(s.inst)}</div>` : ""}
        <div class="ak-title">${esc(s.title || ui.examFallback)}</div>
        <div class="ak-badge-row">
          <span class="ak-badge ui-lbl">${ui.answerKeyTitle}</span>
        </div>
        <div class="ak-meta-grid">
          ${s.subject ? `<span><b class="ui-lbl">${ui.subject}:</b> ${esc(s.subject)}</span>` : ""}
          ${s.grade ? `<span><b class="ui-lbl">${ui.grade}:</b> ${esc(s.grade)}</span>` : ""}
          ${s.time ? `<span><b class="ui-lbl">${ui.time}:</b> ${esc(s.time)}</span>` : ""}
          <span class="ui-lbl"><b>${ui.totalQs}:</b> ${numLabel(qs.length, s)}</span>
          <span><b class="ui-lbl">${ui.fullMarks}:</b> ${esc(fullMarksText)}</span>
        </div>
      </div>

      <div class="ak-section-title ui-lbl">${ui.quickMatrix}</div>
      <div class="ak-matrix-wrapper">
        ${matrixRows}
      </div>

      ${solHtml}

      <div class="ak-footer ui-lbl">
        <span><b>${ui.evalSig}</b> _________________________</span>
        <span><b>${ui.verifyDate}</b> _________________</span>
        <span><b>${ui.totalEval}</b> ${numLabel(qs.length, s)}</span>
      </div>
    </div>
  `;
}

function omrSheetHTML(s) {
  const ui = getPaperUI(s);
  const qList = qs.length ? qs : Array(20).fill(null);
  const qCount = qList.length;

  // Determine max options across questions (min 4, max 6)
  const maxOpts = Math.max(4, Math.min(6, Math.max(...qList.map(q => q && q.o ? q.o.length : 4))));
  const optLetters = Array.from({ length: maxOpts }, (_, idx) => optLabel(idx, s));

  // Determine optimal column count based on question count
  let cols = 4;
  if (qCount <= 12) cols = 1;
  else if (qCount <= 25) cols = 2;
  else if (qCount <= 50) cols = 3;
  else if (qCount <= 80) cols = 4;
  else cols = 5;

  const perCol = Math.ceil(qCount / cols);

  let colHtml = "";
  for (let c = 0; c < cols; c++) {
    let rowsHtml = "";
    for (let r = 0; r < perCol; r++) {
      const idx = c * perCol + r;
      if (idx >= qCount) break;
      const num = numLabel(String(idx + 1).padStart(2, "0"), s);
      const isBlockEnd = (idx + 1) % 5 === 0 && (r + 1 < perCol) && (idx + 1 < qCount);
      const isAltBlock = Math.floor(idx / 5) % 2 === 1;

      const bubbles = optLetters.map(letter => `
        <span class="omr-bubble" title="${ui.optionWord} ${letter}">${letter}</span>
      `).join("");

      rowsHtml += `
        <div class="omr-q-row ${isAltBlock ? 'omr-row-alt' : ''} ${isBlockEnd ? 'omr-block-end' : ''}">
          <span class="omr-q-num">${num}</span>
          <div class="omr-bubbles-group">
            ${bubbles}
          </div>
        </div>
      `;
    }

    const headerBubbles = optLetters.map(l => `<span class="omr-hdr-bubble">${l}</span>`).join("");

    colHtml += `
      <div class="omr-col-block">
        <div class="omr-col-hdr">
          <span class="omr-hdr-num">${ui.omrQNo}</span>
          <div class="omr-hdr-bubbles">${headerBubbles}</div>
        </div>
        <div class="omr-col-rows">
          ${rowsHtml}
        </div>
      </div>
    `;
  }

  // Generate Roll Number 0-9 Grid (6 digits)
  const numDigits = 6;
  const rollBoxes = Array(numDigits).fill('<div class="omr-roll-box"></div>').join("");
  let rollGridRows = "";
  for (let d = 0; d <= 9; d++) {
    const dlbl = numLabel(d, s);
    const digitBubbles = Array(numDigits).fill(`<span class="omr-bubble sm">${dlbl}</span>`).join("");
    rollGridRows += `
      <div class="omr-roll-row">
        <span class="omr-digit-lbl">${dlbl}</span>
        ${digitBubbles}
      </div>
    `;
  }

  // Set Code bubbles (A-D or क-घ)
  const setBubbles = [0, 1, 2, 3].map(idx => {
    const lbl = optLabel(idx, s);
    return `
    <div class="omr-set-item">
      <span class="omr-bubble sm">${lbl}</span>
      <span class="omr-set-lbl">${lbl}</span>
    </div>
  `;
  }).join("");

  const isLeg = isLegacyNepaliFont(s);
  const instDisplay = s.inst ? (isLeg ? s.inst : s.inst.toUpperCase()) : "EXAMINATION BOARD / INSTITUTION";
  const titleDisplay = s.title ? (isLeg ? s.title : s.title.toUpperCase()) : ui.examFallback.toUpperCase();

  return `
    <div class="omr-sheet-wrapper${isLeg ? " legacy-nepali" : ""}" style="font-family:${paperFontCss(s.font)}">
      <!-- Corner Fiducial Marks (Optical Alignment) -->
      <div class="omr-fiducial omr-fid-tl"></div>
      <div class="omr-fiducial omr-fid-tr"></div>
      <div class="omr-fiducial omr-fid-bl"></div>
      <div class="omr-fiducial omr-fid-br"></div>

      <!-- Main OMR Content Container -->
      <div class="omr-main-container">
        
        <!-- Top Exam Header -->
        <div class="omr-exam-header">
          <div class="omr-inst-title">${esc(instDisplay)}</div>
          <div class="omr-exam-title">${esc(titleDisplay)}</div>
          <div class="omr-sheet-badge ui-lbl">★ ${ui.omrTitle} ★</div>
          
          <div class="omr-meta-strip">
            <span><b class="ui-lbl">${ui.subject}:</b> ${esc(s.subject || "-")}</span>
            <span><b class="ui-lbl">${ui.grade}:</b> ${esc(s.grade || "-")}</span>
            <span class="ui-lbl"><b>${ui.date}:</b> ___________</span>
            <span><b class="ui-lbl">${ui.fullMarks}:</b> ${esc(s.marks && s.marks.toLowerCase() !== "auto" ? numLabel(s.marks, s) : numLabel(totalMarksCalc(), s))}</span>
          </div>
        </div>

        <!-- Upper Grid: Candidate Details, Roll No Matrix, Set Code & Signatures -->
        <div class="omr-top-grid ui-lbl">
          
          <!-- Box 1: Candidate Particulars & Signatures -->
          <div class="omr-box omr-cand-box">
            <div class="omr-box-title">${ui.omrCandBox}</div>
            <div class="omr-cand-fields">
              <div class="omr-field-line">
                <span class="omr-lbl">${ui.omrName}</span>
                <span class="omr-line"></span>
              </div>
              <div class="omr-field-line">
                <span class="omr-lbl">${ui.omrFather}</span>
                <span class="omr-line"></span>
              </div>
              <div class="omr-cand-row">
                <div class="omr-field-line" style="flex:1">
                  <span class="omr-lbl">${ui.omrRollWords}</span>
                  <span class="omr-line"></span>
                </div>
                <div class="omr-field-line" style="width:100px">
                  <span class="omr-lbl">${ui.omrRoom}</span>
                  <span class="omr-line"></span>
                </div>
              </div>
            </div>

            <div class="omr-signatures-grid">
              <div class="omr-sig-box">
                <div class="omr-sig-space"></div>
                <div class="omr-sig-label">${ui.omrSigCand}</div>
              </div>
              <div class="omr-sig-box">
                <div class="omr-sig-space"></div>
                <div class="omr-sig-label">${ui.omrSigInv}</div>
              </div>
            </div>
          </div>

          <!-- Box 2: Roll Number / Candidate ID with 0-9 Matrix -->
          <div class="omr-box omr-roll-box-container">
            <div class="omr-box-title">${ui.omrRollBox}</div>
            <div class="omr-roll-write-row">
              <span style="width:12px"></span>
              ${rollBoxes}
            </div>
            <div class="omr-roll-matrix">
              ${rollGridRows}
            </div>
          </div>

          <!-- Box 3: Test Booklet Set Code -->
          <div class="omr-box omr-set-box-container">
            <div class="omr-box-title">${ui.omrSetBox}</div>
            <div class="omr-set-sub">${ui.omrSetSub}</div>
            <div class="omr-set-grid">
              ${setBubbles}
            </div>
            <div class="omr-eval-box">
              <div class="omr-eval-title">${ui.omrScore}</div>
              <div class="omr-eval-marks">_____</div>
            </div>
          </div>

        </div>

        <!-- Instructions Ribbon -->
        <div class="omr-instructions-ribbon ui-lbl">
          <div class="omr-inst-left">
            <span class="omr-inst-tag">${ui.omrInstTag}</span>
            <span>${ui.omrInst1}</span>
            <span>${ui.omrInst2}</span>
            <span>${ui.omrInst3}</span>
          </div>
          <div class="omr-inst-examples">
            <div class="omr-ex-item"><span class="omr-ex-lbl">${ui.omrCorrectEx}</span> <span class="omr-bubble sm filled">${optLetters[0]}</span></div>
            <div class="omr-ex-item"><span class="omr-ex-lbl">${ui.omrWrongEx}</span> <span class="omr-bubble sm strike">✓</span> <span class="omr-bubble sm strike">✕</span> <span class="omr-bubble sm strike">◐</span></div>
          </div>
        </div>

        <!-- Main Answer Bubble Response Grid -->
        <div class="omr-responses-container ui-lbl">
          <div class="omr-responses-title">${ui.omrRespTitle}</div>
          <div class="omr-questions-grid omr-cols-${cols}">
            ${colHtml}
          </div>
        </div>

        <!-- Footer / Timing Marks -->
        <div class="omr-footer-bar">
          <div class="omr-timing-bar">
            ${Array(34).fill('<span class="omr-timing-tick"></span>').join("")}
          </div>
          <div class="omr-footer-text">
            <span>MCQ PAPER MAKER PRO — STANDARDIZED OMR SCANNER SHEET</span>
            <span>DO NOT CREASE OR BEND THIS PAGE</span>
          </div>
        </div>

      </div>
    </div>
  `;
}

/* =========================================================================
   Pagination & Screen Preview Layout Engine
   ========================================================================= */

function dimsMM(s) {
  let d = [210, 297]; // A4 default
  if (s.size === "Letter") d = [215.9, 279.4];
  if (s.size === "Legal") d = [215.9, 355.6];
  return s.or === "l" ? [d[1], d[0]] : d;
}

let previewDebounceTimer = null;
function debouncedPreview() {
  clearTimeout(previewDebounceTimer);
  previewDebounceTimer = setTimeout(preview, 100);
}

let currentZoom = "fit";

function getMargins(s) {
  const m = s.margin || "compact";
  // Returns: top/bot/side = sheet outer padding (mm); print = @page margin; gutter = inner cut-edge padding per tile
  if (m === "tight")   return { top: 4,  side: 5,  bot: 4,  print: 3,  gutter: 6  };
  if (m === "compact") return { top: 6,  side: 8,  bot: 6,  print: 5,  gutter: 8  };
  if (m === "normal")  return { top: 10, side: 12, bot: 10, print: 8,  gutter: 12 };
  if (m === "spacious")return { top: 14, side: 16, bot: 14, print: 12, gutter: 16 };
  // duplex: generous outer margin + wide gutter so front/back content clears the cut line
  // outer side 12mm, gutter 18mm (9mm each side of cut = 18mm safe zone at cut)
  return { top: 12, side: 12, bot: 12, print: 10, gutter: 18, duplex: true };
}

function preview() {
  const s = S();
  const [w, h] = dimsMM(s);
  const mg = getMargins(s);
  const isMultiCopy = s.copies > 1;
  const tc = tileCols(s);
  const rows = s.copies / tc;

  $("cols").disabled = isMultiCopy;

  // Update mode tags and sidebar buttons
  const isTeacher = s.mode === "teacher";
  const tag = $("preview-mode-tag");
  if (tag) {
    tag.textContent = isTeacher ? "Teacher Master Copy" : "Student Copy";
    tag.classList.toggle("is-teacher", isTeacher);
  }
  const btnStudent = $("btn-mode-student");
  const btnTeacher = $("btn-mode-teacher");
  if (btnStudent && btnTeacher) {
    btnStudent.classList.toggle("active", !isTeacher);
    btnTeacher.classList.toggle("active", isTeacher);
  }
  if ($("btn-quick-toggle")) {
    const iconEl = $("mode-fab-icon");
    const labelEl = $("mode-fab-label");
    if (iconEl && labelEl) {
      iconEl.innerHTML = ic(isTeacher ? "check-sq" : "user");
      labelEl.textContent = isTeacher ? "Teacher View" : "Student View";
    }
  }

  const isLeg = isLegacyNepaliFont(s);
  syncEditorFontMode(s);

  // Compute Full Marks display
  const ui = getPaperUI(s);
  const calculatedMarks = totalMarksCalc();
  const fullMarksText = s.marks && s.marks.toLowerCase() !== "auto"
    ? numLabel(s.marks, s)
    : `${numLabel(calculatedMarks, s)} ${ui.marksUnit}`;

  const makeExamHeader = () => {
    const hasMeta = s.subject || s.grade || s.time || (s.marks && s.marks.toLowerCase() !== "auto") || calculatedMarks;
    const hasStudent = s.showName || s.showRoll || s.showSec || s.showDate;

    return `
      <div class="exam-header">
        ${s.inst ? `<div class="inst-name">${esc(s.inst)}</div>` : ""}
        <div class="exam-title">${esc(s.title)}</div>
        ${hasMeta ? `
          <div class="exam-meta-grid">
            ${s.subject ? `<span><b class="ui-lbl">${ui.subject}:</b> ${esc(s.subject)}</span>` : ""}
            ${s.grade ? `<span><b class="ui-lbl">${ui.grade}:</b> ${esc(s.grade)}</span>` : ""}
            ${s.time ? `<span><b class="ui-lbl">${ui.time}:</b> ${esc(s.time)}</span>` : ""}
            <span><b class="ui-lbl">${ui.fullMarks}:</b> ${esc(fullMarksText)}</span>
          </div>
        ` : ""}
        ${s.instructions ? `<div class="exam-instructions">${esc(s.instructions)}</div>` : ""}
        ${hasStudent ? `
          <div class="student-info-box ui-lbl">
            ${s.showName ? `<span>${ui.name}: ____________________</span>` : ""}
            ${s.showRoll ? `<span>${ui.roll}: ________</span>` : ""}
            ${s.showSec ? `<span>${ui.sec}: ______</span>` : ""}
            ${s.showDate ? `<span>${ui.date}: ________</span>` : ""}
          </div>
        ` : ""}
      </div>
    `;
  };

  // Build items list
  const its = qs.map((q, i) => qHTML(q, i, s));
  if (s.keyMode === "end" && qs.length) {
    its.push(keyCompactHTML(s));
  }

  const wrap = $("wrap");
  wrap.innerHTML = "";
  const sheets = [];
  let idx = 0;

  // Pagination loop
  do {
    const isFirstPage = sheets.length === 0;
    const sh = document.createElement("div");
    sh.className = "sheet" + (isLeg ? " legacy-nepali" : "");
    // Multi-copy: tiles handle all padding internally; outer sheet gets no padding (border shown instead)
    const sheetPad = isMultiCopy
      ? `0mm`
      : `${mg.top}mm ${mg.side}mm ${mg.bot}mm`;
    sh.style.cssText = `width:${w}mm;height:${h}mm;padding:${sheetPad};font-family:${paperFontCss(s.font)};font-size:${s.fs}pt`;

    const tl = document.createElement("div");
    tl.className = "tiles";
    tl.style.cssText = `grid-template-columns:repeat(${tc},minmax(0,1fr));grid-template-rows:repeat(${rows},minmax(0,1fr))`;

    const bodies = [];
    const gutter = mg.gutter || mg.side;
    for (let t = 0; t < s.copies; t++) {
      const tile = document.createElement("div");
      tile.className = "tile" + (isMultiCopy ? " c" : "");
      // Per-tile gutter: apply half of gutter to each inner edge so total gap at cut = gutter mm
      if (isMultiCopy) {
        const col = t % tc; // column index
        const row = Math.floor(t / tc); // row index
        const halfG = (gutter / 2).toFixed(1);
        const outerSide = mg.side;
        // Horizontal: left tile gets normal left, inner right; right tile gets inner left, normal right
        const pl = tc > 1 ? (col === 0 ? `${outerSide}mm` : `${halfG}mm`) : `${outerSide}mm`;
        const pr = tc > 1 ? (col === tc - 1 ? `${outerSide}mm` : `${halfG}mm`) : `${outerSide}mm`;
        // Vertical: top tile gets normal top, inner bottom; bottom tile gets inner top, normal bottom
        const pt = rows > 1 ? (row === 0 ? `${mg.top}mm` : `${halfG}mm`) : `${mg.top}mm`;
        const pb = rows > 1 ? (row === rows - 1 ? `${mg.bot}mm` : `${halfG}mm`) : `${mg.bot}mm`;
        tile.style.cssText = `padding:${pt} ${pr} ${pb} ${pl};box-sizing:border-box;`;
      }
      tile.innerHTML = (isFirstPage ? makeExamHeader() : "") + `<div class="body" style="column-count:${isMultiCopy ? 1 : s.cols}"></div>`;
      tl.appendChild(tile);
      bodies.push(tile.querySelector(".body"));
    }
    // Render cut guides between tiles
    if (isMultiCopy) {
      if (tc > 1) {
        // Vertical cut line (between columns)
        const vCut = document.createElement("div");
        vCut.className = "cut-v";
        vCut.innerHTML = `<span class="cut-label">✂ Cut here</span>`;
        sh.appendChild(vCut);
      }
      if (rows > 1) {
        // Horizontal cut line (between rows)
        const hCut = document.createElement("div");
        hCut.className = "cut-h";
        hCut.innerHTML = `<span class="cut-label cut-label-h">✂ Cut here</span>`;
        sh.appendChild(hCut);
      }
    }

    sh.appendChild(tl);
    wrap.appendChild(sh);
    sheets.push(sh);
    const b0 = bodies[0];
    if (!b0) break;
    const tile0 = b0.closest ? (b0.closest(".tile") || b0.parentElement) : (b0.parentElement || null);
    let k = 0;
    while (idx + k < its.length) {
      b0.insertAdjacentHTML("beforeend", its[idx + k]);
      const overflows =
        b0.scrollHeight > b0.clientHeight ||
        b0.scrollWidth > b0.clientWidth + 1 ||
        (tile0 && tile0.scrollHeight > tile0.clientHeight) ||
        sh.scrollHeight > sh.clientHeight;

      if (overflows) {
        if (k > 0) b0.lastElementChild.remove();
        else k = 1; // Question is larger than whole page, keep to avoid infinite loop
        break;
      }
      k++;
    }
    idx += k;

    // Sync content to other tiles for 2 or 4 copies
    for (let t = 1; t < bodies.length; t++) {
      bodies[t].innerHTML = b0.innerHTML;
    }
  } while (idx < its.length && sheets.length < 50);

  // Dedicated Separate Page for Answer Key
  if (s.keyMode === "separate" && qs.length) {
    const sh = document.createElement("div");
    sh.className = "sheet" + (isLeg ? " legacy-nepali" : "");
    const padTop = Math.max(12, mg.top);
    const padSide = Math.max(14, mg.side);
    const padBot = Math.max(12, mg.bot);
    sh.style.cssText = `width:${w}mm;height:${h}mm;padding:${padTop}mm ${padSide}mm ${padBot}mm;font-family:${paperFontCss(s.font)};font-size:${s.fs}pt;box-sizing:border-box`;
    sh.innerHTML = keyTableHTML(s);
    wrap.appendChild(sh);
    sheets.push(sh);
  }

  // Attached Printable OMR Bubble Sheet
  if (s.showOMR && qs.length) {
    const sh = document.createElement("div");
    sh.className = "sheet";
    sh.style.cssText = `width:${w}mm;height:${h}mm;padding:0;overflow:hidden`;
    sh.innerHTML = omrSheetHTML(s);
    wrap.appendChild(sh);
    sheets.push(sh);
  }

  // Zoom and layout scaling calculation
  applyZoom(sheets, w, h);

  // Dynamic Print Stylesheet
  let st = $("pg");
  if (!st) {
    st = document.createElement("style");
    st.id = "pg";
    document.head.appendChild(st);
  }
  st.textContent = `
    @page {
      size: ${s.size} ${s.or === "l" ? "landscape" : "portrait"};
      margin: 0;
    }
    @media print {
      .sheet {
        width: ${w}mm !important;
        height: ${h}mm !important;
        max-width: ${w}mm !important;
        max-height: ${h}mm !important;
        margin: 0 !important;
        position: relative;
        box-sizing: border-box !important;
      }
      .cut-v, .cut-h, .cut-label,
      .preview-mode-fab,
      .preview-print-fab,
      .zoom-fab,
      .pl,
      .preview-toolbar,
      .status-bar,
      .noprint,
      aside {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
      }
    }
  `;

  if ($("page-count-badge")) {
    $("page-count-badge").textContent = `${sheets.length} Page${sheets.length > 1 ? 's' : ''}`;
  }
  queueSave();
}

function applyZoom(sheets, w, h) {
  const scrollEl = $("wrap") ? $("wrap").parentElement : null;
  const containerW = (scrollEl ? scrollEl.clientWidth : window.innerWidth) - 32;
  const containerH = (scrollEl ? scrollEl.clientHeight : window.innerHeight) - 40;
  const scaleW = containerW / (w * 3.7795);
  const scaleH = containerH / (h * 3.7795);
  const baseScale = Math.min(scaleW, scaleH);

  let z = 1;
  if (currentZoom === "fit") {
    z = Math.min(1.25, Math.max(0.35, baseScale));
    $("z-val").textContent = "Fit";
  } else {
    z = Number(currentZoom) || 1;
    $("z-val").textContent = Math.round(z * 100) + "%";
  }

  sheets.forEach((sh, i) => {
    let sw = sh.parentElement;
    if (!sw || !sw.classList.contains("sw")) {
      sw = document.createElement("div");
      sw.className = "sw";
      $("wrap").insertBefore(sw, sh);
      sw.appendChild(sh);

      if (sheets.length > 1) {
        const pl = document.createElement("div");
        pl.className = "pl noprint";
        pl.textContent = `Page ${i + 1} of ${sheets.length}`;
        sw.insertBefore(pl, sh);
      }
    }
    sw.style.width = `${w * z}mm`;
    sw.style.height = `${h * z}mm`;
    sh.style.transform = `scale(${z})`;
  });
}

// Zoom controls
$("z-out").onclick = () => {
  let cur = currentZoom === "fit" ? 0.8 : Number(currentZoom);
  currentZoom = Math.max(0.4, Math.round((cur - 0.1) * 10) / 10);
  preview();
};
$("z-in").onclick = () => {
  let cur = currentZoom === "fit" ? 0.8 : Number(currentZoom);
  currentZoom = Math.min(1.8, Math.round((cur + 0.1) * 10) / 10);
  preview();
};
$("z-fit").onclick = () => {
  currentZoom = "fit";
  preview();
};
$("z-100").onclick = () => {
  currentZoom = 1;
  preview();
};
if ($("btn-mode-student")) {
  $("btn-mode-student").onclick = () => {
    $("mode").value = "student";
    preview();
  };
}
if ($("btn-mode-teacher")) {
  $("btn-mode-teacher").onclick = () => {
    $("mode").value = "teacher";
    preview();
  };
}
if ($("btn-quick-toggle")) {
  $("btn-quick-toggle").onclick = () => {
    const newMode = $("mode").value === "student" ? "teacher" : "student";
    $("mode").value = newMode;
    preview();
  };
}

// Listen to all setup input changes
[
  "inst", "title", "subject", "grade", "time", "marks", "instructions",
  "hdr-name", "hdr-roll", "hdr-sec", "hdr-date",
  "size", "or", "margin", "cols", "copies", "font", "script", "fs", "ol", "mode", "key-mode", "key-expl", "show-omr"
].forEach(id => {
  const el = $(id);
  if (!el) return;
  el.addEventListener("input", () => {
    if (id === "script") renderList();
    debouncedPreview();
  });
  if (id === "script") {
    el.addEventListener("change", () => {
      renderList();
      debouncedPreview();
    });
  }
});

// Sync answer-key dropdowns: top-key-mode and key-mode-export mirror key-mode (authoritative)
["top-key-mode", "key-mode-export"].forEach(id => {
  const el = $(id);
  if (!el) return;
  el.addEventListener("change", () => {
    $("key-mode").value = el.value;
    const other = id === "top-key-mode" ? "key-mode-export" : "top-key-mode";
    if ($(other)) $(other).value = el.value;
    debouncedPreview();
  });
});
// key-mode (Setup tab) also syncs the mirrors when changed via Setup tab
$("key-mode").addEventListener("change", () => {
  const v = $("key-mode").value;
  if ($("top-key-mode")) $("top-key-mode").value = v;
  if ($("key-mode-export")) $("key-mode-export").value = v;
  debouncedPreview();
});

window.addEventListener("resize", debouncedPreview);

/* =========================================================================
   PDF Auto-Download — html2canvas + jsPDF (page-by-page capture)
   ========================================================================= */

async function buildPdfBlob() {
  preview();
  const s = S();

  const sizeMap = {
    A4: [210, 297], A3: [297, 420], A5: [148, 210],
    Letter: [215.9, 279.4], Legal: [215.9, 355.6]
  };
  const [w, h] = sizeMap[s.size] || [210, 297];
  const isLandscape = s.or === "l";
  const pdfW = isLandscape ? h : w;
  const pdfH = isLandscape ? w : h;
  const pxW = Math.round(pdfW * 3.7795);
  const pxH = Math.round(pdfH * 3.7795);

  const safeTitle = safeFileName(s.title, "Exam");
  const modeLabel = s.mode === "teacher" ? "AnswerKey" : "StudentCopy";
  const filename = safeTitle + "_" + modeLabel + ".pdf";

  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }
  let attempts = 0;
  while ((typeof html2canvas === "undefined" || typeof window.jspdf === "undefined") && attempts < 40) {
    await new Promise(r => setTimeout(r, 200));
    attempts++;
  }
  if (typeof html2canvas === "undefined") throw new Error("html2canvas library not loaded.");
  if (!window.jspdf || !window.jspdf.jsPDF) throw new Error("jsPDF library not loaded.");

  const sheets = Array.from($("wrap").querySelectorAll(".sheet"));
  if (!sheets.length) throw new Error("No sheets found. Please generate a preview first.");

  const savedTransforms = sheets.map(sh => sh.style.transform);
  const wrappers = sheets.map(sh => sh.closest(".sw") || sh.parentElement);
  const savedWrappers = wrappers.map(sw => ({
    w: sw.style.width, h: sw.style.height, ov: sw.style.overflow
  }));

  sheets.forEach(sh => {
    sh.style.transform = "scale(1)";
    sh.style.transformOrigin = "top left";
  });
  wrappers.forEach(sw => {
    sw.style.width = pdfW + "mm";
    sw.style.height = pdfH + "mm";
    sw.style.overflow = "visible";
  });

  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

  const canvases = [];
  try {
    for (const sh of sheets) {
      const c = await html2canvas(sh, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        logging: false,
        width: pxW,
        height: pxH,
        scrollX: 0,
        scrollY: 0,
        backgroundColor: "#ffffff"
      });
      canvases.push(c);
    }
  } finally {
    sheets.forEach((sh, i) => { sh.style.transform = savedTransforms[i]; });
    wrappers.forEach((sw, i) => {
      sw.style.width = savedWrappers[i].w;
      sw.style.height = savedWrappers[i].h;
      sw.style.overflow = savedWrappers[i].ov;
    });
  }

  const { jsPDF } = window.jspdf;
  const orient = isLandscape ? "landscape" : "portrait";
  const pdf = new jsPDF({ unit: "mm", format: [pdfW, pdfH], orientation: orient });

  canvases.forEach((canvas, i) => {
    if (i > 0) pdf.addPage([pdfW, pdfH], orient);
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.97), "JPEG", 0, 0, pdfW, pdfH);
  });

  return { blob: pdf.output("blob"), filename };
}

async function downloadPDF() {
  const fab = $("btn-top-print");
  const bpdfBtn = $("bpdf");
  const origPdfHtml = bpdfBtn ? bpdfBtn.innerHTML : "";
  if (fab) { fab.style.opacity = "0.45"; fab.style.pointerEvents = "none"; }
  if (bpdfBtn) { bpdfBtn.disabled = true; bpdfBtn.textContent = "Generating\u2026"; }

  try {
    const { blob, filename } = await buildPdfBlob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2500);
  } catch (err) {
    console.error("PDF generation failed:", err);
    alert("PDF download failed: " + err.message + "\n\nOpening browser print dialog instead.");
    window.print();
  } finally {
    if (fab) { fab.style.opacity = ""; fab.style.pointerEvents = ""; }
    if (bpdfBtn) { bpdfBtn.disabled = false; bpdfBtn.innerHTML = origPdfHtml; }
  }
}

$("bprint").onclick = () => { preview(); window.print(); };
$("bpdf").onclick = () => downloadPDF();
$("btn-top-print").onclick = () => downloadPDF();

/* =========================================================================
   DOCX Export
   ========================================================================= */

async function mathPNG(tex, disp, fpx) {
  const k = (disp ? "d" : "i") + fpx + tex;
  const svg = MathJax.tex2svg(tex, { display: !!disp }).querySelector("svg");
  if (!svg) return null;
  const vb = svg.getAttribute("viewBox").split(/\s+/).map(Number);
  const w = (vb[2] / 1000) * fpx;
  const h = (vb[3] / 1000) * fpx;

  svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  svg.setAttribute("width", w + "px");
  svg.setAttribute("height", h + "px");
  svg.removeAttribute("style");

  const xml = svg.outerHTML.replace(/currentColor/g, "#000");
  const img = new Image();
  await new Promise((ok, no) => {
    img.onload = ok;
    img.onerror = no;
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml);
  });

  const sc = 3;
  const cv = document.createElement("canvas");
  cv.width = Math.ceil(w * sc);
  cv.height = Math.ceil(h * sc);
  cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
  const blob = await new Promise(r => cv.toBlob(r));
  return { data: new Uint8Array(await blob.arrayBuffer()), w, h };
}

async function ensureDocxLib() {
  if (window.docx) return;
  await new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js";
    s.onload = res;
    s.onerror = () => rej(new Error("Failed to load DOCX library. Please check your internet connection."));
    document.head.appendChild(s);
  });
}

async function buildDocxBlob() {
  await ensureDocxLib();
  const D = docx;
  const s = S();
  const sz = s.fs * 2;
  const fpx = (s.fs * 96) / 72;

  const ui = getPaperUI(s);

  // Resolve fonts for Microsoft Word (including Complex Script / Devanagari & legacy Nepali fonts)
  let fontName = "Times New Roman";
  if (s.font.includes("Preeti")) fontName = "Preeti";
  else if (s.font.includes("Kantipur")) fontName = "Kantipur";
  else if (s.font.includes("Fontasy")) fontName = "Fontasy Himali";
  else if (s.font.includes("Sagarmatha")) fontName = "Sagarmatha";
  else if (s.font.includes("Noto Sans Devanagari")) fontName = "Noto Sans Devanagari";
  else if (s.font.includes("Noto Serif Devanagari")) fontName = "Noto Serif Devanagari";
  else if (s.font.includes("Mangal")) fontName = "Mangal";
  else if (s.font.includes("Kokila")) fontName = "Kokila";
  else if (s.font.includes("Arial")) fontName = "Arial";
  else if (s.font.includes("Calibri")) fontName = "Calibri";
  else if (s.font.includes("Georgia")) fontName = "Georgia";
  else if (s.font.includes("Cambria")) fontName = "Cambria";
  else if (s.font.includes("Garamond")) fontName = "Garamond";
  else if (s.font.includes("Courier")) fontName = "Courier New";

  const isLeg = isLegacyNepaliFont(s);
  const csFontName = /Devanagari|Mangal|Kokila/i.test(fontName) ? fontName : "Mangal";
  const wordFont = {
    ascii: fontName,
    hAnsi: fontName,
    eastAsia: fontName,
    cs: csFontName
  };
  const uiFont = isLeg
    ? { ascii: "Times New Roman", hAnsi: "Times New Roman", eastAsia: "Times New Roman", cs: "Mangal" }
    : wordFont;

  const nb = { style: D.BorderStyle.NONE, size: 0, color: "FFFFFF" };
  const nob = { top: nb, bottom: nb, left: nb, right: nb, insideHorizontal: nb, insideVertical: nb };
  const dims = s.size === "A4" ? [11906, 16838] : [12240, 15840];
  const page = {
    size: {
      width: dims[0],
      height: dims[1],
      orientation: s.or === "l" ? D.PageOrientation.LANDSCAPE : D.PageOrientation.PORTRAIT
    },
    margin: { top: 720, bottom: 720, left: 720, right: 720 }
  };

  const U = (s.or === "l" ? dims[1] : dims[0]) - 1440;
  const tc = tileCols(s);
  const inner = s.copies === 1 ? Math.floor((U - 420 * (s.cols - 1)) / s.cols) : Math.floor(U / tc) - 280;
  const avail = (inner / 15) * 0.95;
  const DXA = D.WidthType.DXA;

  // Full Marks display logic
  const calculatedMarks = totalMarksCalc();
  const fullMarksText = s.marks && s.marks.toLowerCase() !== "auto"
    ? numLabel(s.marks, s)
    : `${numLabel(calculatedMarks, s)} ${ui.marksUnit}`;

  const head = () => {
    const hList = [];
    if (s.inst) {
      hList.push(new D.Paragraph({
        alignment: D.AlignmentType.CENTER,
        children: [new D.TextRun({ text: isLeg ? s.inst : s.inst.toUpperCase(), bold: true, size: sz + 6, font: wordFont })],
        spacing: { before: 0, after: 20 }
      }));
    }
    hList.push(new D.Paragraph({
      alignment: D.AlignmentType.CENTER,
      children: [new D.TextRun({ text: s.title || ui.examFallback, bold: true, size: sz + 2, font: wordFont })],
      spacing: { before: 0, after: 30 }
    }));

    const metaRuns = [];
    const addMetaItem = (lbl, val, addSep) => {
      if (addSep) metaRuns.push(new D.TextRun({ text: "    |    ", bold: true, size: sz - 2, font: uiFont }));
      metaRuns.push(new D.TextRun({ text: `${lbl}: `, bold: true, size: sz - 2, font: uiFont }));
      metaRuns.push(new D.TextRun({ text: String(val), bold: true, size: sz - 2, font: wordFont }));
    };
    if (s.subject) addMetaItem(ui.subject, s.subject, false);
    if (s.grade) addMetaItem(ui.grade, s.grade, metaRuns.length > 0);
    if (s.time) addMetaItem(ui.time, s.time, metaRuns.length > 0);
    addMetaItem(ui.fullMarks, fullMarksText, metaRuns.length > 0);

    hList.push(new D.Paragraph({
      alignment: D.AlignmentType.CENTER,
      children: metaRuns,
      spacing: { before: 0, after: 50 },
      border: {
        bottom: { style: D.BorderStyle.SINGLE, size: 8, color: "000000", space: 4 }
      }
    }));

    if (s.instructions) {
      hList.push(new D.Paragraph({
        children: [
          new D.TextRun({ text: `${ui.instructions}: `, italics: true, size: sz - 2, font: uiFont }),
          new D.TextRun({ text: s.instructions, italics: true, size: sz - 2, font: wordFont })
        ],
        spacing: { before: 40, after: 60 }
      }));
    }

    const hasStudent = s.showName || s.showRoll || s.showSec || s.showDate;
    if (hasStudent) {
      if (s.copies === 1) {
        const parts = [];
        if (s.showName) parts.push(`${ui.name}: _______________________________`);
        if (s.showRoll) parts.push(`${ui.roll}: _________`);
        if (s.showSec) parts.push(`${ui.sec}: _______`);
        if (s.showDate) parts.push(`${ui.date}: _________`);
        hList.push(new D.Paragraph({
          children: [new D.TextRun({ text: parts.join("    "), size: sz - 2, font: uiFont })],
          spacing: { before: 30, after: 90 }
        }));
      } else {
        if (s.showName) {
          hList.push(new D.Paragraph({
            children: [new D.TextRun({ text: `${ui.name}: _______________________________________`, size: sz - 2, font: uiFont })],
            spacing: { before: 20, after: 20 }
          }));
        }
        const subParts = [];
        if (s.showRoll) subParts.push(`${ui.roll}: ________`);
        if (s.showSec) subParts.push(`${ui.sec}: ______`);
        if (s.showDate) subParts.push(`${ui.date}: ________`);
        if (subParts.length) {
          hList.push(new D.Paragraph({
            children: [new D.TextRun({ text: subParts.join("     "), size: sz - 2, font: uiFont })],
            spacing: { before: 0, after: 80 }
          }));
        }
      }
    }
    return hList;
  };

  const rp = async (t, o = {}) => {
    const out = [];
    let first = true;
    let runs = o.pre
      ? (o.hang
          ? [new D.TextRun({ text: o.pre.trimEnd(), bold: !!o.bp, font: uiFont, size: sz }), new D.TextRun({ children: [new D.Tab()], font: uiFont, size: sz })]
          : [new D.TextRun({ text: o.pre, bold: !!o.bp, font: uiFont, size: sz })])
      : [];

    const flush = al => {
      out.push(new D.Paragraph({
        children: runs.length ? runs : [new D.TextRun({ text: "", font: wordFont, size: sz })],
        alignment: al,
        indent: o.hang ? { left: o.hang, hanging: first ? o.hang : 0 } : undefined,
        tabStops: first && o.hang && o.pre ? [{ type: D.TabStopType.LEFT, position: o.hang }] : undefined,
        spacing: { before: first ? (o.before || 0) : 0, after: o.after ?? 40 },
        keepNext: !!o.kn
      }));
      runs = [];
      first = false;
    };

    for (const g of segs(t || "")) {
      if (g.t !== undefined) {
        const mdParts = g.t.split(/(\*\*.*?\*\*|\*.*?\*)/g);
        for (const part of mdParts) {
          if (!part) continue;
          let isB = false, isIt = false, clean = part;
          if (part.startsWith("**") && part.endsWith("**") && part.length >= 4) {
            isB = true;
            clean = part.slice(2, -2);
          } else if (part.startsWith("*") && part.endsWith("*") && part.length >= 2) {
            isIt = true;
            clean = part.slice(1, -1);
          }
          clean.split("\n").forEach((ln, i) => {
            runs.push(new D.TextRun({
              text: ln,
              bold: isB,
              italics: isIt,
              font: wordFont,
              size: sz,
              break: i ? 1 : 0
            }));
          });
        }
        continue;
      }
      let m = null;
      if (mj()) {
        try { m = await mathPNG(g.m, g.d && !o.inl, fpx); } catch (e) {}
      }
      if (!m) {
        runs.push(new D.TextRun({ text: "$" + g.m + "$", font: wordFont, size: sz }));
        continue;
      }
      const im = new D.ImageRun({
        data: m.data,
        type: "png",
        transformation: { width: Math.max(1, Math.round(m.w)), height: Math.max(1, Math.round(m.h)) }
      });
      if (g.d && !o.inl) {
        if (runs.length) flush();
        runs.push(im);
        flush(D.AlignmentType.CENTER);
      } else {
        runs.push(im);
      }
    }
    if (runs.length || !out.length) flush();
    return out;
  };

  const qImg = q => {
    if (!q.img) return [];
    const data = Uint8Array.from(atob(q.img.src.split(",")[1]), c => c.charCodeAt(0));
    const w = Math.min((q.img.wmm * 96) / 25.4, avail);
    const hh = (w * q.img.nh) / q.img.nw;
    return [new D.Paragraph({
      alignment: D.AlignmentType.CENTER,
      keepNext: true,
      spacing: { after: 40 },
      children: [new D.ImageRun({ data, type: "png", transformation: { width: Math.round(w), height: Math.round(hh) } })]
    })];
  };

  const body = async () => {
    const out = [];
    const isTeacher = s.mode === "teacher";

    for (const [i, q] of qs.entries()) {
      const marksVal = Number(q.marks) || 1;
      const marksTxt = marksVal !== 1 ? `  [${ui.marksBracket(marksVal)}]` : "";
      out.push(...await rp((q.q || "") + marksTxt, {
        pre: `${numLabel(i + 1, s)}. `,
        bp: 1,
        hang: 340,
        before: 80,
        kn: 1,
        after: 35
      }));
      out.push(...qImg(q));

      const ly = lay(q, s);
      const optCount = q.o ? q.o.length : 0;

      if (ly === "col") {
        for (let j = 0; j < optCount; j++) {
          const isAns = isTeacher && q.a === j;
          const mark = isAns ? " [✓]" : "";
          out.push(...await rp((q.o[j] || "") + mark, {
            pre: `(${optLabel(j, s)}) `,
            bp: isAns,
            inl: 1,
            after: 20
          }));
        }
      } else {
        const n = ly.includes("row") ? Math.max(1, optCount) : 2;
        const rows = [];
        const colWidth = Math.floor(inner / n);

        for (let k = 0; k < optCount; k += n) {
          const cells = [];
          for (let j = k; j < k + n; j++) {
            if (j < optCount) {
              const isAns = isTeacher && q.a === j;
              const mark = isAns ? " [✓]" : "";
              cells.push(new D.TableCell({
                width: { size: colWidth, type: DXA },
                borders: nob,
                margins: { top: 30, bottom: 30, left: 40, right: 40 },
                children: await rp((q.o[j] || "") + mark, {
                  pre: `(${optLabel(j, s)}) `,
                  bp: isAns,
                  inl: 1,
                  after: 0
                })
              }));
            } else {
              cells.push(new D.TableCell({
                width: { size: colWidth, type: DXA },
                borders: nob,
                margins: { top: 0, bottom: 0, left: 0, right: 0 },
                children: [new D.Paragraph({ spacing: { before: 0, after: 0 }, children: [] })]
              }));
            }
          }
          rows.push(new D.TableRow({ cantSplit: true, children: cells }));
        }

        out.push(new D.Table({
          width: { size: colWidth * n, type: DXA },
          columnWidths: Array(n).fill(colWidth),
          layout: D.TableLayoutType.FIXED,
          borders: nob,
          rows
        }));
      }
    }

    if (s.keyMode !== "none" && qs.length) {
      const keyItems = qs.map((q, i) => `${numLabel(i + 1, s)}. (${optLabel(q.a, s)})`).join("    ");
      const keyBoxBorder = { style: D.BorderStyle.SINGLE, size: 8, color: "334155" };
      const keyTable = new D.Table({
        width: { size: inner, type: DXA },
        columnWidths: [inner],
        layout: D.TableLayoutType.FIXED,
        borders: {
          top: keyBoxBorder, bottom: keyBoxBorder, left: keyBoxBorder, right: keyBoxBorder,
          insideHorizontal: nb, insideVertical: nb
        },
        rows: [
          new D.TableRow({
            children: [
              new D.TableCell({
                width: { size: inner, type: DXA },
                shading: { fill: "F8FAFC", type: D.ShadingType.SOLID, color: "auto" },
                margins: { top: 80, bottom: 80, left: 100, right: 100 },
                children: [
                  new D.Paragraph({
                    children: [new D.TextRun({ text: ui.answerKey, bold: true, size: sz - 2, font: uiFont, color: "0F172A" })],
                    spacing: { before: 0, after: 40 }
                  }),
                  new D.Paragraph({
                    children: [new D.TextRun({ text: keyItems, bold: true, size: sz - 2, font: uiFont, color: "1E293B" })],
                    spacing: { before: 0, after: 0 }
                  })
                ]
              })
            ]
          })
        ]
      });
      out.push(new D.Paragraph({ spacing: { before: 120, after: 0 }, children: [] }));
      out.push(keyTable);
    }

    return out;
  };

  let sections;
  if (s.copies === 1) {
    sections = [
      { properties: { page }, children: head() },
      { properties: { page, type: D.SectionType.CONTINUOUS, column: { count: s.cols, space: 420 } }, children: await body() }
    ];
  } else {
    const rows = [];
    const cw = Math.floor(U / tc);
    const cutBorder = { style: D.BorderStyle.DASHED, size: 6, color: "94A3B8" };

    for (let r = 0; r < s.copies / tc; r++) {
      const cells = [];
      for (let c = 0; c < tc; c++) {
        const isRightCol = c < tc - 1;
        const cellBorders = {
          top: nb, bottom: nb, left: nb,
          right: isRightCol ? cutBorder : nb,
          insideHorizontal: nb, insideVertical: nb
        };

        cells.push(new D.TableCell({
          width: { size: cw, type: DXA },
          borders: cellBorders,
          margins: { top: 60, bottom: 60, left: 100, right: 100 },
          children: [...head(), ...await body()]
        }));
      }
      rows.push(new D.TableRow({ children: cells }));
    }
    sections = [
      {
        properties: { page },
        children: [
          new D.Table({
            width: { size: cw * tc, type: DXA },
            columnWidths: Array(tc).fill(cw),
            layout: D.TableLayoutType.FIXED,
            borders: nob,
            rows
          })
        ]
      }
    ];
  }

  const doc = new D.Document({
    styles: {
      default: {
        document: {
          run: {
            font: wordFont,
            size: sz,
            color: "000000"
          }
        }
      }
    },
    sections
  });

  const blob = await D.Packer.toBlob(doc);
  const filename = safeFileName(s.title, "mcq_exam") + ".docx";
  return { blob, filename };
}

$("bdoc").onclick = async () => {
  const btn = $("bdoc");
  const origHtml = btn.innerHTML;
  btn.disabled = true;
  btn.textContent = "Generating…";

  try {
    const { blob, filename } = await buildDocxBlob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    showToast("DOCX file generated and downloaded!");
  } catch (err) {
    alert("DOCX export error: " + err.message);
  } finally {
    btn.disabled = false;
    btn.innerHTML = origHtml;
  }
};

/* =========================================================================
   Smart Text & AI Import Parser
   ========================================================================= */

function parseRaw(txt) {
  const out = [];
  let cur = null;
  let blank = true;

  const optIndexOf = sym => {
    const t = String(sym || "").trim();
    if (!t) return -1;
    const en = L.indexOf(t.toUpperCase());
    if (en >= 0) return en;
    const ka = L_KA.indexOf(t);
    if (ka >= 0) return ka;
    const a = L_A.indexOf(t);
    if (a >= 0) return a;
    const asciiNum = parseInt(fromDevDigits(t), 10);
    if (!isNaN(asciiNum) && asciiNum >= 1 && asciiNum <= 6) return asciiNum - 1;
    return -1;
  };

  // Supports A-F, क-च, अ-ऊ, or 1-6 / १-६ options
  const optRe = /^\s*(\*?)\s*\(?([A-Fa-f]|[कखगघङच]|[अआइईउऊ]|[1-6]|[१-६])[\)\.\:\-]\s*(\*?)\s*(.*?)\s*(\*?)\s*$/;
  // Note: avoid JS \b after non-ASCII Devanagari characters; also accept visarga ः as separator
  const ansRe = /^\s*(?:correct\s*answer|answer|ans|key|सही\s*उत्तर|उत्तर|जवाफ)\s*[:\-=\u0903]\s*\(?([A-Fa-f]|[कखगघङच]|[अआइईउऊ]|[1-6]|[१-६])(?=$|[\s\)\.\:\-।,])/i;
  const explRe = /^\s*(?:explanation|solution|reason|व्याख्या|स्पष्टीकरण|समाधान|कारण)\s*[:\-=\u0903]\s*(.*)$/i;
  const numRe = /^\s*(?:(?:q(?:uestion)?|प्र\.?|प्रश्न)\s*)?[0-9०-९]+\s*[\.\)\:\-]\s*/i;

  const strip = s => s.replace(numRe, "").replace(/^\*+|\*+$/g, "").trim();

  const start = t => {
    cur = { q: t, o: [], a: -1, exp: "", marks: 1 };
    out.push(cur);
  };

  const lines = txt.replace(/\r/g, "").split("\n");

  for (let raw of lines) {
    let line = raw.trim();
    if (!line) {
      blank = true;
      continue;
    }

    // Clean AI markdown bullets like "- A) option" or "**Question 1:**"
    line = line.replace(/^[\*\-\+]\s+/, "");

    // Check for layout directive
    const lm = line.match(/^\s*layout\s*[:=]\s*(?:(1\s*[x×*]\s*4)|(2\s*[x×*]\s*2)|(4\s*[x×*]\s*1)|(auto))/i);
    if (lm && cur) {
      cur.ol = lm[1] ? "row" : lm[2] ? "grid" : lm[3] ? "col" : "auto";
      blank = false;
      continue;
    }

    // Check for Explanation
    const em = line.match(explRe);
    if (em && cur) {
      cur.exp = em[1].trim();
      blank = false;
      continue;
    }

    // Check for Answer line
    const am = line.match(ansRe);
    if (am && cur) {
      const idx = optIndexOf(am[1]);
      if (idx >= 0) cur.a = idx;
      blank = false;
      continue;
    }

    // Check for inline options: A) ... B) ..., क) ... ख) ..., अ) ... आ) ..., १) ... २) ...
    let parts = [line];
    if (/\(?[Aa][\)\.\:]\s.*\(?[Bb][\)\.\:]\s/.test(line)) {
      parts = line.split(/\s+(?=\(?[A-Fa-f][\)\.\:]\s)/);
    } else if (/\(?क[\)\.\:]\s.*\(?ख[\)\.\:]\s/.test(line)) {
      parts = line.split(/\s+(?=\(?[कखगघङच][\)\.\:]\s)/);
    } else if (/\(?अ[\)\.\:]\s.*\(?आ[\)\.\:]\s/.test(line)) {
      parts = line.split(/\s+(?=\(?[अआइईउऊ][\)\.\:]\s)/);
    } else if (/\(?[1१][\)\.\:]\s.*\(?[2२][\)\.\:]\s/.test(line)) {
      parts = line.split(/\s+(?=\(?[1-6१-६][\)\.\:]\s)/);
    }

    for (const p of parts) {
      const m = p.match(optRe);
      if (m && cur && cur.o.length < 6) {
        cur.o.push(m[4]);
        if (m[1] || m[3] || m[5]) cur.a = cur.o.length - 1;
      } else if (cur && !cur.o.length && !blank && !numRe.test(p)) {
        cur.q += " " + p;
      } else {
        start(strip(p));
      }
      blank = false;
    }
  }

  let noAns = 0;
  const list = out.filter(q => q.q).map(q => {
    while (q.o.length < 4) q.o.push("");
    if (q.a < 0) {
      q.a = 0;
      noAns++;
    }
    return q;
  });

  return { list, noAns };
}

function doImport(replace) {
  const txt = $("raw").value.trim();
  if (!txt) {
    $("imsg").textContent = "Please paste questions into the text box first.";
    return;
  }
  const { list, noAns } = parseRaw(txt);
  if (!list.length) {
    $("imsg").textContent = "Could not parse questions. Ensure questions and options (A-D) are structured properly.";
    return;
  }
  if (replace) qs = list;
  else qs = qs.concat(list);

  renderList();
  preview();
  $("imsg").textContent = `Successfully imported ${list.length} question${list.length > 1 ? "s" : ""}.` +
    (noAns ? ` (${noAns} had no answer marked, defaulted to A)` : "");
  $("raw").value = "";
  showToast(`Imported ${list.length} questions`);
}

$("impadd").onclick = () => doImport(false);
$("imprep").onclick = () => {
  if (!qs.length || confirm("Replace all current questions with the imported ones?")) {
    doImport(true);
  }
};

if ($("btn-preeti-unicode")) {
  $("btn-preeti-unicode").onclick = () => {
    const rawEl = $("raw");
    const txt = rawEl ? rawEl.value : "";
    if (!txt.trim()) {
      $("imsg").textContent = "Paste Preeti / Kantipur Nepali text above first, then click Preeti → Unicode.";
      return;
    }
    rawEl.value = preetiToUnicode(txt);
    if ($("script") && $("script").value === "en") $("script").value = "np-ka";
    if ($("font") && !/Devanagari/i.test($("font").value)) {
      $("font").value = "'Noto Sans Devanagari', 'Kalimati', 'Mangal', sans-serif";
    }
    $("imsg").textContent = "Converted Preeti text to Unicode Devanagari! Review below and click Import & Append or Import & Replace All.";
    showToast("Converted Preeti text to Unicode!");
  };
}

if ($("btn-convert-paper-unicode")) {
  $("btn-convert-paper-unicode").onclick = () => {
    if (!confirm("Convert current exam header and all questions from Preeti/Kantipur into universal Unicode Devanagari?")) return;
    ["inst", "title", "subject", "grade", "time", "marks", "instructions"].forEach(id => {
      const el = $(id);
      if (el && el.value) el.value = preetiToUnicode(el.value);
    });
    qs = qs.map(q => ({
      ...q,
      q: preetiToUnicode(q.q || ""),
      o: (q.o || []).map(opt => preetiToUnicode(opt || "")),
      exp: q.exp ? preetiToUnicode(q.exp) : ""
    }));
    if ($("font")) $("font").value = "'Noto Sans Devanagari', 'Kalimati', 'Mangal', sans-serif";
    if ($("script")) $("script").value = "np-ka";
    renderList();
    preview();
    showToast("Converted entire paper from Preeti to Unicode Devanagari!");
  };
}

$("impfile").onchange = e => {
  const f = e.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    $("raw").value = r.result;
    $("imsg").textContent = `File "${f.name}" loaded into editor. Choose Import & Append or Replace.`;
  };
  r.readAsText(f);
  e.target.value = "";
};

/* =========================================================================
   Sample Test Presets
   ========================================================================= */

$("load-sample-math").onclick = () => {
  if (qs.length && !confirm("Replace current questions with Mathematics Sample Test?")) return;
  qs = [
    {
      q: "Evaluate the limit: $$\\lim_{x \\to 0} \\frac{\\sin(3x)}{x}$$",
      o: ["$0$", "$1$", "$3$", "Does not exist"],
      a: 2,
      ol: "row",
      marks: 1,
      exp: "Using $\\lim_{x \\to 0} \\frac{\\sin(kx)}{kx} = 1$, we get $3 \\times 1 = 3$."
    },
    {
      q: "If $f(x) = x^3 - 3x^2 + 2$, what is the derivative $f'(x)$?",
      o: ["$3x^2 - 6x$", "$3x^2 - 3$", "$x^2 - 6x$", "$3x^2 - 6x + 2$"],
      a: 0,
      ol: "grid",
      marks: 1,
      exp: "Differentiating term by term gives $3x^2 - 6x$."
    },
    {
      q: "The discriminant of the quadratic equation $ax^2 + bx + c = 0$ is",
      o: ["$b^2 - 4ac$", "$b^2 + 4ac$", "$\\sqrt{b^2 - 4ac}$", "$4ac - b^2$"],
      a: 0,
      ol: "grid",
      marks: 1,
      exp: "Discriminant $\\Delta = b^2 - 4ac$."
    },
    {
      q: "The solution to the matrix equation $\\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}$ determinant is",
      o: ["$-2$", "$2$", "$10$", "$-10$"],
      a: 0,
      ol: "row",
      marks: 1,
      exp: "$\\det = (1)(4) - (2)(3) = 4 - 6 = -2$."
    }
  ];
  $("title").value = "Mathematics Final Examination";
  $("subject").value = "Calculus & Algebra";
  renderList();
  preview();
  showToast("Loaded Math & Calculus Sample");
};

$("load-sample-physics").onclick = () => {
  if (qs.length && !confirm("Replace current questions with Science Sample Test?")) return;
  qs = [
    {
      q: "According to Newton's Second Law of Motion, the formula for force $\\vec{F}$ is",
      o: ["$\\vec{F} = m\\vec{a}$", "$\\vec{F} = \\frac{m}{\\vec{a}}$", "$\\vec{F} = \\frac{1}{2}m\\vec{v}^2$", "$\\vec{F} = m\\vec{g}h$"],
      a: 0,
      ol: "grid",
      marks: 1,
      exp: "Force is the product of mass and acceleration."
    },
    {
      q: "What is the pH value of pure water at $25^\\circ\\text{C}$?",
      o: ["$0$", "$7$", "$14$", "$1$"],
      a: 1,
      ol: "row",
      marks: 1,
      exp: "Pure neutral water has a pH of exactly 7."
    },
    {
      q: "Which law explains why a ship made of steel floats on water?",
      o: ["Pascal's Principle", "Archimedes' Principle", "Bernoulli's Theorem", "Hooke's Law"],
      a: 1,
      ol: "col",
      marks: 1,
      exp: "Archimedes' principle states buoyant force equals the weight of displaced fluid."
    }
  ];
  $("title").value = "General Physics & Chemistry Quiz";
  $("subject").value = "Physical Sciences";
  renderList();
  preview();
  showToast("Loaded Science Sample");
};

$("load-sample-gk").onclick = () => {
  if (qs.length && !confirm("Replace current questions with General Knowledge Sample Test?")) return;
  qs = [
    {
      q: "Which planet in the solar system is known as the **Red Planet**?",
      o: ["Venus", "Mars", "Jupiter", "Saturn"],
      a: 1,
      ol: "row",
      marks: 1,
      exp: "Mars appears red due to iron oxide (rust) on its surface."
    },
    {
      q: "What is the primary gas found in the Earth's atmosphere?",
      o: ["Oxygen", "Nitrogen", "Carbon Dioxide", "Argon"],
      a: 1,
      ol: "row",
      marks: 1,
      exp: "Nitrogen makes up approximately 78% of the atmosphere."
    },
    {
      q: "Who is known as the father of modern computer science?",
      o: ["Alan Turing", "Charles Babbage", "Ada Lovelace", "John von Neumann"],
      a: 0,
      ol: "grid",
      marks: 1,
      exp: "Alan Turing developed theoretical foundational concepts of computation."
    }
  ];
  $("title").value = "General Knowledge Assessment";
  $("subject").value = "General Science & Tech";
  renderList();
  preview();
  showToast("Loaded General Knowledge Sample");
};

if ($("load-sample-nepali")) {
  $("load-sample-nepali").onclick = () => {
    if (qs.length && !confirm("हालका प्रश्नहरू हटाएर नेपाली / देवनागरी नमुना प्रश्नपत्र राख्ने हो?")) return;
    qs = [
      {
        q: "नेपालको वर्तमान संविधान कहिले जारी गरिएको थियो ?",
        o: ["वि.सं. २०६३ माघ १", "वि.सं. २०७२ असोज ३", "वि.सं. २०७० असोज ३", "वि.सं. २०४७ कात्तिक २३"],
        a: 1,
        ol: "grid",
        marks: 1,
        exp: "नेपालको संविधान वि.सं. २०७२ असोज ३ गते संविधान सभाबाट जारी भएको हो।"
      },
      {
        q: "तलका मध्ये कुन शब्द **विशेषण** हो ?",
        o: ["काठमाडौँ", "राम्रो", "पढ्नु", "किताब"],
        a: 1,
        ol: "row",
        marks: 1,
        exp: "नाम वा सर्वनामको गुण, दोष, रङ्ग आदि बुझाउने शब्दलाई विशेषण भनिन्छ (जस्तै: राम्रो)।"
      },
      {
        q: "सगरमाथाको उचाइ कति मिटर रहेको छ ?",
        o: ["८,८४८.८६ मिटर", "८,५८६ मिटर", "८,१६७ मिटर", "८,०९१ मिटर"],
        a: 0,
        ol: "grid",
        marks: 1,
        exp: "विश्वको सर्वोच्च शिखर सगरमाथाको उचाइ ८,८४८.८६ मिटर छ।"
      },
      {
        q: "‘कम्प्युटर’ को मस्तिष्क भनेर कसलाई चिनिन्छ ?",
        o: ["र्‍याम (RAM)", "मनिटर (Monitor)", "सी.पी.यू. (CPU)", "प्रिन्टर (Printer)"],
        a: 2,
        ol: "grid",
        marks: 1,
        exp: "Central Processing Unit (CPU) ले सम्पूर्ण गणना तथा नियन्त्रण कार्य गर्दछ।"
      }
    ];
    $("inst").value = "श्री सरस्वती माध्यमिक विद्यालय";
    $("title").value = "प्रथम त्रैमासिक परीक्षा २०८३";
    $("subject").value = "नेपाली तथा सामान्य ज्ञान";
    $("grade").value = "कक्षा १०";
    $("time").value = "४५ मिनेट";
    $("instructions").value = "सबै प्रश्नहरू अनिवार्य छन्। सही विकल्प छान्नुहोस्।";
    if ($("script")) $("script").value = "np-ka";
    if ($("font")) $("font").value = "'Noto Sans Devanagari', 'Kalimati', 'Mangal', sans-serif";
    renderList();
    preview();
    showToast("नेपाली / देवनागरी नमुना प्रश्नपत्र लोड भयो!");
  };
}

/* =========================================================================
   Aiken Format Export
   ========================================================================= */

$("btn-export-aiken").onclick = () => {
  if (!qs.length) {
    alert("No questions to export.");
    return;
  }
  const lines = [];
  qs.forEach(q => {
    lines.push(q.q.replace(/\n/g, " "));
    q.o.forEach((o, j) => {
      lines.push(`${L[j]}. ${o}`);
    });
    lines.push(`ANSWER: ${L[q.a]}`);
    lines.push("");
  });
  $("aiken-txt").value = lines.join("\n");
  $("modal-aiken").showModal();
};

$("btn-close-aiken").onclick = () => $("modal-aiken").close();

$("btn-copy-aiken").onclick = () => {
  navigator.clipboard.writeText($("aiken-txt").value);
  showToast("Aiken text copied to clipboard!");
};

$("btn-download-aiken").onclick = () => {
  const b = new Blob(["\uFEFF" + $("aiken-txt").value], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(b);
  a.download = safeFileName(S().title, "questions") + "_aiken.txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};

/* =========================================================================
   Enhanced Math Graph Plotter
   ========================================================================= */

let plotQ = 0;

function fnOf(s) {
  let e = s
    .replace(/^\s*(y|f\(x\))\s*=/i, "")
    .replace(/\^/g, "**")
    .replace(/(\d)\s*(?=[x\(]\b)/g, "$1*")
    .replace(/\)\s*(?=[x\(])/g, ")*")
    .replace(/\b(sin|cos|tan|asin|acos|atan|sqrt|cbrt|abs|exp|floor|ceil)\b/g, "Math.$1")
    .replace(/\bln\b/g, "Math.log")
    .replace(/\blog\b/g, "Math.log10")
    .replace(/\bpi\b/gi, "Math.PI")
    .replace(/\be\b/g, "Math.E")
    .trim();

  if (e[0] === "-" || e[0] === "+") e = "0" + e;
  return new Function("x", "return " + e);
}

const nice = r => {
  const p = 10 ** Math.floor(Math.log10(r));
  const f = r / p;
  return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p;
};

function drawPlot() {
  const c = $("pc");
  const g = c.getContext("2d");
  const W = c.width;
  const H = c.height;
  const M = 80;

  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, W, H);

  let x0 = parseFloat($("px0").value);
  let x1 = parseFloat($("px1").value);
  if (!(x1 > x0)) { x0 = -5; x1 = 5; }

  let fns;
  try {
    fns = $("pf").value.split("\n").map(s => s.trim()).filter(Boolean).map(fnOf);
  } catch (e) {
    g.fillStyle = "#dc2626";
    g.font = "bold 26px sans-serif";
    g.fillText("Syntax error in function: " + e.message, 30, 60);
    return;
  }

  const N = 800;
  const pts = fns.map(f => {
    const a = [];
    for (let k = 0; k <= N; k++) {
      const x = x0 + ((x1 - x0) * k) / N;
      let y;
      try { y = f(x); } catch (err) { y = NaN; }
      a.push([x, y]);
    }
    return a;
  });

  let y0 = parseFloat($("py0").value);
  let y1 = parseFloat($("py1").value);
  if (!(y1 > y0)) {
    const ys = pts.flat().map(p => p[1]).filter(Number.isFinite).sort((a, b) => a - b);
    if (ys.length) {
      y0 = ys[Math.floor(ys.length * 0.02)];
      y1 = ys[Math.floor(ys.length * 0.98)];
      const pad = (y1 - y0 || 2) * 0.15;
      y0 -= pad;
      y1 += pad;
    } else {
      y0 = -5;
      y1 = 5;
    }
  }

  const X = x => M + ((x - x0) / (x1 - x0)) * (W - 2 * M);
  const Y = y => H - M - ((y - y0) / (y1 - y0)) * (H - 2 * M);

  const sx = nice((x1 - x0) / 10);
  const sy = nice((y1 - y0) * 0.125);

  const showGrid = $("pgrid").checked;
  const showArrows = $("parrows").checked;

  // Grid
  if (showGrid) {
    g.strokeStyle = "#e2e8f0";
    g.lineWidth = 1.5;
    for (let x = Math.ceil(x0 / sx) * sx; x <= x1 + 1e-9; x += sx) {
      g.beginPath();
      g.moveTo(X(x), M);
      g.lineTo(X(x), H - M);
      g.stroke();
    }
    for (let y = Math.ceil(y0 / sy) * sy; y <= y1 + 1e-9; y += sy) {
      g.beginPath();
      g.moveTo(M, Y(y));
      g.lineTo(W - M, Y(y));
      g.stroke();
    }
  }

  // Axes
  const ax = Math.min(Math.max(0, y0), y1);
  const ay = Math.min(Math.max(0, x0), x1);

  g.strokeStyle = "#0f172a";
  g.lineWidth = 3;

  // X Axis
  g.beginPath();
  g.moveTo(M, Y(ax));
  g.lineTo(W - M, Y(ax));
  g.stroke();

  // Y Axis
  g.beginPath();
  g.moveTo(X(ay), M);
  g.lineTo(X(ay), H - M);
  g.stroke();

  // Axis Labels & Ticks
  g.font = "20px sans-serif";
  g.fillStyle = "#334155";
  for (let x = Math.ceil(x0 / sx) * sx; x <= x1 + 1e-9; x += sx) {
    if (Math.abs(x) > 1e-9) {
      g.textAlign = "center";
      g.fillText(+x.toFixed(4), X(x), Y(ax) + 26);
    }
  }
  for (let y = Math.ceil(y0 / sy) * sy; y <= y1 + 1e-9; y += sy) {
    if (Math.abs(y) > 1e-9) {
      g.textAlign = "right";
      g.fillText(+y.toFixed(4), X(ay) - 10, Y(y) + 7);
    }
  }

  // Axis Names
  g.font = "italic 26px serif";
  g.fillStyle = "#000000";
  g.fillText("x", W - M + 14, Y(ax) + 8);
  g.fillText("y", X(ay) + 12, M - 10);

  // Plot Functions with distinct styles
  const colors = ["#2563eb", "#dc2626", "#16a34a", "#9333ea"];
  const dashes = [[], [12, 6], [4, 4], [16, 6, 4, 6]];

  g.save();
  g.beginPath();
  g.rect(M, M, W - 2 * M, H - 2 * M);
  g.clip();

  pts.forEach((a, k) => {
    g.strokeStyle = colors[k % colors.length];
    g.setLineDash(dashes[k % dashes.length]);
    g.lineWidth = 4;
    g.beginPath();
    let pen = false;
    let py = 0;
    a.forEach(([x, y]) => {
      if (!Number.isFinite(y)) { pen = false; return; }
      const Yy = Y(y);
      if (pen && Math.abs(Yy - py) > H * 1.5) { pen = false; }
      if (pen) g.lineTo(X(x), Yy);
      else g.moveTo(X(x), Yy);
      pen = true;
      py = Yy;
    });
    g.stroke();
  });
  g.restore();
}

["pf", "px0", "px1", "py0", "py1", "pgrid", "parrows"].forEach(id => {
  $(id).addEventListener("input", drawPlot);
});

$("p-presets").onchange = e => {
  if (e.target.value) {
    $("pf").value = e.target.value;
    drawPlot();
  }
};

$("pcl").onclick = () => $("pd").close();

$("puse").onclick = () => {
  qs[plotQ].img = {
    src: $("pc").toDataURL("image/png"),
    wmm: 75,
    nw: 1200,
    nh: 850
  };
  $("pd").close();
  renderList();
  preview();
  showToast("Plot attached to Question " + (plotQ + 1));
};

/* Shapes / Diagrams Studio Integration */
let shapeQ = 0;

function openShapesModal(qIndex) {
  shapeQ = qIndex;
  const title = $("shapes-modal-title");
  if (title) title.textContent = `Insert Diagram into Question ${shapeQ + 1}`;
  $("modal-shapes").showModal();
}

if ($("btn-close-shapes")) $("btn-close-shapes").onclick = () => $("modal-shapes").close();

function setShapesTab(toolId, src) {
  ["tab-shapes-geo", "tab-shapes-venn", "tab-shapes-optics"].forEach(id => {
    const btn = $(id);
    if (!btn) return;
    if (id === toolId) {
      btn.style.background = "#ffffff";
      btn.style.boxShadow = "0 1px 2px rgba(0,0,0,0.06)";
      btn.style.border = "1px solid var(--line-strong, #cbd5e1)";
      $("shapes-frame").src = src;
    } else {
      btn.style.background = "transparent";
      btn.style.boxShadow = "none";
      btn.style.border = "none";
    }
  });
}

if ($("tab-shapes-geo")) $("tab-shapes-geo").onclick = () => setShapesTab("tab-shapes-geo", "../shapes/index.html");
if ($("tab-shapes-venn")) $("tab-shapes-venn").onclick = () => setShapesTab("tab-shapes-venn", "../shapes/venn.html");
if ($("tab-shapes-optics")) $("tab-shapes-optics").onclick = () => setShapesTab("tab-shapes-optics", "../shapes/optics.html");

if ($("btn-insert-shapes")) {
  $("btn-insert-shapes").onclick = () => {
    const frame = $("shapes-frame");
    if (frame && frame.contentWindow) {
      frame.contentWindow.postMessage({ action: "exportForMCQ" }, "*");
    }
  };
}

window.addEventListener("message", e => {
  if (e.data && e.data.type === "mcqDiagramData") {
    const { dataUrl, w, h } = e.data;
    const im = new Image();
    im.onload = () => {
      const cv = document.createElement("canvas");
      cv.width = im.naturalWidth;
      cv.height = im.naturalHeight;
      const ctx = cv.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.drawImage(im, 0, 0);

      qs[shapeQ].img = {
        src: cv.toDataURL("image/png"),
        wmm: Math.max(35, Math.min(85, Math.round(im.naturalWidth * 25.4 / 96 * 0.45))),
        nw: cv.width,
        nh: cv.height
      };
      const m = $("modal-shapes");
      if (m && m.open) m.close();
      renderList();
      debouncedPreview();
      showToast(`Diagram attached to Question ${shapeQ + 1}!`);
    };
    im.src = dataUrl;
  } else if (e.data && e.data.type === "mcqDiagramError") {
    alert(e.data.message || "Could not export diagram.");
  }
});


/* =========================================================================
   Storage & Project Save / Restore (Paper Library System)
   ========================================================================= */

let ready = false;
let pend = false;
let tmr = null;
let currentPaperId = null;
let libSearchTerm = "";

const Storage = {
  db: null,

  async open() {
    if (this.db) return this.db;
    return new Promise((ok, no) => {
      if (typeof indexedDB === "undefined" || !indexedDB) return no(new Error("IndexedDB not available"));
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          no(new Error("IndexedDB connection timeout"));
        }
      }, 1500);

      try {
        const r = indexedDB.open("mcq-maker-pro", 3);
        r.onblocked = () => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            no(new Error("IndexedDB blocked by another tab"));
          }
        };
        r.onupgradeneeded = () => {
          const db = r.result;
          if (!db.objectStoreNames.contains("s")) db.createObjectStore("s");
          if (!db.objectStoreNames.contains("papers")) db.createObjectStore("papers", { keyPath: "id" });
          if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta");
        };
        r.onsuccess = () => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            this.db = r.result;
            ok(this.db);
          }
        };
        r.onerror = () => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            no(r.error);
          }
        };
      } catch (err) {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          no(err);
        }
      }
    });
  },

  async getAllPapers() {
    try {
      const d = await this.open();
      return new Promise((ok, no) => {
        const t = d.transaction("papers", "readonly");
        const req = t.objectStore("papers").getAll();
        req.onsuccess = () => {
          const list = req.result || [];
          list.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
          ok(list);
        };
        req.onerror = () => no(req.error);
      });
    } catch (e) {
      try {
        const raw = localStorage.getItem("mcq_library_fallback");
        const list = raw ? JSON.parse(raw) : [];
        list.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
        return list;
      } catch (err) {
        return [];
      }
    }
  },

  async getPaper(id) {
    try {
      const d = await this.open();
      return new Promise((ok, no) => {
        const t = d.transaction("papers", "readonly");
        const req = t.objectStore("papers").get(id);
        req.onsuccess = () => ok(req.result || null);
        req.onerror = () => no(req.error);
      });
    } catch (e) {
      const all = await this.getAllPapers();
      return all.find(p => p.id === id) || null;
    }
  },

  async savePaper(paper) {
    if (!paper.id) paper.id = "paper_" + Date.now();
    paper.updatedAt = new Date().toISOString();
    try {
      const d = await this.open();
      return new Promise((ok, no) => {
        const t = d.transaction("papers", "readwrite");
        t.objectStore("papers").put(paper);
        t.oncomplete = () => ok(paper);
        t.onerror = () => no(t.error);
      });
    } catch (e) {
      const all = await this.getAllPapers();
      const idx = all.findIndex(p => p.id === paper.id);
      if (idx >= 0) all[idx] = paper;
      else all.unshift(paper);
      localStorage.setItem("mcq_library_fallback", JSON.stringify(all));
      return paper;
    }
  },

  async deletePaper(id) {
    try {
      const d = await this.open();
      return new Promise((ok, no) => {
        const t = d.transaction("papers", "readwrite");
        t.objectStore("papers").delete(id);
        t.oncomplete = () => ok();
        t.onerror = () => no(t.error);
      });
    } catch (e) {
      const all = (await this.getAllPapers()).filter(p => p.id !== id);
      localStorage.setItem("mcq_library_fallback", JSON.stringify(all));
    }
  },

  async getActiveId() {
    try {
      const d = await this.open();
      return new Promise(ok => {
        const t = d.transaction("meta", "readonly");
        const req = t.objectStore("meta").get("activeId");
        req.onsuccess = () => ok(req.result || null);
        req.onerror = () => ok(null);
      });
    } catch (e) {
      return localStorage.getItem("mcq_active_id");
    }
  },

  async setActiveId(id) {
    currentPaperId = id;
    try {
      const d = await this.open();
      const t = d.transaction("meta", "readwrite");
      t.objectStore("meta").put(id, "activeId");
    } catch (e) {
      localStorage.setItem("mcq_active_id", id);
    }
  }
};

function timeAgo(date) {
  if (!date || isNaN(date.getTime())) return "Recently";
  const seconds = Math.floor((new Date() - date) / 1000);
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString();
}

async function renderLibrary() {
  const allPapers = await Storage.getAllPapers();
  const countBadge = $("lib-count-badge");
  const countLabel = $("lib-count");
  if (countBadge) countBadge.textContent = allPapers.length;
  if (countLabel) countLabel.textContent = allPapers.length;

  const activePaper = allPapers.find(p => p.id === currentPaperId);
  const activeTitleEl = $("active-paper-title-display");
  const activeMetaEl = $("active-paper-meta-display");
  if (activeTitleEl) activeTitleEl.textContent = (activePaper ? activePaper.title : S().title) || "Untitled Paper";
  if (activeMetaEl) activeMetaEl.textContent = `${qs.length} Questions • ${totalMarksCalc()} Marks • Auto-saving active`;

  const bytes = new Blob([JSON.stringify(allPapers)]).size;
  const kb = (bytes / 1024).toFixed(1);
  const usageEl = $("storage-usage-label");
  if (usageEl) {
    usageEl.textContent = `Storage: ${allPapers.length} saved papers (~${kb} KB used in Browser Storage)`;
  }

  const filtered = allPapers.filter(p => {
    if (!libSearchTerm) return true;
    const term = libSearchTerm.toLowerCase();
    return (p.title || "").toLowerCase().includes(term) || (p.subject || "").toLowerCase().includes(term);
  });

  const listEl = $("library-list");
  if (!listEl) return;

  if (!filtered.length) {
    listEl.innerHTML = allPapers.length
      ? '<div style="color:var(--mute);padding:14px;text-align:center;font-size:12px">No papers match your search.</div>'
      : '<div style="color:var(--mute);padding:14px;text-align:center;font-size:12px">No saved papers yet. Click "New Blank Paper" to start.</div>';
    return;
  }

  listEl.innerHTML = filtered.map(p => {
    const isActive = p.id === currentPaperId;
    return `
      <div class="paper-card ${isActive ? 'is-active' : ''}">
        <div class="paper-card-top">
          <span class="paper-card-title" title="${esc(p.title)}">
            ${isActive ? '<span class="active-badge">Editing</span> ' : ''}${esc(p.title || 'Untitled Paper')}
          </span>
          <span style="font-size:11px;color:var(--mute)">${timeAgo(new Date(p.updatedAt))}</span>
        </div>
        <div class="paper-card-meta">
          ${p.subject ? `<span>${esc(p.subject)}</span> •` : ''}
          ${p.grade ? `<span>${esc(p.grade)}</span> •` : ''}
          <span>${p.qCount || 0} Qs</span> •
          <span>${p.totalMarks || 0} Marks</span>
        </div>
        <div class="paper-card-actions">
          ${!isActive ? `<button class="btn btn-sm btn-primary" data-load-paper="${p.id}">${ic("folder-open")} Open</button>` : ''}
          <button class="btn btn-sm" data-dup-paper="${p.id}" title="Duplicate this paper">${ic("copy")} Duplicate</button>
          <button class="btn btn-sm" data-dl-paper="${p.id}" title="Download .json file">${ic("save")} JSON</button>
          ${allPapers.length > 1 ? `<button class="btn btn-sm btn-danger" data-del-paper="${p.id}" title="Delete paper">${ic("trash")}</button>` : ''}
        </div>
      </div>
    `;
  }).join("");
}

function snapshot() {
  const s = S();
  return {
    version: 3,
    qs,
    settings: s
  };
}

function applyState(d) {
  if (!d || !Array.isArray(d.qs)) return false;
  qs = d.qs.map(q => ({
    q: q.q || "",
    o: Array.isArray(q.o) ? q.o : ["", "", "", ""],
    a: q.a >= 0 && q.a < (q.o ? q.o.length : 4) ? q.a : 0,
    ol: q.ol || "",
    img: q.img || null,
    marks: Number(q.marks) || 1,
    exp: q.exp || ""
  }));

  const s = d.settings || d.s || {};
  const mapIds = [
    "inst", "title", "subject", "grade", "time", "marks", "instructions",
    "size", "or", "margin", "cols", "copies", "font", "script", "fs", "ol", "mode"
  ];
  mapIds.forEach(id => {
    if (s[id] !== undefined && $(id)) $(id).value = s[id];
  });
  if (s.script === undefined && $("script")) $("script").value = "en";

  if (s.showName !== undefined) $("hdr-name").checked = !!s.showName;
  if (s.showRoll !== undefined) $("hdr-roll").checked = !!s.showRoll;
  if (s.showSec !== undefined) $("hdr-sec").checked = !!s.showSec;
  if (s.showDate !== undefined) $("hdr-date").checked = !!s.showDate;
  if (s.keyMode !== undefined) $("key-mode").value = s.keyMode;
  else if (s.key !== undefined) $("key-mode").value = s.key ? "end" : "none";
  // Sync mirror dropdowns
  const km = $("key-mode").value;
  if ($("top-key-mode")) $("top-key-mode").value = km;
  if ($("key-mode-export")) $("key-mode-export").value = km;
  if (s.showOMR !== undefined) $("show-omr").checked = !!s.showOMR;

  return true;
}

async function saveNow() {
  clearTimeout(tmr);
  try {
    const snap = snapshot();
    if (!currentPaperId) {
      currentPaperId = "paper_" + Date.now();
      await Storage.setActiveId(currentPaperId);
    }
    const record = {
      id: currentPaperId,
      title: S().title || "Untitled Paper",
      subject: S().subject || "",
      grade: S().grade || "",
      qCount: qs.length,
      totalMarks: totalMarksCalc(),
      updatedAt: new Date().toISOString(),
      data: snap
    };
    await Storage.savePaper(record);

    pend = false;
    $("sv").textContent = `Auto-saved "${record.title}" at ` + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    renderLibrary();
  } catch (e) {
    $("sv").textContent = "Auto-save ready.";
  }
}

function queueSave() {
  if (!ready) return;
  pend = true;
  $("sv").textContent = "Saving...";
  clearTimeout(tmr);
  tmr = setTimeout(saveNow, 600);
}

// Storage UI Event Handlers
$("btn-new-paper").onclick = async () => {
  const newId = "paper_" + Date.now();
  const newPaper = {
    id: newId,
    title: "New MCQ Paper",
    subject: "",
    grade: "",
    qCount: 1,
    totalMarks: 1,
    updatedAt: new Date().toISOString(),
    data: {
      qs: [{ q: "", o: ["", "", "", ""], a: 0, ol: "", marks: 1, exp: "" }],
      settings: { ...S(), title: "New MCQ Paper", subject: "", grade: "", time: "", marks: "Auto", instructions: "Select the correct option for each question." }
    }
  };
  await Storage.savePaper(newPaper);
  await Storage.setActiveId(newId);
  applyState(newPaper.data);
  renderList();
  preview();
  renderLibrary();
  showToast("Created new paper!");
};

$("btn-save-as-copy").onclick = async () => {
  const defTitle = (S().title || "MCQ Paper") + " (Copy)";
  const newTitle = prompt("Enter title for new copy:", defTitle);
  if (!newTitle) return;
  const newId = "paper_" + Date.now();
  const snap = snapshot();
  snap.settings.title = newTitle;
  $("title").value = newTitle;
  const clone = {
    id: newId,
    title: newTitle,
    subject: S().subject || "",
    grade: S().grade || "",
    qCount: qs.length,
    totalMarks: totalMarksCalc(),
    updatedAt: new Date().toISOString(),
    data: snap
  };
  await Storage.savePaper(clone);
  await Storage.setActiveId(newId);
  preview();
  renderLibrary();
  showToast(`Saved copy: "${newTitle}"`);
};

if ($("btn-quick-library")) {
  $("btn-quick-library").onclick = () => {
    const libTabBtn = document.querySelector('.tab-btn[data-tab="library"]');
    if (libTabBtn) libTabBtn.click();
  };
}

$("lib-search").addEventListener("input", e => {
  libSearchTerm = e.target.value.trim();
  renderLibrary();
});

$("library-list").addEventListener("click", async e => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const d = btn.dataset;

  if (d.loadPaper) {
    const p = await Storage.getPaper(d.loadPaper);
    if (p) {
      await saveNow();
      await Storage.setActiveId(p.id);
      applyState(p.data);
      renderList();
      preview();
      renderLibrary();
      showToast(`Opened "${p.title}"`);
    }
  } else if (d.dupPaper) {
    const p = await Storage.getPaper(d.dupPaper);
    if (p) {
      const cloneId = "paper_" + Date.now();
      const cloneTitle = (p.title || "Paper") + " (Copy)";
      const cloneData = JSON.parse(JSON.stringify(p.data));
      if (cloneData.settings) cloneData.settings.title = cloneTitle;
      const clone = {
        ...p,
        id: cloneId,
        title: cloneTitle,
        updatedAt: new Date().toISOString(),
        data: cloneData
      };
      await Storage.savePaper(clone);
      renderLibrary();
      showToast(`Duplicated "${p.title}"`);
    }
  } else if (d.dlPaper) {
    const p = await Storage.getPaper(d.dlPaper);
    if (p) {
      const b = new Blob([JSON.stringify(p.data, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = safeFileName(p.title, "mcq_exam") + ".mcq.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }
  } else if (d.delPaper) {
    const p = await Storage.getPaper(d.delPaper);
    if (!p) return;
    if (confirm(`Are you sure you want to delete "${p.title}" from storage?`)) {
      await Storage.deletePaper(p.id);
      if (currentPaperId === p.id) {
        const remaining = await Storage.getAllPapers();
        if (remaining.length) {
          await Storage.setActiveId(remaining[0].id);
          applyState(remaining[0].data);
          renderList();
          preview();
        } else {
          $("btn-new-paper").click();
        }
      }
      renderLibrary();
      showToast(`Deleted "${p.title}"`);
    }
  }
});

$("btn-backup-library").onclick = async () => {
  const all = await Storage.getAllPapers();
  const backup = {
    app: "MCQ Paper Maker Pro",
    version: 3,
    exportedAt: new Date().toISOString(),
    papers: all
  };
  const b = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(b);
  a.download = `mcq_all_papers_backup_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  showToast(`Exported all ${all.length} papers to backup file!`);
};

$("input-restore-library").onchange = e => {
  const f = e.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = async () => {
    try {
      const parsed = JSON.parse(r.result);
      const papers = Array.isArray(parsed.papers) ? parsed.papers : (Array.isArray(parsed) ? parsed : null);
      if (!papers || !papers.length) throw new Error("No papers found in backup");
      for (const p of papers) {
        if (p.id && p.title && p.data) {
          await Storage.savePaper(p);
        }
      }
      renderLibrary();
      showToast(`Successfully restored ${papers.length} papers!`);
    } catch (err) {
      alert("Invalid backup file: " + err.message);
    }
  };
  r.readAsText(f);
  e.target.value = "";
};

$("psave").onclick = () => {
  const b = new Blob([JSON.stringify(snapshot(), null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(b);
  a.download = safeFileName(S().title, "mcq_exam") + ".mcq.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  showToast("Project saved to file!");
};

$("popen").onchange = e => {
  const f = e.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = async () => {
    try {
      const parsed = JSON.parse(r.result);
      if (!applyState(parsed)) throw 0;
      const newId = "paper_" + Date.now();
      const newTitle = (parsed.settings && parsed.settings.title) || f.name.replace(/\.mcq\.json$/i, "");
      const newRecord = {
        id: newId,
        title: newTitle,
        subject: (parsed.settings && parsed.settings.subject) || "",
        grade: (parsed.settings && parsed.settings.grade) || "",
        qCount: qs.length,
        totalMarks: totalMarksCalc(),
        updatedAt: new Date().toISOString(),
        data: parsed
      };
      await Storage.savePaper(newRecord);
      await Storage.setActiveId(newId);
      renderList();
      preview();
      renderLibrary();
      showToast("Project file imported into library!");
    } catch (err) {
      alert("This file is not a valid MCQ Maker project file.");
    }
  };
  r.readAsText(f);
  e.target.value = "";
};

// Keyboard Shortcuts
document.addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key === "p") {
    e.preventDefault();
    preview();
    window.print();
  }
  if ((e.ctrlKey || e.metaKey) && e.key === "s") {
    e.preventDefault();
    saveNow();
    showToast("Saved to library!");
  }
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === "A" || e.key === "a")) {
    e.preventDefault();
    $("add").click();
  }
});

// App Initialization:
// 1. Render questions and paper sheet IMMEDIATELY so the user never sees an empty screen!
ready = true;
try {
  renderList();
  preview();
} catch (err) {
  console.error("Initial preview error:", err);
}

// 2. Asynchronously connect to Storage in background without blocking UI
(async () => {
  try {
    await Storage.open();
    let allPapers = await Storage.getAllPapers();
    let activeId = await Storage.getActiveId();

    if (!allPapers || !allPapers.length) {
      const initialRecord = {
        id: "paper_" + Date.now(),
        title: $("title").value || "Sample Exam Paper",
        subject: $("subject").value || "Mathematics",
        grade: $("grade").value || "Grade 10",
        qCount: qs.length,
        totalMarks: totalMarksCalc(),
        updatedAt: new Date().toISOString(),
        data: snapshot()
      };
      await Storage.savePaper(initialRecord);
      allPapers = [initialRecord];
      activeId = initialRecord.id;
    }

    const activePaper = (allPapers && allPapers.find(p => p.id === activeId)) || (allPapers && allPapers[0]);
    if (activePaper) {
      await Storage.setActiveId(activePaper.id);
      if (activePaper.data) {
        applyState(activePaper.data);
        $("sv").textContent = `Loaded "${activePaper.title}".`;
        renderList();
        preview();
      }
    }
  } catch (e) {
    console.warn("Storage ready with fallback:", e);
    $("sv").textContent = "Storage ready.";
  }
  try {
    renderLibrary();
  } catch (err) {
    console.error("renderLibrary error:", err);
  }
})();

  // If MathJax takes longer to load, re-render preview when ready
  if (window.MathJax && MathJax.startup && MathJax.startup.promise) {
    MathJax.startup.promise.then(() => {
      preview();
    });
  }

  // Automatically resolve absolute URLs for social sharing previews when served over HTTP/HTTPS
  try {
    if (window.location && window.location.protocol.startsWith('http')) {
      const loc = window.location;
      const fullUrl = loc.origin + loc.pathname;
      const dirPath = loc.pathname.substring(0, loc.pathname.lastIndexOf('/') + 1);
      const imgUrl = loc.origin + dirPath + 'og-preview.png';

      const setMeta = (sel, attr, val) => {
        const el = document.querySelector(sel);
        if (el) el.setAttribute(attr, val);
      };
      setMeta('meta[property="og:url"]', 'content', fullUrl);
      setMeta('meta[name="twitter:url"]', 'content', fullUrl);
      setMeta('meta[property="og:image"]', 'content', imgUrl);
      setMeta('meta[property="og:image:secure_url"]', 'content', imgUrl);
      setMeta('meta[name="twitter:image"]', 'content', imgUrl);
    }
  } catch (err) {}

/* =========================================================================
   Google Drive Cloud Save & Open Integration
   Uses Firebase GoogleAuthProvider with drive.file scope so users only
   grant access to files created by MCQ Paper Maker.
   ========================================================================= */
(() => {
  const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
  const DRIVE_FOLDER_NAME = "MCQ Paper Maker";
  const DRIVE_SESSION_KEY = "mcqmaker_drive_session";
  let driveAccessToken = null;
  let driveTokenExpiresAt = 0;
  let driveUserEmail = "";
  let cachedFolderId = null;
  let driveChannel = null;
  try {
    if (typeof BroadcastChannel !== "undefined") {
      driveChannel = new BroadcastChannel("mcqmaker_drive_channel");
    }
  } catch (e) {}

  const saveDriveSession = (broadcast = true) => {
    try {
      if (driveAccessToken && Date.now() < driveTokenExpiresAt) {
        sessionStorage.setItem(DRIVE_SESSION_KEY, JSON.stringify({
          accessToken: driveAccessToken,
          expiresAt: driveTokenExpiresAt,
          email: driveUserEmail,
          folderId: cachedFolderId
        }));
      } else {
        sessionStorage.removeItem(DRIVE_SESSION_KEY);
      }
    } catch (e) {}
    if (broadcast && driveChannel) {
      try {
        driveChannel.postMessage({
          accessToken: driveAccessToken,
          expiresAt: driveTokenExpiresAt,
          email: driveUserEmail,
          folderId: cachedFolderId
        });
      } catch (e) {}
    }
  };

  const restoreDriveSession = () => {
    try {
      const raw = sessionStorage.getItem(DRIVE_SESSION_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved && saved.accessToken && saved.expiresAt && Date.now() < saved.expiresAt) {
        driveAccessToken = saved.accessToken;
        driveTokenExpiresAt = saved.expiresAt;
        driveUserEmail = saved.email || "";
        cachedFolderId = saved.folderId || null;
      } else {
        sessionStorage.removeItem(DRIVE_SESSION_KEY);
      }
    } catch (e) {}
  };

  const clearDriveSession = () => {
    driveAccessToken = null;
    driveTokenExpiresAt = 0;
    driveUserEmail = "";
    cachedFolderId = null;
    saveDriveSession(true);
    setDriveAuthUI();
  };

  const setDriveAuthUI = () => {
    const statusEl = $("drive-auth-status");
    const btn = $("btn-drive-connect");
    const exportBadge = $("drive-export-auth-badge");
    const connected = Boolean(driveAccessToken && Date.now() < driveTokenExpiresAt);
    if (statusEl && btn) {
      if (connected) {
        statusEl.textContent = driveUserEmail ? `Connected: ${driveUserEmail}` : "Connected to Google Drive";
        statusEl.classList.add("is-connected");
        btn.textContent = "Disconnect";
      } else {
        statusEl.textContent = "Not connected to Google Drive";
        statusEl.classList.remove("is-connected");
        btn.textContent = "Connect";
      }
    }
    if (exportBadge) {
      exportBadge.textContent = connected
        ? (driveUserEmail ? `Connected (${driveUserEmail})` : "Connected")
        : "Not connected";
      exportBadge.classList.toggle("is-connected", connected);
    }
  };

  if (driveChannel) {
    driveChannel.onmessage = e => {
      const data = e.data || {};
      if (data.accessToken && data.expiresAt && Date.now() < data.expiresAt) {
        driveAccessToken = data.accessToken;
        driveTokenExpiresAt = data.expiresAt;
        driveUserEmail = data.email || "";
        cachedFolderId = data.folderId || null;
      } else {
        driveAccessToken = null;
        driveTokenExpiresAt = 0;
        driveUserEmail = "";
        cachedFolderId = null;
      }
      saveDriveSession(false);
      setDriveAuthUI();
    };
  }

  const formatDriveError = err => {
    const msg = String((err && err.message) || err || "Unknown Google Drive error");
    if (/accessNotConfigured|has not been used in project|API has not been enabled/i.test(msg)) {
      return "Google Drive API is not enabled on the Firebase Google Cloud project (bprasadshah-np). Enable 'Google Drive API' in Google Cloud Console to use Drive sync.";
    }
    if (/popup-closed-by-user|cancelled-popup-request/i.test(msg)) {
      return "Google sign-in popup was closed.";
    }
    if (/popup-blocked/i.test(msg)) {
      return "Browser blocked the Google sign-in popup. Please allow popups for this site.";
    }
    return msg;
  };

  async function ensureDriveToken(forcePrompt = false) {
    if (!forcePrompt && driveAccessToken && Date.now() < driveTokenExpiresAt) {
      return driveAccessToken;
    }
    if (typeof firebase === "undefined" || !firebase.apps || !firebase.apps.length) {
      throw new Error("Google Drive integration requires loading the site over HTTPS (Firebase Auth unavailable offline).");
    }
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.addScope(DRIVE_SCOPE);
    const params = { prompt: forcePrompt ? "select_account consent" : "consent" };
    if (!forcePrompt && driveUserEmail) params.login_hint = driveUserEmail;
    else if (forcePrompt) params.prompt = "select_account consent";
    provider.setCustomParameters(params);

    const res = await firebase.auth().signInWithPopup(provider);
    const token = res && res.credential ? res.credential.accessToken : "";
    if (!token) throw new Error("Google did not return a Drive access token.");
    driveAccessToken = token;
    driveTokenExpiresAt = Date.now() + 50 * 60 * 1000;
    driveUserEmail = (res.user && res.user.email) || "";
    cachedFolderId = null;
    saveDriveSession(true);
    setDriveAuthUI();
    return token;
  }

  async function driveFetch(url, options = {}, retryAuth = true) {
    const token = await ensureDriveToken(false);
    const headers = new Headers(options.headers || {});
    headers.set("Authorization", "Bearer " + token);

    const resp = await fetch(url, { ...options, headers });
    if (resp.status === 401 && retryAuth) {
      driveAccessToken = null;
      driveTokenExpiresAt = 0;
      saveDriveSession(true);
      setDriveAuthUI();
      return driveFetch(url, options, false);
    }
    if (!resp.ok) {
      let detail = "";
      try {
        const j = await resp.json();
        detail = (j.error && j.error.message) || JSON.stringify(j);
      } catch (e) {
        detail = await resp.text();
      }
      throw new Error(detail || `Google Drive HTTP ${resp.status}`);
    }
    return resp;
  }

  async function ensureDriveFolder() {
    if (cachedFolderId) return cachedFolderId;
    const q = encodeURIComponent(
      `mimeType='application/vnd.google-apps.folder' and name='${DRIVE_FOLDER_NAME}' and trashed=false`
    );
    const listResp = await driveFetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&pageSize=5`);
    const data = await listResp.json();
    if (data.files && data.files.length) {
      cachedFolderId = data.files[0].id;
      saveDriveSession(true);
      return cachedFolderId;
    }
    const createResp = await driveFetch("https://www.googleapis.com/drive/v3/files?fields=id,name", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: DRIVE_FOLDER_NAME,
        mimeType: "application/vnd.google-apps.folder"
      })
    });
    const folder = await createResp.json();
    cachedFolderId = folder.id;
    saveDriveSession(true);
    return cachedFolderId;
  }

  async function findExistingFileInFolder(folderId, filename) {
    const escaped = String(filename).replace(/'/g, "\\'");
    const q = encodeURIComponent(`'${folderId}' in parents and name='${escaped}' and trashed=false`);
    const resp = await driveFetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&pageSize=1`);
    const data = await resp.json();
    return data.files && data.files.length ? data.files[0].id : null;
  }

  async function uploadToGoogleDrive({ blob, filename, mimeType, overwriteByName = true }) {
    const folderId = await ensureDriveFolder();
    const existingId = overwriteByName ? await findExistingFileInFolder(folderId, filename) : null;

    const metadata = existingId
      ? { name: filename, mimeType }
      : { name: filename, mimeType, parents: [folderId] };

    const boundary = "mcqmaker_" + Math.random().toString(36).slice(2);
    const body = new Blob([
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n`,
      JSON.stringify(metadata),
      `\r\n--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`,
      blob,
      `\r\n--${boundary}--`
    ], { type: `multipart/related; boundary=${boundary}` });

    const endpoint = existingId
      ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existingId)}?uploadType=multipart&fields=id,name,webViewLink,modifiedTime`
      : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,modifiedTime`;

    const resp = await driveFetch(endpoint, {
      method: existingId ? "PATCH" : "POST",
      body
    });
    return { ...(await resp.json()), updated: Boolean(existingId) };
  }

  function renderDriveStatus(targetId, result) {
    const el = $(targetId);
    if (!el) return;
    const action = result.updated ? "Updated" : "Saved";
    const linkHtml = result.webViewLink
      ? ` <a href="${esc(result.webViewLink)}" target="_blank" rel="noopener noreferrer">Open in Drive ↗</a>`
      : "";
    el.innerHTML = `${action} <b>${esc(result.name)}</b> in <i>${DRIVE_FOLDER_NAME}</i>.${linkHtml}`;
  }

  function renderDriveError(targetId, err) {
    const el = $(targetId);
    const msg = formatDriveError(err);
    if (el) el.innerHTML = `<span style="color:var(--danger)">${esc(msg)}</span>`;
    showToast(msg, 3600);
  }

  async function runDriveAction({ btnId, statusId, busyText, idleText, task }) {
    const btn = $(btnId);
    const statusEl = $(statusId);
    const origHtml = btn ? btn.innerHTML : "";
    if (btn) { btn.disabled = true; btn.textContent = busyText; }
    if (statusEl) statusEl.textContent = busyText;
    try {
      await task();
    } catch (err) {
      console.error("Google Drive action failed:", err);
      renderDriveError(statusId, err);
    } finally {
      if (btn) {
        btn.disabled = false;
        if (idleText !== null) btn.innerHTML = idleText || origHtml;
      }
    }
  }

  function currentPaperJsonBlob(suffix = ".mcq.json") {
    const data = snapshot();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const filename = safeFileName(S().title, "mcq_exam") + suffix;
    return { blob, filename };
  }

  async function refreshDriveFilesList() {
    const listEl = $("drive-files-list");
    const folderId = await ensureDriveFolder();
    const q = encodeURIComponent(`'${folderId}' in parents and trashed=false and mimeType!='application/vnd.google-apps.folder'`);
    const resp = await driveFetch(`https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=modifiedTime desc&fields=files(id,name,modifiedTime,webViewLink,mimeType)&pageSize=25`);
    const data = await resp.json();
    const files = (data.files || []).filter(f => /\.json$/i.test(f.name));

    if (!listEl) return files;
    if (!files.length) {
      listEl.innerHTML = '<div style="font-size:11.5px;color:var(--mute);padding:6px">No saved .mcq.json papers found in Drive yet.</div>';
      return files;
    }

    listEl.innerHTML = files.map(f => {
      const dt = f.modifiedTime ? timeAgo(new Date(f.modifiedTime)) : "";
      return `
        <div class="drive-file-item">
          <div class="drive-file-meta">
            <div class="drive-file-name" title="${esc(f.name)}">${esc(f.name)}</div>
            <div class="drive-file-date">${esc(dt)}</div>
          </div>
          <div style="display:flex;gap:4px;flex-shrink:0">
            <button type="button" class="btn btn-sm btn-primary" data-drive-load="${esc(f.id)}" data-drive-name="${esc(f.name)}">Open</button>
            ${f.webViewLink ? `<a class="btn btn-sm" href="${esc(f.webViewLink)}" target="_blank" rel="noopener noreferrer" title="View in Google Drive">↗</a>` : ""}
          </div>
        </div>
      `;
    }).join("");
    return files;
  }

  if ($("btn-drive-connect")) {
    $("btn-drive-connect").onclick = async () => {
      if (driveAccessToken && Date.now() < driveTokenExpiresAt) {
        clearDriveSession();
        if ($("drive-files-list")) $("drive-files-list").innerHTML = "";
        if ($("drive-library-status")) $("drive-library-status").textContent = "Disconnected from Google Drive.";
        return;
      }
      await runDriveAction({
        btnId: "btn-drive-connect",
        statusId: "drive-library-status",
        busyText: "Connecting…",
        idleText: null,
        task: async () => {
          await ensureDriveToken(true);
          $("drive-library-status").textContent = `Connected to Google Drive (${driveUserEmail || "ready"}).`;
          showToast("Connected to Google Drive!");
        }
      });
      setDriveAuthUI();
    };
  }

  if ($("btn-drive-save-json")) {
    $("btn-drive-save-json").onclick = () => runDriveAction({
      btnId: "btn-drive-save-json",
      statusId: "drive-library-status",
      busyText: "Saving to Drive…",
      idleText: undefined,
      task: async () => {
        const { blob, filename } = currentPaperJsonBlob();
        const result = await uploadToGoogleDrive({ blob, filename, mimeType: "application/json" });
        renderDriveStatus("drive-library-status", result);
        showToast("Saved paper to Google Drive!");
        if ($("drive-files-list") && $("drive-files-list").children.length) {
          refreshDriveFilesList().catch(() => {});
        }
      }
    });
  }

  if ($("btn-drive-list-json")) {
    $("btn-drive-list-json").onclick = () => runDriveAction({
      btnId: "btn-drive-list-json",
      statusId: "drive-library-status",
      busyText: "Loading Drive files…",
      idleText: undefined,
      task: async () => {
        const files = await refreshDriveFilesList();
        $("drive-library-status").textContent = `Loaded ${files.length} paper file${files.length === 1 ? "" : "s"} from Drive (${DRIVE_FOLDER_NAME}).`;
      }
    });
  }

  if ($("btn-drive-backup-all")) {
    $("btn-drive-backup-all").onclick = () => runDriveAction({
      btnId: "btn-drive-backup-all",
      statusId: "drive-library-status",
      busyText: "Backing up all…",
      idleText: undefined,
      task: async () => {
        const all = await Storage.getAllPapers();
        const backup = {
          app: "MCQ Paper Maker Pro",
          version: 3,
          exportedAt: new Date().toISOString(),
          papers: all
        };
        const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
        const filename = `mcq_all_papers_backup_${new Date().toISOString().slice(0, 10)}.json`;
        const result = await uploadToGoogleDrive({ blob, filename, mimeType: "application/json" });
        renderDriveStatus("drive-library-status", result);
        showToast(`Backed up ${all.length} papers to Google Drive!`);
      }
    });
  }

  if ($("drive-files-list")) {
    $("drive-files-list").addEventListener("click", async e => {
      const btn = e.target.closest("[data-drive-load]");
      if (!btn) return;
      const fileId = btn.dataset.driveLoad;
      const fileName = btn.dataset.driveName || "Drive paper";
      btn.disabled = true;
      btn.textContent = "Loading…";
      try {
        const resp = await driveFetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`);
        const parsed = await resp.json();

        // Support both single paper snapshots and full multi-paper backups
        if (parsed && Array.isArray(parsed.papers) && parsed.papers.length) {
          let importedCount = 0;
          for (const p of parsed.papers) {
            if (p.id && p.data && Array.isArray(p.data.qs)) {
              await Storage.savePaper(p);
              importedCount++;
            }
          }
          if (!importedCount) throw new Error("Backup file contained no valid papers.");
          const firstPaper = parsed.papers[0];
          await Storage.setActiveId(firstPaper.id);
          applyState(firstPaper.data);
          renderList();
          preview();
          renderLibrary();
          $("drive-library-status").textContent = `Restored ${importedCount} papers from ${fileName}.`;
          showToast(`Restored ${importedCount} papers from Drive!`);
        } else if (applyState(parsed)) {
          const newId = "paper_" + Date.now();
          const newTitle = (parsed.settings && parsed.settings.title) || fileName.replace(/\.mcq\.json$/i, "");
          const newRecord = {
            id: newId,
            title: newTitle,
            subject: (parsed.settings && parsed.settings.subject) || "",
            grade: (parsed.settings && parsed.settings.grade) || "",
            qCount: qs.length,
            totalMarks: totalMarksCalc(),
            updatedAt: new Date().toISOString(),
            data: parsed
          };
          await Storage.savePaper(newRecord);
          await Storage.setActiveId(newId);
          renderList();
          preview();
          renderLibrary();
          $("drive-library-status").textContent = `Opened "${newTitle}" from Google Drive.`;
          showToast(`Loaded "${newTitle}" from Drive!`);
        } else {
          throw new Error("Selected Drive file is not a valid MCQ Maker paper.");
        }
      } catch (err) {
        console.error("Could not open Drive paper:", err);
        renderDriveError("drive-library-status", err);
      } finally {
        btn.disabled = false;
        btn.textContent = "Open";
      }
    });
  }

  if ($("btn-drive-pdf")) {
    $("btn-drive-pdf").onclick = () => runDriveAction({
      btnId: "btn-drive-pdf",
      statusId: "drive-export-status",
      busyText: "Generating & uploading PDF…",
      idleText: undefined,
      task: async () => {
        const { blob, filename } = await buildPdfBlob();
        const result = await uploadToGoogleDrive({ blob, filename, mimeType: "application/pdf" });
        renderDriveStatus("drive-export-status", result);
        showToast("PDF saved to Google Drive!");
      }
    });
  }

  if ($("btn-drive-docx")) {
    $("btn-drive-docx").onclick = () => runDriveAction({
      btnId: "btn-drive-docx",
      statusId: "drive-export-status",
      busyText: "Generating & uploading Word…",
      idleText: undefined,
      task: async () => {
        const { blob, filename } = await buildDocxBlob();
        const docxMime = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
        const result = await uploadToGoogleDrive({ blob, filename, mimeType: docxMime });
        renderDriveStatus("drive-export-status", result);
        showToast("Word document saved to Google Drive!");
      }
    });
  }

  if ($("btn-drive-json-export")) {
    $("btn-drive-json-export").onclick = () => runDriveAction({
      btnId: "btn-drive-json-export",
      statusId: "drive-export-status",
      busyText: "Uploading JSON…",
      idleText: undefined,
      task: async () => {
        const { blob, filename } = currentPaperJsonBlob();
        const result = await uploadToGoogleDrive({ blob, filename, mimeType: "application/json" });
        renderDriveStatus("drive-export-status", result);
        showToast("Project saved to Google Drive!");
      }
    });
  }

  restoreDriveSession();
  setDriveAuthUI();
})();
