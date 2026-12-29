/* ============================================
   mcq.js — quiz engine with live scoring.
   Reads the "questions" Firestore collection:
   {
     question: string,
     options: [string, string, string, string],
     correctIndex: number,
     explanation: string,
     category: string,
     classLevel: "8" | "9" | "10",
     order: number
   }

   classLevel is normalised on read: any question saved before
   classes existed (missing or blank classLevel) is treated as
   Class 10, so the original question bank needs no migration.

   Options are shuffled per question, so `correctIndex` is always
   an index into the ORIGINAL options array and never into what the
   learner sees. Every button carries both: data-index (original,
   used for scoring) and data-position (what's on screen, used for
   the 1–4 number keys and the "the answer is 3" feedback line).
   ============================================ */

const CLASS_LEVELS = ["8", "9", "10"];

const SUBJECTS = ["All", "Computer Science", "Science", "Mathematics", "English", "General Knowledge"];
const DEFAULT_SUBJECT = "All";

function normalizeSubject(q) {
  const rawSubj = q && q.subject ? String(q.subject).trim() : "";
  if (rawSubj) {
    const matched = SUBJECTS.find(s => s.toLowerCase() === rawSubj.toLowerCase());
    return matched || rawSubj;
  }
  const cat = String((q && q.category) || "").toLowerCase();
  if (cat.includes("science") && !cat.includes("computer")) return "Science";
  if (cat.includes("math") || cat.includes("algebra") || cat.includes("geometry") || cat.includes("arithmetic")) return "Mathematics";
  if (cat.includes("english") || cat.includes("grammar") || cat.includes("vocab")) return "English";
  if (cat.includes("gk") || cat.includes("general knowledge") || cat.includes("nepal") || cat.includes("history")) return "General Knowledge";
  return "Computer Science";
}

const DEFAULT_SUBJECT_QUESTIONS = [
  // SCIENCE
  {
    question: "What is the SI unit of force?",
    options: ["Joule", "Newton", "Pascal", "Watt"],
    correctIndex: 1,
    explanation: "Newton (N) is the SI unit of force, named after Sir Isaac Newton.",
    subject: "Science",
    category: "Physics",
    classLevel: "8"
  },
  {
    question: "Which cell organelle is commonly called the powerhouse of the cell?",
    options: ["Ribosome", "Nucleus", "Mitochondria", "Golgi apparatus"],
    correctIndex: 2,
    explanation: "Mitochondria generate most of the chemical energy (ATP) needed by the cell.",
    subject: "Science",
    category: "Biology",
    classLevel: "8"
  },
  {
    question: "What is the formula representing Newton's second law of motion?",
    options: ["F = m/a", "F = m × a", "F = m + a", "F = a/m"],
    correctIndex: 1,
    explanation: "Force equals mass multiplied by acceleration (F = ma).",
    subject: "Science",
    category: "Physics",
    classLevel: "9"
  },
  {
    question: "What is the chemical formula for ordinary water?",
    options: ["CO2", "H2O", "NaCl", "O2"],
    correctIndex: 1,
    explanation: "Water consists of two hydrogen atoms bonded to one oxygen atom (H2O).",
    subject: "Science",
    category: "Chemistry",
    classLevel: "9"
  },
  {
    question: "What is the standard value of acceleration due to gravity (g) at Earth's surface?",
    options: ["9.8 m/s²", "8.9 m/s²", "10.8 m/s²", "6.67 m/s²"],
    correctIndex: 0,
    explanation: "Standard gravity near Earth's surface is approximately 9.8 m/s².",
    subject: "Science",
    category: "Physics",
    classLevel: "10"
  },
  {
    question: "Which gas makes up approximately 78% of the Earth's atmosphere?",
    options: ["Oxygen", "Nitrogen", "Carbon dioxide", "Argon"],
    correctIndex: 1,
    explanation: "Nitrogen comprises roughly 78% of Earth's atmosphere by volume.",
    subject: "Science",
    category: "Chemistry",
    classLevel: "10"
  },
  {
    question: "Who is widely recognized as the father of modern genetics?",
    options: ["Charles Darwin", "Gregor Mendel", "Louis Pasteur", "Alexander Fleming"],
    correctIndex: 1,
    explanation: "Gregor Mendel discovered the basic principles of heredity through experiments with pea plants.",
    subject: "Science",
    category: "Biology",
    classLevel: "10"
  },

  // MATHEMATICS
  {
    question: "What is 15% of 200?",
    options: ["20", "25", "30", "35"],
    correctIndex: 2,
    explanation: "15% of 200 = (15 / 100) × 200 = 30.",
    subject: "Mathematics",
    category: "Arithmetic",
    classLevel: "8"
  },
  {
    question: "What is the sum of interior angles in any triangle?",
    options: ["90°", "180°", "270°", "360°"],
    correctIndex: 1,
    explanation: "The interior angles of any planar triangle always add up to 180°.",
    subject: "Mathematics",
    category: "Geometry",
    classLevel: "8"
  },
  {
    question: "If 2x + 6 = 20, what is the value of x?",
    options: ["5", "7", "8", "14"],
    correctIndex: 1,
    explanation: "2x = 20 - 6 = 14, so x = 14 / 2 = 7.",
    subject: "Mathematics",
    category: "Algebra",
    classLevel: "9"
  },
  {
    question: "What is the area of a rectangle with length 8 cm and width 5 cm?",
    options: ["13 cm²", "26 cm²", "40 cm²", "45 cm²"],
    correctIndex: 2,
    explanation: "Area of a rectangle = length × width = 8 cm × 5 cm = 40 cm².",
    subject: "Mathematics",
    category: "Geometry",
    classLevel: "9"
  },
  {
    question: "What is the trigonometric value of sin(90°)?",
    options: ["0", "0.5", "1", "Undefined"],
    correctIndex: 2,
    explanation: "The value of sine of 90 degrees is exactly 1.",
    subject: "Mathematics",
    category: "Trigonometry",
    classLevel: "10"
  },
  {
    question: "In the quadratic formula x = (-b ± √(b² - 4ac)) / (2a), what is the term (b² - 4ac) called?",
    options: ["Discriminant", "Determinant", "Derivative", "Differential"],
    correctIndex: 0,
    explanation: "The expression b² - 4ac is known as the discriminant.",
    subject: "Mathematics",
    category: "Algebra",
    classLevel: "10"
  },

  // ENGLISH
  {
    question: "Which word is an adjective in: 'She wore a beautiful blue dress'?",
    options: ["She", "Wore", "Beautiful", "Dress"],
    correctIndex: 2,
    explanation: "'Beautiful' modifies the noun 'dress', making it an adjective.",
    subject: "English",
    category: "Grammar",
    classLevel: "8"
  },
  {
    question: "What is the antonym of 'Ancient'?",
    options: ["Historic", "Modern", "Antique", "Traditional"],
    correctIndex: 1,
    explanation: "The opposite of ancient (very old) is modern (recent or contemporary).",
    subject: "English",
    category: "Vocabulary",
    classLevel: "8"
  },
  {
    question: "Which of the following sentences is written in the Passive Voice?",
    options: [
      "The boy kicked the soccer ball.",
      "The soccer ball was kicked by the boy.",
      "The boy was kicking the soccer ball.",
      "The boy will kick the soccer ball."
    ],
    correctIndex: 1,
    explanation: "'The soccer ball was kicked by the boy' is passive because the subject receives the action.",
    subject: "English",
    category: "Grammar",
    classLevel: "9"
  },
  {
    question: "Choose the correct preposition: 'He has been studying in this school ___ 2018.'",
    options: ["for", "since", "from", "at"],
    correctIndex: 1,
    explanation: "We use 'since' to refer to a specific point in time in the past.",
    subject: "English",
    category: "Grammar",
    classLevel: "9"
  },
  {
    question: "Choose the correct first conditional sentence:",
    options: [
      "If it rains tomorrow, we will stay indoors.",
      "If it will rain tomorrow, we stay indoors.",
      "If it rained tomorrow, we will stay indoors.",
      "If it rains tomorrow, we stayed indoors."
    ],
    correctIndex: 0,
    explanation: "First conditional structure: If + Present Simple, will + base verb.",
    subject: "English",
    category: "Grammar",
    classLevel: "10"
  },
  {
    question: "What is the closest meaning of the word 'Meticulous'?",
    options: ["Careless and hurried", "Showing great attention to detail", "Lazy and indifferent", "Extremely angry"],
    correctIndex: 1,
    explanation: "Meticulous means very careful, precise, and attentive to details.",
    subject: "English",
    category: "Vocabulary",
    classLevel: "10"
  },

  // GENERAL KNOWLEDGE
  {
    question: "Which is the highest mountain peak in the world?",
    options: ["K2", "Mount Everest (Sagarmatha)", "Kangchenjunga", "Makalu"],
    correctIndex: 1,
    explanation: "Mount Everest (Sagarmatha) is the world's highest peak at 8,848.86 meters.",
    subject: "General Knowledge",
    category: "Geography",
    classLevel: "8"
  },
  {
    question: "What is the capital city of Nepal?",
    options: ["Pokhara", "Kathmandu", "Biratnagar", "Lalitpur"],
    correctIndex: 1,
    explanation: "Kathmandu is the capital and largest city of Nepal.",
    subject: "General Knowledge",
    category: "Nepal",
    classLevel: "8"
  },
  {
    question: "How many administrative districts are there in Nepal?",
    options: ["75", "77", "14", "7"],
    correctIndex: 1,
    explanation: "Nepal is divided into 77 administrative districts across 7 provinces.",
    subject: "General Knowledge",
    category: "Nepal",
    classLevel: "9"
  },
  {
    question: "In which province of Nepal is Mount Everest located?",
    options: ["Koshi Province", "Bagmati Province", "Gandaki Province", "Lumbini Province"],
    correctIndex: 0,
    explanation: "Mount Everest is situated in the Solukhumbu district of Koshi Province.",
    subject: "General Knowledge",
    category: "Geography",
    classLevel: "9"
  },
  {
    question: "In which year was the current Constitution of Nepal promulgated?",
    options: ["2063 BS", "2070 BS", "2072 BS (2015 AD)", "2074 BS"],
    correctIndex: 2,
    explanation: "The current Constitution of Nepal was promulgated on 3 Ashwin 2072 BS (20 September 2015).",
    subject: "General Knowledge",
    category: "History & Governance",
    classLevel: "10"
  },
  {
    question: "Where is the permanent Secretariat headquarters of SAARC located?",
    options: ["New Delhi, India", "Kathmandu, Nepal", "Dhaka, Bangladesh", "Colombo, Sri Lanka"],
    correctIndex: 1,
    explanation: "The SAARC Secretariat is located in Kathmandu, Nepal.",
    subject: "General Knowledge",
    category: "International",
    classLevel: "10"
  }
];

const DEFAULT_CLASS = "10";
const SOUND_KEY = "mcqSound";

/* Accepts "10", 10, "Class 10", "class-10" → "10".
   Anything unrecognised (including missing/blank) → DEFAULT_CLASS. */
function normalizeClass(value) {
  const digits = String(value ?? "").match(/\d+/);
  const found = digits ? digits[0] : "";
  return CLASS_LEVELS.includes(found) ? found : DEFAULT_CLASS;
}

/* A question's class, however it was stored. */
function questionClass(q) {
  return normalizeClass(q.classLevel ?? q.class);
}

/* Human label for a class picker value. */
function classLabel(value) {
  return value === "All" ? "All classes" : `Class ${value}`;
}

/* One entry per (class, category) pair in the "topics" map on the
   user's score doc. Firestore map keys can't contain a dot, so any
   category with one gets it swapped for an underscore. */
function topicKey(cls, category) {
  return `${cls}::${category}`.replace(/\./g, "_");
}

/* Distinct categories present in a given class ("All" = every class),
   alphabetised — same list refreshCategoryOptions() shows in the
   dropdown, reused here so the progress list always matches it.
   NOTE: categories are scoped to class only (not subject), so the
   Topic/Chapter dropdown always shows available topics regardless of
   which subject is selected. Subject + category filtering is applied
   together in currentPool() when the quiz starts. */
function selectedSubject() {
  const el = document.getElementById("subjectSelect");
  if (el && el.value) return el.value;
  if (subjectSelect) return subjectSelect.value || DEFAULT_SUBJECT;
  return pickedValue(subjectRadios, DEFAULT_SUBJECT);
}

function questionsInClassAndSubject(classValue, subjectValue) {
  let pool = questionsInClass(classValue);
  if (subjectValue && subjectValue !== "All") {
    const targetSubj = String(subjectValue).trim().toLowerCase();
    pool = pool.filter((q) => String(q.subject).trim().toLowerCase() === targetSubj);
  }
  return pool;
}

/* Categories for a class and optional subject */
function categoriesInClass(classValue) {
  const pool = questionsInClass(classValue);
  return [...new Set(pool.map((q) => q.category).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b)
  );
}

function categoriesInClassAndSubject(classValue, subjectValue) {
  const pool = questionsInClassAndSubject(classValue, subjectValue);
  return [...new Set(pool.map((q) => q.category).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b)
  );
}

function subtopicsInPool(classValue, subjectValue, categoryValue) {
  let pool = questionsInClassAndSubject(classValue, subjectValue);
  if (categoryValue && categoryValue !== "All") {
    pool = pool.filter((q) => q.category === categoryValue);
  }
  return [...new Set(pool.map((q) => q.subtopic).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b)
  );
}

/* ---------- Elements ---------- */
const quizStart = document.getElementById("quizStart");
const quizPlay = document.getElementById("quizPlay");
const quizInfoCard = document.getElementById("quizInfoCard");
const quizResult = document.getElementById("quizResult");

const questionBankStatus = document.getElementById("questionBankStatus");
const classSelect = document.getElementById("classSelect");
const subjectSelect = document.getElementById("subjectSelect");
const classRadios = [...document.querySelectorAll('input[name="quizClass"]')];
const subjectRadios = [...document.querySelectorAll('input[name="quizSubject"]')];
const countRadios = [...document.querySelectorAll('input[name="quizCount"]')];
const categorySelect = document.getElementById("categorySelect");
const subtopicSelect = document.getElementById("subtopicSelect");
const startQuizBtn = document.getElementById("startQuizBtn");
const topicProgress = document.getElementById("topicProgress");
const topicList = document.getElementById("topicList");
const topicProgressLogin = document.getElementById("topicProgressLogin");
const topicProgressLoginLink = document.getElementById("topicProgressLoginLink");
const topicProgressLoginBtn = document.getElementById("topicProgressLoginBtn");

// Overall progress summary elements
const overallProgressBox = document.getElementById("overallProgressBox");
const overallProgressPct = document.getElementById("overallProgressPct");
const overallProgressFill = document.getElementById("overallProgressFill");
const overallMasteredCount = document.getElementById("overallMasteredCount");
const overallTotalScore = document.getElementById("overallTotalScore");

// Top bar elements
const mcqhubBarActions = document.getElementById("mcqhubBarActions");
const quizScoreTop = document.getElementById("quizScoreTop");
const railToggle = document.getElementById("railToggle");
const overlay = document.getElementById("overlay");

// Rail elements
const mcqRail = document.getElementById("mcqRail");
const railTitle = document.getElementById("railTitle");
const mcqRailList = document.getElementById("mcqRailList");
const mcqRailFooter = document.getElementById("mcqRailFooter");
const railProgressText = document.getElementById("railProgressText");
const railProgressFill = document.getElementById("railProgressFill");

/* ---------- Rail as a drawer (small screens) ---------- */
function openRail() {
  mcqRail.classList.add("open");
  overlay.classList.add("visible");
  railToggle.setAttribute("aria-expanded", "true");
}
function closeRail() {
  mcqRail.classList.remove("open");
  overlay.classList.remove("visible");
  railToggle.setAttribute("aria-expanded", "false");
}
const railCloseBtn = document.getElementById("railCloseBtn");
railToggle.addEventListener("click", () =>
  mcqRail.classList.contains("open") ? closeRail() : openRail()
);
if (railCloseBtn) {
  railCloseBtn.addEventListener("click", closeRail);
}
overlay.addEventListener("click", closeRail);

const quizQuestionClass = document.getElementById("quizQuestionClass");
const quizQuestionCategory = document.getElementById("quizQuestionCategory");
const quizQuestionText = document.getElementById("quizQuestionText");
const quizOptions = document.getElementById("quizOptions");
const answerReport = document.getElementById("answerReport");
const nextQuestionBtn = document.getElementById("nextQuestionBtn");

const leaveQuizBtns = [...document.querySelectorAll("#leaveQuizBtn, #leaveQuizBtnTop")];
const leaveConfirm = document.getElementById("leaveConfirm");
const leaveConfirmBtn = document.getElementById("leaveConfirmBtn");
const leaveCancelBtn = document.getElementById("leaveCancelBtn");
const soundToggles = [...document.querySelectorAll(".js-sound-toggle")];

const finalScoreText = document.getElementById("finalScoreText");
// finalScoreFill removed — the score ring handles result display
const elapsedText = document.getElementById("elapsedText");
const reviewList = document.getElementById("reviewList");
const reviewEmpty = document.getElementById("reviewEmpty");
const wrongOnlyToggle = document.getElementById("wrongOnlyToggle");
const wrongOnlyLabel = document.getElementById("wrongOnlyLabel");
const retryQuizBtn = document.getElementById("retryQuizBtn");
const leaderboardStatus = document.getElementById("leaderboardStatus");

// Score ring elements
const scoreRingEl = document.getElementById("scoreRing");
const ringValue   = document.getElementById("ringValue");
const ringPct     = document.getElementById("ringPct");
const ringFraction= document.getElementById("ringFraction");
const gradeMsg    = document.getElementById("gradeMsg");

/* ---------- State ---------- */
let questionBank = [];
let quizQuestions = [];
let currentIndex = 0;
let score = 0;
let answered = false;
let userAnswers = []; // { question, options, correctIndex, chosenIndex, explanation }
let displayOrder = []; // original option indices, in the order now on screen
let startedAt = 0;
let activeClass = DEFAULT_CLASS; // class this attempt was set up for ("All" = mixed)
let activeCategory = "All";

/* ---------- Sound preference ----------
   Remembered between visits. localStorage throws in a few situations
   (private browsing, a page opened straight off the file system), and a
   muted quiz is not worth a broken page, so both ends are wrapped. */
let soundOn = readSoundPref();

function readSoundPref() {
  try {
    return localStorage.getItem(SOUND_KEY) !== "off";
  } catch (err) {
    return true;
  }
}

function writeSoundPref(on) {
  try {
    localStorage.setItem(SOUND_KEY, on ? "on" : "off");
  } catch (err) {
    /* Preference just won't survive the visit. */
  }
}

/* Icons are built node by node rather than as an HTML string: an <svg>
   assigned through innerHTML needs the SVG namespace to be inferred,
   and createElementNS is the version that always works. */
const SVG_NS = "http://www.w3.org/2000/svg";
const SPEAKER_PATH = "M4 9v6h3l5 4V5L7 9H4z";
const WAVE_PATH = "M16.5 8.6a4.8 4.8 0 0 1 0 6.8";
const MUTE_PATH = "M17 9.5l4.5 5M21.5 9.5l-4.5 5";

function svgIcon(paths) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "15");
  svg.setAttribute("height", "15");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.8");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  paths.forEach((d) => {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    svg.appendChild(path);
  });
  return svg;
}

/* The toggle appears twice — on the setup card and in the quiz strip —
   so one render keeps both in step. */
function renderSoundToggles() {
  soundToggles.forEach((btn) => {
    btn.innerHTML = "";
    btn.appendChild(svgIcon(soundOn ? [SPEAKER_PATH, WAVE_PATH] : [SPEAKER_PATH, MUTE_PATH]));
    const label = document.createElement("span");
    label.className = "sound-label";
    label.textContent = soundOn ? "Sound on" : "Sound off";
    btn.appendChild(label);
    btn.setAttribute("aria-pressed", soundOn ? "true" : "false");
    btn.title = soundOn ? "Mute the answer sounds" : "Turn the answer sounds back on";
    btn.classList.toggle("is-off", !soundOn);
  });
}

soundToggles.forEach((btn) => {
  btn.addEventListener("click", () => {
    soundOn = !soundOn;
    writeSoundPref(soundOn);
    renderSoundToggles();
    // A short blip proves the sound actually works, which a silent
    // toggle can't. Nothing plays when switching off, obviously.
    if (soundOn) playNote({ freq: 784, dur: 0.12, type: "triangle", gain: 0.1 });
  });
});

renderSoundToggles();

/* ---------- Sound effects ----------
   Synthesized, so there are no audio files to host. Safari and iOS hand
   back a context stuck in "suspended" until a user gesture resumes it —
   without the resume() below the quiz is silent on every iPhone. */
let audioCtx = null;

function getAudioCtx() {
  if (audioCtx) return audioCtx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try {
    audioCtx = new AC();
  } catch (err) {
    audioCtx = null;
  }
  return audioCtx;
}

function primeAudio() {
  const ctx = getAudioCtx();
  if (ctx && ctx.state === "suspended" && ctx.resume) ctx.resume();
  return ctx;
}

/* One note. `to` glides the pitch, `cutoff` puts a lowpass in front of the
   output — that filter is what turns a raw tone into something soft rather
   than buzzy. Gain never reaches 0 because exponential ramps can't. */
function playNote(opts) {
  if (!soundOn) return;
  const ctx = primeAudio();
  if (!ctx) return;

  const start = ctx.currentTime + (opts.delay || 0);
  const dur = opts.dur || 0.2;
  const peak = opts.gain || 0.13;

  const osc = ctx.createOscillator();
  osc.type = opts.type || "sine";
  osc.frequency.setValueAtTime(opts.freq, start);
  if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, start + dur * 0.9);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

  osc.connect(gain);
  let tail = gain;
  if (opts.cutoff && ctx.createBiquadFilter) {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(opts.cutoff, start);
    gain.connect(filter);
    tail = filter;
  }
  tail.connect(ctx.destination);

  osc.start(start);
  osc.stop(start + dur + 0.05);
}

/* Warm rising fifth — D5 then A5, triangle waves with the top end filtered off. */
function playCorrectSound() {
  playNote({ freq: 587.33, dur: 0.17, type: "triangle", gain: 0.12, cutoff: 2400 });
  playNote({ freq: 880, dur: 0.34, type: "triangle", gain: 0.1, delay: 0.11, cutoff: 2400 });
}

/* Soft low thud: a sine dropping in pitch under a heavy lowpass. Not a buzz —
   getting an answer wrong shouldn't feel like setting off an alarm. */
function playIncorrectSound() {
  playNote({ freq: 196, to: 110, dur: 0.28, type: "sine", gain: 0.16, cutoff: 480 });
}

/* Four rising notes at the end of the attempt. */
function playFinishSound() {
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    playNote({
      freq,
      dur: i === 3 ? 0.42 : 0.18,
      type: "triangle",
      gain: 0.1,
      delay: i * 0.1,
      cutoff: 3000,
    });
  });
}

/* ---------- Load question bank once ---------- */
db.collection("questions")
  .get()
  .then((snapshot) => {
    const fromFirestore = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        subject: normalizeSubject(data),
        classLevel: questionClass(data),
        category: data.category || "General",
        subtopic: data.subtopic ? String(data.subtopic).trim() : "",
      };
    });

    // Check which subjects already have questions in Firestore
    const existingSubjects = new Set(fromFirestore.map(q => q.subject));

    // Complement with curated curriculum questions for subjects not yet fully populated in Firestore
    const defaultsToAdd = DEFAULT_SUBJECT_QUESTIONS.filter(dq => {
      // If Firestore has no questions for this subject, include the default
      return !existingSubjects.has(dq.subject) || fromFirestore.filter(q => q.subject === dq.subject).length < 4;
    }).map((dq, idx) => ({ id: "default_" + idx, ...dq }));

    questionBank = fromFirestore.concat(defaultsToAdd);

    if (!questionBank.length) {
      questionBankStatus.textContent = "No questions yet — add some from the Admin Panel.";
      return;
    }
    refreshClassOptions();
    refreshSubjectOptions();
    refreshCategoryOptions();
    refreshSubtopicOptions();
    refreshStatus();
  })
  .catch((err) => {
    console.error("Firestore questions load error:", err);
    questionBankStatus.textContent = `Offline or could not reach Firestore (${err.message}). Using built-in question set.`;
    questionBank = DEFAULT_SUBJECT_QUESTIONS.map((dq, idx) => ({ id: "default_" + idx, ...dq }));
    refreshClassOptions();
    refreshSubjectOptions();
    refreshCategoryOptions();
    refreshSubtopicOptions();
    refreshStatus();
  });

/* Value of the checked radio in a group. */
function pickedValue(radios, fallback) {
  const hit = radios.find((r) => r.checked);
  return hit ? hit.value : fallback;
}

function selectedClass() {
  const el = document.getElementById("classSelect");
  if (el && el.value) return el.value;
  if (classSelect) return classSelect.value || DEFAULT_CLASS;
  return pickedValue(classRadios, DEFAULT_CLASS);
}

/* Questions in a given class ("All" = every class). */
function questionsInClass(classValue) {
  if (!classValue || classValue === "All") return questionBank;
  const target = String(classValue).trim();
  return questionBank.filter((q) => String(q.classLevel).trim() === target);
}

/* The pool the Start button would actually use right now.
   Always a fresh array — the caller shuffles it in place. */
function currentPool() {
  const category = categorySelect ? categorySelect.value : "All";
  const subtopic = subtopicSelect ? subtopicSelect.value : "All";
  let pool = questionsInClassAndSubject(selectedClass(), selectedSubject());
  if (category !== "All") {
    pool = pool.filter((q) => q.category === category);
  }
  if (subtopic !== "All") {
    pool = pool.filter((q) => (q.subtopic || "") === subtopic);
  }
  return pool;
}

/* Class picker: updates class dropdown and radio count chips */
function refreshClassOptions() {
  if (classSelect) {
    const previous = classSelect.value || "10";
    const options = [
      { value: "All", label: "All classes" },
      { value: "8", label: "Class 8" },
      { value: "9", label: "Class 9" },
      { value: "10", label: "Class 10" },
    ];

    classSelect.innerHTML = options
      .map((opt) => {
        const count = questionsInClass(opt.value).length;
        const disabled = opt.value !== "All" && count === 0 ? " disabled" : "";
        return `<option value="${opt.value}"${disabled}>${opt.label} (${count})</option>`;
      })
      .join("");

    const available = options
      .filter((opt) => opt.value === "All" || questionsInClass(opt.value).length > 0)
      .map((opt) => opt.value);

    classSelect.value = available.includes(previous)
      ? previous
      : (available.includes("10") ? "10" : available[0] || "All");
  }

  // Also update radios if present
  classRadios.forEach((radio) => {
    const count = questionsInClass(radio.value).length;
    const chip = document.querySelector(`.pick-count[data-count-for="${radio.value}"]`);
    if (chip) chip.textContent = String(count);
    radio.disabled = radio.value !== "All" && count === 0;
    radio.setAttribute(
      "aria-label",
      `${classLabel(radio.value)}, ${count} question${count === 1 ? "" : "s"}`
    );
  });

  const checked = classRadios.find((r) => r.checked);
  if (!checked || checked.disabled) {
    const fallback = classRadios.find((r) => !r.disabled);
    if (fallback) fallback.checked = true;
  }
}

/* Subject picker: updates question counts per subject for the current class */
function refreshSubjectOptions() {
  const currentClass = selectedClass();
  const poolForClass = questionsInClass(currentClass);

  // Collect distinct custom subjects from questionBank
  const distinctBankSubjects = Array.from(
    new Set(questionBank.map((q) => q.subject).filter(Boolean))
  ).filter((s) => !SUBJECTS.includes(s)).sort((a, b) => a.localeCompare(b));

  const allSubjs = [...SUBJECTS, ...distinctBankSubjects];

  if (subjectSelect) {
    const previous = subjectSelect.value || DEFAULT_SUBJECT;

    subjectSelect.innerHTML = allSubjs.map((sVal) => {
      const count = sVal === "All"
        ? poolForClass.length
        : poolForClass.filter((q) => String(q.subject).trim().toLowerCase() === sVal.toLowerCase()).length;
      const disabled = sVal !== "All" && count === 0 ? " disabled" : "";
      const label = sVal === "All" ? "All subjects" : sVal;
      return `<option value="${sVal}"${disabled}>${label} (${count})</option>`;
    }).join("");

    const available = allSubjs.filter((sVal) => {
      if (sVal === "All") return poolForClass.length > 0;
      return poolForClass.filter((q) => String(q.subject).trim().toLowerCase() === sVal.toLowerCase()).length > 0;
    });

    subjectSelect.value = available.includes(previous) ? previous : (available[0] || "All");
  }

  subjectRadios.forEach((radio) => {
    const sVal = radio.value;
    const count = sVal === "All"
      ? poolForClass.length
      : poolForClass.filter((q) => q.subject === sVal).length;

    const chip = document.querySelector(`.pick-count[data-subject-count-for="${sVal}"]`);
    if (chip) chip.textContent = String(count);

    radio.disabled = sVal !== "All" && count === 0;
    radio.setAttribute(
      "aria-label",
      `${sVal}, ${count} question${count === 1 ? "" : "s"}`
    );
  });

  const checked = subjectRadios.find((r) => r.checked);
  if (!checked || checked.disabled) {
    const fallback = subjectRadios.find((r) => !r.disabled);
    if (fallback) fallback.checked = true;
  }
}

function refreshCategoryOptions() {
  const previous = categorySelect.value;
  const currentClass = selectedClass();
  const currentSubj = selectedSubject();

  // Filter categories by BOTH selected class and selected subject
  const categories = (currentSubj && currentSubj !== "All")
    ? categoriesInClassAndSubject(currentClass, currentSubj)
    : categoriesInClass(currentClass);

  categorySelect.innerHTML = [
    `<option value="All">All topics (${categories.length} available)</option>`,
    ...categories.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`),
  ].join("");

  categorySelect.value = categories.includes(previous) ? previous : "All";
  categorySelect.disabled = categories.length === 0;

  refreshSubtopicOptions();
  renderTopicProgress();
}

function refreshSubtopicOptions() {
  if (!subtopicSelect) return;
  const previous = subtopicSelect.value;
  const currentClass = selectedClass();
  const currentSubj = selectedSubject();
  const currentTopic = categorySelect ? categorySelect.value : "All";

  const subtopics = subtopicsInPool(currentClass, currentSubj, currentTopic);

  subtopicSelect.innerHTML = [
    `<option value="All">All subtopics (${subtopics.length})</option>`,
    ...subtopics.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`),
  ].join("");

  subtopicSelect.value = subtopics.includes(previous) ? previous : "All";
  subtopicSelect.disabled = subtopics.length === 0;
}

/* ---------- Topic progress ----------
   Shows, per category in the selected class, whether the signed-in
   learner has never attempted it, attempted it but missed something,
   or nailed every question on their best attempt. Purely a read of
   the "topics" map already being written in saveScoreToLeaderboard —
   no extra collection, no extra writes. */
let myTopics = null; // null = not loaded yet (logged out, or still loading)
let myScoreDoc = null;
let myTopicsUnsub = null;

function watchMyTopics(user) {
  if (myTopicsUnsub) {
    myTopicsUnsub();
    myTopicsUnsub = null;
  }
  if (!user) {
    myTopics = null;
    myScoreDoc = null;
    renderTopicProgress();
    return;
  }
  myTopicsUnsub = db
    .collection("scores")
    .doc(user.uid)
    .onSnapshot(
      (doc) => {
        myScoreDoc = doc.exists ? doc.data() : {};
        myTopics = myScoreDoc.topics || {};
        renderTopicProgress();
      },
      (err) => {
        console.warn("Could not read topics snapshot:", err);
        myScoreDoc = {};
        myTopics = {};
        renderTopicProgress();
      }
    );
}

// Listen to auth changes via both custom event and direct Firebase auth
document.addEventListener("authchange", (e) => watchMyTopics(e.detail.user));
if (typeof auth !== "undefined" && auth) {
  auth.onAuthStateChanged((user) => watchMyTopics(user));
}

function triggerMcqAuthModal() {
  if (typeof window.openMcqAuthModal === "function") {
    window.openMcqAuthModal();
  } else if (typeof window.openAuthModal === "function") {
    window.openAuthModal({ mode: "signin" });
  } else {
    const btn = document.getElementById("authIconBtn") || document.getElementById("authIconBtnMobile");
    if (btn) btn.click();
  }
}

if (topicProgressLoginLink) {
  topicProgressLoginLink.addEventListener("click", (e) => {
    e.preventDefault();
    triggerMcqAuthModal();
  });
}

if (topicProgressLoginBtn) {
  topicProgressLoginBtn.addEventListener("click", (e) => {
    e.preventDefault();
    triggerMcqAuthModal();
  });
}

function renderTopicProgress() {
  if (!topicProgress) return;

  const cls = selectedClass();
  const subj = selectedSubject();
  const classesToShow = cls === "All" ? CLASS_LEVELS : [cls];
  const rows = [];

  classesToShow.forEach((c) => {
    const cats = subj && subj !== "All"
      ? categoriesInClassAndSubject(c, subj)
      : categoriesInClass(c);

    cats.forEach((category) => {
      const entry = myTopics ? myTopics[topicKey(c, category)] : null;
      rows.push({
        label: cls === "All" ? `Class ${c}: ${category}` : category,
        entry,
      });
    });
  });

  const isLoggedIn = Boolean(auth && auth.currentUser);

  if (topicProgressLogin) {
    topicProgressLogin.hidden = isLoggedIn;
  }

  // Calculate overall completion metrics
  const totalTopics = rows.length;
  const completedTopics = rows.filter(r => r.entry && r.entry.bestPercentage >= 100).length;
  const attemptedTopics = rows.filter(r => r.entry && r.entry.bestPercentage > 0 && r.entry.bestPercentage < 100).length;

  // Progress bar = average of best scores across all topics (so partial attempts contribute)
  const avgPct = totalTopics > 0
    ? Math.round(rows.reduce((sum, r) => sum + (r.entry ? Math.min(r.entry.bestPercentage, 100) : 0), 0) / totalTopics)
    : 0;

  // Total points earned
  const totalPoints = (myScoreDoc && myScoreDoc.points && myScoreDoc.points["All"] && myScoreDoc.points["All"]["all_time"]) || 0;

  if (overallProgressPct) {
    overallProgressPct.textContent = `${avgPct}%`;
  }
  if (overallProgressFill) {
    overallProgressFill.style.width = `${avgPct}%`;
  }
  if (overallMasteredCount) {
    if (completedTopics > 0 || attemptedTopics > 0) {
      overallMasteredCount.textContent = completedTopics === totalTopics
        ? `${completedTopics} / ${totalTopics} Mastered 🎉`
        : `${completedTopics} / ${totalTopics} Mastered${attemptedTopics > 0 ? ` · ${attemptedTopics} In Progress` : ""}`;
    } else {
      overallMasteredCount.textContent = `0 / ${totalTopics} Mastered`;
    }
  }
  if (overallTotalScore) {
    overallTotalScore.textContent = isLoggedIn ? `${totalPoints} Pts` : "Guest";
  }

  topicProgress.hidden = false;

  if (!rows.length) {
    if (topicList) {
      topicList.innerHTML = '<p class="quiz-muted" style="font-size:0.84rem; padding:8px 4px;">No topics found for this selection.</p>';
    }
    return;
  }

  if (topicList) {
    topicList.innerHTML = rows
      .map(({ label, entry }) => {
        const status = !entry ? "new" : entry.bestPercentage >= 100 ? "complete" : "attempted";
        const icon = status === "complete" ? "✓" : status === "attempted" ? "!" : "";
        const meta = entry ? `${Math.round(entry.bestPercentage)}% best` : "";
        return `
          <div class="topic-row is-${status}">
            <span class="topic-icon" aria-hidden="true">${icon}</span>
            <span class="topic-name">${escapeHtml(label)}</span>
            <span class="topic-meta">${meta}</span>
          </div>
        `;
      })
      .join("");
  }
}

/* Status line under the heading + Start button availability. */
function refreshStatus() {
  const available = currentPool().length;
  const chosen = selectedClass();
  const subj = selectedSubject();
  let label = chosen === "All" ? "across all classes" : `in Class ${chosen}`;
  if (subj !== "All") {
    label += ` (${subj})`;
  }
  const chosenCat = categorySelect ? categorySelect.value : "All";
  const chosenSub = subtopicSelect ? subtopicSelect.value : "All";
  if (chosenCat !== "All") {
    label += ` for “${chosenCat}”`;
  }
  if (chosenSub !== "All") {
    label += ` › “${chosenSub}”`;
  }

  if (!available) {
    questionBankStatus.textContent = `No questions ${label} yet — add some from the Admin Panel.`;
  } else {
    questionBankStatus.textContent = `${available} question${available === 1 ? "" : "s"} available ${label}.`;
  }
  startQuizBtn.disabled = available === 0;
}

if (classSelect) {
  classSelect.addEventListener("change", () => {
    refreshSubjectOptions();
    refreshCategoryOptions();
    refreshStatus();
    renderTopicProgress();
  });
}

if (subjectSelect) {
  subjectSelect.addEventListener("change", () => {
    refreshCategoryOptions();
    refreshStatus();
    renderTopicProgress();
  });
}

classRadios.forEach((radio) => {
  radio.addEventListener("change", () => {
    refreshSubjectOptions();
    refreshCategoryOptions();
    refreshStatus();
    renderTopicProgress();
  });
});
subjectRadios.forEach((radio) => {
  radio.addEventListener("change", () => {
    refreshCategoryOptions();
    refreshStatus();
    renderTopicProgress();
  });
});
if (categorySelect) {
  categorySelect.addEventListener("change", () => {
    refreshSubtopicOptions();
    refreshStatus();
  });
}
if (subtopicSelect) {
  subtopicSelect.addEventListener("change", refreshStatus);
}

/* ---------- Start quiz ---------- */
function startQuizEngine() {
  // Snapshot what this attempt is for, so the score write later can't be
  // thrown off by the setup screen changing.
  activeClass = selectedClass();
  activeCategory = categorySelect.value;

  const pool = currentPool();
  if (!pool.length) {
    refreshStatus();
    return;
  }
  shuffle(pool);

  const countValue = pickedValue(countRadios, "10");
  const count = countValue === "all" ? pool.length : Math.min(Number(countValue), pool.length);
  quizQuestions = pool.slice(0, count);

  currentIndex = 0;
  score = 0;
  userAnswers = [];
  startedAt = Date.now();
  leaderboardStatus.textContent = "";
  hideLeaveConfirm();

  // Populate the rail with a numbered list of questions
  buildRailItems();

  // Switch rail to quiz question checklist
  if (topicProgress) topicProgress.hidden = true;
  if (railTitle) railTitle.textContent = "Quiz Progress";
  mcqRailList.hidden = false;

  // Show the rail toggle (mobile) and footer progress bar
  railToggle.hidden = false;
  mcqRailFooter.hidden = false;
  mcqhubBarActions.hidden = false;

  quizStart.hidden = true;
  quizResult.hidden = true;
  if (quizInfoCard) quizInfoCard.hidden = false;
  quizPlay.hidden = false;
  document.body.classList.add("quiz-playing");
  renderQuestion();

  const focusTarget = quizInfoCard && !quizInfoCard.hidden ? quizInfoCard : quizPlay;
  if (focusTarget) {
    const topPos = Math.max(0, focusTarget.getBoundingClientRect().top + window.scrollY - 84);
    window.scrollTo({ top: topPos, behavior: "smooth" });
  }
}

startQuizBtn.addEventListener("click", () => {
  // The click is the user gesture Safari waits for before it will let a
  // page make any sound at all, so the context gets woken up here.
  primeAudio();

  const isGuest = typeof window.isMcqGuestMode === "function" && window.isMcqGuestMode();
  if (!auth.currentUser && !isGuest && typeof window.openMcqAuthModal === "function") {
    window.openMcqAuthModal({
      title: "Save Your Progress",
      subtitle: "Sign up or log in to record your scores on the Leaderboard and track completed topics, or continue as a guest.",
      onSuccess: () => {
        startQuizEngine();
      },
      onGuest: () => {
        startQuizEngine();
      }
    });
    return;
  }

  startQuizEngine();
});

/* ---------- Rail: question list ----------
   Builds a numbered list of questions in the left sidebar when a quiz starts,
   mirroring the way Python Hub shows a program list in its rail. */
function buildRailItems() {
  mcqRailList.innerHTML = "";
  quizQuestions.forEach((q, idx) => {
    const row = document.createElement("div");
    row.className = "rail-item is-unanswered";
    row.dataset.index = idx;
    row.style.cursor = "default";

    const num = document.createElement("span");
    num.className = "rail-item-num";
    num.textContent = String(idx + 1);

    const text = document.createElement("span");
    text.className = "rail-item-label";
    // Truncate long questions to keep rail tidy
    const cleanQ = cleanText(q.question);
    text.textContent = cleanQ.length > 42
      ? cleanQ.slice(0, 42) + "…"
      : cleanQ;

    const statusIcon = document.createElement("span");
    statusIcon.className = "rail-item-status";
    statusIcon.setAttribute("aria-hidden", "true");

    row.appendChild(num);
    row.appendChild(text);
    row.appendChild(statusIcon);

    mcqRailList.appendChild(row);
  });
}

/* Moves the .active class to the rail button at the given index. */
function highlightRailItem(index) {
  [...mcqRailList.querySelectorAll(".rail-item")].forEach((btn, i) => {
    btn.classList.toggle("active", i === index);
  });
}

/* Marks a rail item as correct or incorrect after it's been answered. */
function updateRailItem(index, correct) {
  const btn = mcqRailList.querySelectorAll(".rail-item")[index];
  if (!btn) return;
  btn.classList.remove("is-unanswered");
  btn.classList.add(correct ? "is-correct" : "is-incorrect");

  // Draw a tiny tick or cross inside the status dot
  const statusEl = btn.querySelector(".rail-item-status");
  if (statusEl) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 10 10");
    svg.setAttribute("width", "10");
    svg.setAttribute("height", "10");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(SVG_NS, "path");
    if (correct) {
      path.setAttribute("d", "M1.5 5l2.5 2.5 4.5-4.5");
    } else {
      path.setAttribute("d", "M2 2l6 6M8 2l-6 6");
    }
    svg.appendChild(path);
    statusEl.innerHTML = "";
    statusEl.appendChild(svg);
  }
}

/* ---------- Play ---------- */
function renderQuestion() {
  answered = false;
  const q = quizQuestions[currentIndex];
  const total = quizQuestions.length;

  const progressText = `Question ${currentIndex + 1} of ${total}`;
  const scoreText = currentIndex ? `${score} of ${currentIndex} right` : "";
  const pct = Math.round(((currentIndex + 1) / total) * 100);

  // Left rail progress bar and text
  if (railProgressText) railProgressText.textContent = progressText;
  if (railProgressFill) railProgressFill.style.width = `${pct}%`;

  // In-card player progress strip
  const counterTextEl = document.getElementById("quizCounterText");
  if (counterTextEl) counterTextEl.textContent = progressText;
  const playFillEl = document.getElementById("quizPlayProgressFill");
  if (playFillEl) playFillEl.style.width = `${pct}%`;
  const scoreBadgeEl = document.getElementById("quizScoreBadge");
  if (scoreBadgeEl) {
    scoreBadgeEl.textContent = currentIndex === 0 ? "0 right so far" : `${score} of ${currentIndex} right`;
  }

  // Top bar score
  if (quizScoreTop) quizScoreTop.textContent = scoreText;

  // Highlight the active question in the rail
  highlightRailItem(currentIndex);

  if (q.classLevel) {
    quizQuestionClass.textContent = `Class ${q.classLevel}`;
    quizQuestionClass.hidden = false;
  } else {
    quizQuestionClass.hidden = true;
  }

  const subjTag = document.getElementById("quizQuestionSubject");
  if (subjTag) {
    const subj = q.subject || normalizeSubject(q);
    subjTag.textContent = subj;
    subjTag.hidden = !subj;
  }

  if (q.category) {
    quizQuestionCategory.textContent = q.subtopic ? `${q.category} › ${q.subtopic}` : q.category;
    quizQuestionCategory.hidden = false;
  } else if (q.subtopic) {
    quizQuestionCategory.textContent = q.subtopic;
    quizQuestionCategory.hidden = false;
  } else {
    quizQuestionCategory.hidden = true;
  }

  quizQuestionText.textContent = cleanText(q.question);
  answerReport.innerHTML = "";
  nextQuestionBtn.hidden = true;
  nextQuestionBtn.textContent = currentIndex === total - 1 ? "See results" : "Next question";
  const mcqShareRowEl = document.getElementById("mcqShareRow");
  if (mcqShareRowEl) mcqShareRowEl.hidden = true;
  hideLeaveConfirm();

  // Fresh order every time the question is shown, so a repeat attempt can't
  // be answered from memory of where the right one sat.
  const options = q.options || [];
  displayOrder = shuffle(options.map((_, i) => i));
  quizOptions.innerHTML = "";
  displayOrder.forEach((originalIndex, position) => {
    quizOptions.appendChild(buildOption(options[originalIndex], originalIndex, position));
  });
}

function buildOption(text, originalIndex, position) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "mcq-option";
  btn.dataset.index = originalIndex;
  btn.dataset.position = position;

  const key = document.createElement("span");
  key.className = "opt-key";
  key.textContent = String(position + 1);

  const label = document.createElement("span");
  label.className = "opt-text";
  label.textContent = text;

  // Filled by CSS with a tick or a cross once the answer is in, so the
  // result never rests on colour alone.
  const mark = document.createElement("span");
  mark.className = "opt-mark";
  mark.setAttribute("aria-hidden", "true");

  btn.appendChild(key);
  btn.appendChild(label);
  btn.appendChild(mark);
  btn.addEventListener("click", () => selectAnswer(originalIndex));
  return btn;
}

function selectAnswer(chosenIndex) {
  if (answered || quizPlay.hidden) return;
  answered = true;

  const q = quizQuestions[currentIndex];
  const correct = chosenIndex === q.correctIndex;
  if (correct) score++;

  [...quizOptions.children].forEach((btn) => {
    const i = Number(btn.dataset.index);
    btn.disabled = true;
    if (i === q.correctIndex) btn.classList.add("correct");
    else if (i === chosenIndex) btn.classList.add("incorrect");
    else btn.classList.add("faded");
  });

  if (correct) playCorrectSound();
  else playIncorrectSound();

  // Position, not the stored index — the number quoted has to match the
  // number chip the learner can actually see on the row.
  reportAnswer(correct, displayOrder.indexOf(q.correctIndex) + 1, q.options, q);

  const liveScore = `${score} of ${currentIndex + 1} right`;
  if (quizScoreTop) quizScoreTop.textContent = liveScore;
  const scoreBadgeEl = document.getElementById("quizScoreBadge");
  if (scoreBadgeEl) scoreBadgeEl.textContent = liveScore;
  nextQuestionBtn.hidden = false;
  if (window.innerWidth <= 768) {
    setTimeout(() => {
      nextQuestionBtn.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 120);
  }

  // Mark rail item as correct or incorrect
  updateRailItem(currentIndex, correct);

  // Show share-question button now that the answer is revealed
  const mcqShareRow = document.getElementById("mcqShareRow");
  if (mcqShareRow) mcqShareRow.hidden = false;

  userAnswers.push({
    question: q.question,
    options: q.options,
    correctIndex: q.correctIndex,
    chosenIndex,
    explanation: q.explanation,
    classLevel: q.classLevel,
    subject: q.subject || normalizeSubject(q),
    category: q.category,
    subtopic: q.subtopic,
  });
}


/* The verdict and the explanation go into one live region, together, so a
   screen reader announces the result once instead of twice. */
function reportAnswer(correct, correctPosition, options, q) {
  answerReport.innerHTML = "";

  const verdict = document.createElement("p");
  verdict.className = `answer-verdict ${correct ? "is-right" : "is-wrong"}`;
  const answerText = (options || [])[q.correctIndex];
  verdict.textContent = correct
    ? "Correct."
    : `Not quite — the answer is ${correctPosition}${answerText ? `, ${answerText}` : ""}.`;
  answerReport.appendChild(verdict);

  const cleanedExplanation = cleanText(q.explanation);
  if (cleanedExplanation) {
    const note = document.createElement("p");
    note.className = "mcq-explanation";
    note.textContent = cleanedExplanation;
    answerReport.appendChild(note);
  }
}

function goNext() {
  if (quizPlay.hidden || !answered) return;
  currentIndex++;
  if (currentIndex >= quizQuestions.length) showResults();
  else renderQuestion();
}

nextQuestionBtn.addEventListener("click", goNext);

/* ---------- Keyboard: 1–4 answers, Enter moves on ----------
   Bound to the document so it works without hunting for focus first, and
   inert everywhere except a quiz in progress. */
document.addEventListener("keydown", (e) => {
  if (quizPlay.hidden || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;

  if (e.key === "Escape") {
    if (!leaveConfirm.hidden) hideLeaveConfirm();
    return;
  }

  const tag = e.target && e.target.tagName;
  if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;

  if (e.key === "Enter") {
    // A focused button already turns Enter into a click; stepping in here
    // as well would advance two questions at once.
    if (e.target === nextQuestionBtn) return;
    if (!nextQuestionBtn.hidden) {
      e.preventDefault();
      goNext();
    }
    return;
  }

  if (answered) return;
  const position = Number(e.key);
  if (!Number.isInteger(position) || position < 1 || position > 4) return;
  const btn = quizOptions.querySelector(`.mcq-option[data-position="${position - 1}"]`);
  if (!btn) return;
  e.preventDefault();
  btn.click();
});

/* ---------- Leaving mid-quiz ---------- */
function hideLeaveConfirm() {
  leaveConfirm.hidden = true;
}

leaveQuizBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    leaveConfirm.hidden = false;
    leaveCancelBtn.focus();
  });
});

leaveCancelBtn.addEventListener("click", () => {
  hideLeaveConfirm();
  // Focus the first available leave button (typically the top one)
  const visibleLeaveBtn = leaveQuizBtns.find(b => b.offsetWidth > 0);
  if (visibleLeaveBtn) visibleLeaveBtn.focus();
});

leaveConfirmBtn.addEventListener("click", () => {
  hideLeaveConfirm();
  document.body.classList.remove("quiz-playing");
  quizQuestions = [];
  userAnswers = [];
  currentIndex = 0;
  score = 0;
  answered = false;
  if (quizInfoCard) quizInfoCard.hidden = true;
  quizPlay.hidden = true;
  quizResult.hidden = true;
  quizStart.hidden = false;
  mcqhubBarActions.hidden = true;
  mcqRailFooter.hidden = true;
  if (railProgressFill) railProgressFill.style.width = "0%";
  if (railProgressText) railProgressText.textContent = "";
  if (railTitle) railTitle.textContent = "Topic Progress";
  mcqRailList.hidden = true;
  mcqRailList.innerHTML = '<p class="rail-empty" id="railEmptyState">Start a quiz to see your progress here.</p>';
  renderTopicProgress();
  refreshStatus();
});

/* ---------- Results ---------- */
function showResults() {
  document.body.classList.remove("quiz-playing");
  const elapsed = Date.now() - startedAt;
  if (quizInfoCard) quizInfoCard.hidden = true;
  quizPlay.hidden = true;
  quizResult.hidden = false;

  const total = quizQuestions.length;
  const pct = total ? Math.round((score / total) * 100) : 0;
  finalScoreText.textContent = `You scored ${score} / ${total} (${pct}%)`;
  // Score is shown by the ring — no separate fill bar needed
  elapsedText.textContent = `Finished in ${formatDuration(elapsed)}. Timing is just for you — the leaderboard ranks on score.`;

  // ---- Score ring ----
  // Circumference of r=50 circle: 2π×50 ≈ 314.16
  const CIRCUMFERENCE = 314;
  const offset = CIRCUMFERENCE * (1 - pct / 100);
  // Small delay so the CSS transition fires after the card becomes visible
  setTimeout(() => {
    ringValue.style.strokeDashoffset = String(offset);
  }, 60);
  ringPct.textContent = `${pct}%`;
  ringFraction.textContent = `${score} / ${total}`;

  // Colour band: green ≥ 70%, red < 40%, orange in between
  scoreRingEl.classList.remove("band-high", "band-low");
  if (pct >= 70) scoreRingEl.classList.add("band-high");
  else if (pct < 40) scoreRingEl.classList.add("band-low");

  // ---- Grade message ----
  let grade;
  if (pct === 100)       grade = "🏆 Perfect score — outstanding!";
  else if (pct >= 90)    grade = "🌟 Excellent work!";
  else if (pct >= 70)    grade = "👍 Great job — keep it up!";
  else if (pct >= 50)    grade = "📚 Good effort — review the ones you missed.";
  else if (pct >= 30)    grade = "💪 Keep practising — you'll get there!";
  else                   grade = "🔁 Don't give up — try again!";
  gradeMsg.textContent = grade;

  playFinishSound();
  saveScoreToLeaderboard(score, total, pct);

  const missed = userAnswers.filter((a) => a.chosenIndex !== a.correctIndex).length;
  wrongOnlyToggle.checked = false;
  wrongOnlyToggle.disabled = missed === 0;
  wrongOnlyLabel.textContent =
    missed === 0
      ? "Only the ones I missed (none)"
      : missed === 1
        ? "Only the one I missed"
        : `Only the ${missed} I missed`;

  renderReview();
}

/* Numbering stays with the attempt, so filtering down to the misses still
   shows "3." and "7." rather than renumbering them 1 and 2. */
function renderReview() {
  const wrongOnly = wrongOnlyToggle.checked;
  reviewList.innerHTML = "";
  let shown = 0;

  userAnswers.forEach((a, idx) => {
    const isCorrect = a.chosenIndex === a.correctIndex;
    if (wrongOnly && isCorrect) return;
    shown++;

    const item = document.createElement("div");
    item.className = "review-item";
    item.innerHTML = `
      <p class="review-question">${idx + 1}. ${escapeHtml(cleanText(a.question))}
        <span class="review-tag ${isCorrect ? "review-correct" : "review-incorrect"}">${isCorrect ? "Correct" : "Missed"}</span>
      </p>
      <p class="review-answer">Your answer: <strong>${escapeHtml(a.options[a.chosenIndex] ?? "—")}</strong></p>
      ${!isCorrect ? `<p class="review-answer">Correct answer: <strong>${escapeHtml(a.options[a.correctIndex] ?? "—")}</strong></p>` : ""}
      ${cleanText(a.explanation) ? `<p class="mcq-explanation">${escapeHtml(cleanText(a.explanation))}</p>` : ""}
      <div class="review-share-row">
        <button type="button" class="btn-mcq-share btn-mcq-share-sm" data-review-idx="${idx}" aria-label="Share this question">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
          Share
        </button>
      </div>
    `;
    reviewList.appendChild(item);
  });

  reviewEmpty.hidden = shown > 0;
}

wrongOnlyToggle.addEventListener("change", renderReview);

retryQuizBtn.addEventListener("click", () => {
  quizResult.hidden = true;
  quizStart.hidden = false;
  // Reset rail to idle state
  mcqhubBarActions.hidden = true;
  mcqRailFooter.hidden = true;
  if (railProgressFill) railProgressFill.style.width = "0%";
  if (railProgressText) railProgressText.textContent = "";
  if (railTitle) railTitle.textContent = "Topic Progress";
  mcqRailList.hidden = true;
  mcqRailList.innerHTML = '<p class="rail-empty" id="railEmptyState">Start a quiz to see your progress here.</p>';
  renderTopicProgress();
  refreshStatus();
});

function getTimeBuckets() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const day = `day_${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  const month = `month_${d.getFullYear()}-${pad(d.getMonth()+1)}`;
  
  // ISO Week
  const d1 = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = d1.getUTCDay() || 7;
  d1.setUTCDate(d1.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d1.getUTCFullYear(),0,1));
  const weekNo = Math.ceil((((d1 - yearStart) / 86400000) + 1)/7);
  const week = `week_${d1.getUTCFullYear()}-W${pad(weekNo)}`;

  return { day, week, month, all: "all_time" };
}

/* ---------- Save score to the leaderboard ----------
   One document per signed-in user (doc id = uid). We track cumulative
   POINTS (1 point = 1 correct answer) inside time buckets:
   Daily, Weekly, Monthly, All-time.
------------------------------------------------------------------ */
function saveScoreToLeaderboard(rawScore, total, pct) {
  const user = auth.currentUser;
  if (!user) {
    leaderboardStatus.innerHTML = `Log in (top-right 👤) to save this score to the <a href="leaderboard.html">Leaderboard</a>.`;
    return;
  }

  const cls = activeClass;
  const category = activeCategory;
  const scoreRef = db.collection("scores").doc(user.uid);

  db.runTransaction((tx) => {
    return tx.get(scoreRef).then((doc) => {
      const prev = doc.exists ? doc.data() : {};
      const buckets = getTimeBuckets();
      const points = prev.points || {};

      // Initialize groups if missing
      if (!points["All"]) points["All"] = {};
      if (cls !== "All" && !points[cls]) points[cls] = {};

      // 1. Add points to "All classes" (Overall)
      points["All"][buckets.day] = (points["All"][buckets.day] || 0) + rawScore;
      points["All"][buckets.week] = (points["All"][buckets.week] || 0) + rawScore;
      points["All"][buckets.month] = (points["All"][buckets.month] || 0) + rawScore;
      points["All"][buckets.all] = (points["All"][buckets.all] || 0) + rawScore;

      // 2. Add points to specific Class board (if not mixed)
      if (cls !== "All") {
        points[cls][buckets.day] = (points[cls][buckets.day] || 0) + rawScore;
        points[cls][buckets.week] = (points[cls][buckets.week] || 0) + rawScore;
        points[cls][buckets.month] = (points[cls][buckets.month] || 0) + rawScore;
        points[cls][buckets.all] = (points[cls][buckets.all] || 0) + rawScore;
      }

      // 3. Per-topic completion — only meaningful when a specific class
      // AND category were picked. "All categories" mixes topics together
      // in one attempt, so there's nothing single to mark complete.
      const topics = prev.topics || {};
      if (cls !== "All" && category !== "All") {
        const key = topicKey(cls, category);
        const existing = topics[key] || { attempts: 0, bestPercentage: 0 };
        topics[key] = {
          category,
          classLevel: cls,
          attempts: existing.attempts + 1,
          bestPercentage: Math.max(existing.bestPercentage, pct),
          lastPercentage: pct,
          lastAttemptAt: firebase.firestore.FieldValue.serverTimestamp(),
        };
      }

      const attempts = (prev.attempts || 0) + 1;

      tx.set(scoreRef, {
        name: user.displayName || user.email.split("@")[0],
        email: user.email,
        attempts: attempts,
        points: points,
        topics: topics,
        lastCategory: category === "All" ? "" : category,
        lastClass: cls === "All" ? "" : cls,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
      }, { merge: true }); // Merge keeps backward compatibility with old data fields just in case

      return { earned: rawScore, newTotal: points["All"][buckets.all] };
    });
  })
    .then(({ earned, newTotal }) => {
      leaderboardStatus.innerHTML = `Saved! You earned <strong>${earned} points</strong>. All-time total: ${newTotal}. Check the <a href="leaderboard.html">Leaderboard</a>.`;
    })
    .catch((err) => {
      leaderboardStatus.textContent = `Could not save score (${err.message}).`;
    });
}

/* ---------- Utilities ---------- */
/* Shuffles in place and hands the array back, so it can be used inline. */
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function formatDuration(ms) {
  const seconds = Math.max(0, Math.round(ms / 1000));
  const mins = Math.floor(seconds / 60);
  const rest = seconds % 60;
  if (!mins) return `${rest} second${rest === 1 ? "" : "s"}`;
  if (!rest) return `${mins} minute${mins === 1 ? "" : "s"}`;
  return `${mins} minute${mins === 1 ? "" : "s"} ${rest} second${rest === 1 ? "" : "s"}`;
}

function cleanText(str) {
  return String(str || "").replace(/\s*\[cite:\s*[^\]]*\]/gi, "").trim();
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

/* ============================================================
   MCQ Question Share Modal
   ============================================================ */

const mcqShareModal         = document.getElementById("mcqShareModal");
const mcqSharePreview       = document.getElementById("mcqSharePreview");
const mcqShareImagePreview  = document.getElementById("mcqShareImagePreview");
const mcqShareStatus        = document.getElementById("mcqShareStatus");
const mcqShareClose         = document.getElementById("mcqShareModalClose");
let activeShareImageUrl     = null;
let activeShareBlob         = null;

function setShareStatus(message, isError = false) {
  if (!mcqShareStatus) return;
  if (!message) {
    mcqShareStatus.hidden = true;
    mcqShareStatus.textContent = "";
    mcqShareStatus.classList.remove("is-error");
    return;
  }
  mcqShareStatus.textContent = message;
  mcqShareStatus.classList.toggle("is-error", isError);
  mcqShareStatus.hidden = false;
}

function revokeShareImageUrl() {
  if (activeShareImageUrl) {
    URL.revokeObjectURL(activeShareImageUrl);
    activeShareImageUrl = null;
  }
  activeShareBlob = null;
}

function roundedRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapCanvasText(ctx, text, maxWidth) {
  const paragraphs = String(text || "").split(/\r?\n/);
  const lines = [];
  paragraphs.forEach((para) => {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (!words.length) return;
    let current = "";
    words.forEach((word) => {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        if (ctx.measureText(word).width <= maxWidth) {
          current = word;
        } else {
          // Break unusually long tokens cleanly
          let chunk = "";
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        }
      }
    });
    if (current) lines.push(current);
  });
  return lines.length ? lines : [""];
}

function renderMcqShareCardBlob(q) {
  return new Promise((resolve, reject) => {
    const W = 820;
    const SCALE = 2;
    const PAD = 38;
    const CARD_X = 24;
    const CARD_Y = 24;
    const CARD_W = W - CARD_X * 2;
    const INNER_X = CARD_X + PAD;
    const INNER_W = CARD_W - PAD * 2;

    const measureCanvas = document.createElement("canvas");
    const mctx = measureCanvas.getContext("2d");
    if (!mctx) {
      reject(new Error("Canvas not supported"));
      return;
    }

    const labels = ["A", "B", "C", "D"];
    const qTitle = cleanText(q.question);
    const cleanedExp = cleanText(q.explanation);
    const options = (q.options || []).map((o) => cleanText(o));

    // Measure question text
    mctx.font = '700 25px Georgia, "Times New Roman", serif';
    const qLines = wrapCanvasText(mctx, qTitle, INNER_W);
    const qLineH = 34;

    // Measure top pills (Class + Subject) and wrap across rows if needed
    const pillItems = [];
    if (q.classLevel) pillItems.push({ label: `Class ${q.classLevel}`, bg: "#fef3c7", fg: "#92400e" });
    const subjLabel = cleanText(q.subject || normalizeSubject(q));
    if (subjLabel) pillItems.push({ label: subjLabel, bg: "#e0f2fe", fg: "#0369a1" });

    mctx.font = '600 12.5px Inter, "Segoe UI", Arial, sans-serif';
    const placedPills = [];
    let pillCursorX = 0;
    let pillRow = 0;
    pillItems.forEach((p) => {
      const pw = Math.min(INNER_W, mctx.measureText(p.label).width + 22);
      if (pillCursorX > 0 && pillCursorX + pw > INNER_W) {
        pillCursorX = 0;
        pillRow++;
      }
      placedPills.push({ ...p, rx: pillCursorX, row: pillRow, w: pw });
      pillCursorX += pw + 8;
    });
    const PILLS_H = pillItems.length ? (pillRow + 1) * 32 + 4 : 0;

    // Measure dedicated Topic and Subtopic lines (never dropped even when long)
    const catName = cleanText(q.category);
    const subName = cleanText(q.subtopic);
    const metaLines = [];
    mctx.font = '600 14px Inter, "Segoe UI", Arial, sans-serif';
    if (catName) {
      wrapCanvasText(mctx, `Topic: ${catName}`, INNER_W).forEach((l) => metaLines.push({ text: l, isSub: false }));
    }
    if (subName) {
      wrapCanvasText(mctx, `Subtopic: ${subName}`, INNER_W).forEach((l) => metaLines.push({ text: l, isSub: true }));
    }
    const META_LINE_H = 20;
    const META_BLOCK_H = metaLines.length ? metaLines.length * META_LINE_H + 12 : 0;

    // Measure option blocks
    mctx.font = '600 18px Inter, "Segoe UI", Arial, sans-serif';
    const OPT_TEXT_W = INNER_W - 110;
    const OPT_LINE_H = 25;
    const optionLayouts = options.map((opt) => {
      const lines = wrapCanvasText(mctx, opt, OPT_TEXT_W);
      const boxH = Math.max(54, lines.length * OPT_LINE_H + 24);
      return { lines, boxH };
    });

    // Measure explanation block
    let expLines = [];
    const EXP_LINE_H = 23;
    let expBoxH = 0;
    if (cleanedExp) {
      mctx.font = '500 16px Inter, "Segoe UI", Arial, sans-serif';
      expLines = wrapCanvasText(mctx, cleanedExp, INNER_W - 38);
      expBoxH = expLines.length * EXP_LINE_H + 28;
    }

    const HEADER_H = 44;
    const Q_BLOCK_H = qLines.length * qLineH + 22;
    const OPTS_H = optionLayouts.reduce((sum, item) => sum + item.boxH + 12, 0);
    const EXP_SECTION_H = cleanedExp ? expBoxH + 18 : 0;
    const FOOTER_H = 54;

    const CARD_H = PAD + HEADER_H + PILLS_H + META_BLOCK_H + Q_BLOCK_H + OPTS_H + EXP_SECTION_H + FOOTER_H;
    const H = CARD_H + CARD_Y * 2;

    const canvas = document.createElement("canvas");
    canvas.width = W * SCALE;
    canvas.height = H * SCALE;
    const ctx = canvas.getContext("2d");
    ctx.scale(SCALE, SCALE);

    // Outer subtle slate backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, "#eef2ff");
    bgGrad.addColorStop(1, "#fff7ed");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Main white card with soft border
    ctx.save();
    ctx.shadowColor = "rgba(15, 23, 42, 0.12)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    roundedRectPath(ctx, CARD_X, CARD_Y, CARD_W, CARD_H, 20);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.restore();

    roundedRectPath(ctx, CARD_X, CARD_Y, CARD_W, CARD_H, 20);
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Top accent strip clipped inside card
    ctx.save();
    roundedRectPath(ctx, CARD_X, CARD_Y, CARD_W, CARD_H, 20);
    ctx.clip();
    const accentGrad = ctx.createLinearGradient(CARD_X, 0, CARD_X + CARD_W, 0);
    accentGrad.addColorStop(0, "#ea580c");
    accentGrad.addColorStop(1, "#f59e0b");
    ctx.fillStyle = accentGrad;
    ctx.fillRect(CARD_X, CARD_Y, CARD_W, 6);
    ctx.restore();

    let y = CARD_Y + PAD;

    // Header row: Brand on left, MCQ Hub pill on right
    ctx.font = '700 16px Inter, "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = "#0f172a";
    ctx.textBaseline = "middle";
    ctx.fillText("B. Prasad Shah", INNER_X, y + 14);
    const brandW = ctx.measureText("B. Prasad Shah").width;
    ctx.font = '500 15px Inter, "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = "#64748b";
    ctx.fillText(" · MCQ Hub", INNER_X + brandW + 2, y + 14);

    // Right pill
    const pillLabel = "PRACTICE QUESTION";
    ctx.font = '700 12px Inter, "Segoe UI", Arial, sans-serif';
    const pillW = ctx.measureText(pillLabel).width + 24;
    roundedRectPath(ctx, INNER_X + INNER_W - pillW, y + 1, pillW, 26, 13);
    ctx.fillStyle = "rgba(234, 88, 12, 0.1)";
    ctx.fill();
    ctx.fillStyle = "#c2410c";
    ctx.fillText(pillLabel, INNER_X + INNER_W - pillW + 12, y + 14);
    y += HEADER_H;

    // Class + Subject pills row
    if (placedPills.length) {
      ctx.font = '600 12.5px Inter, "Segoe UI", Arial, sans-serif';
      ctx.textBaseline = "middle";
      placedPills.forEach((p) => {
        const py = y + p.row * 32;
        roundedRectPath(ctx, INNER_X + p.rx, py, p.w, 24, 12);
        ctx.fillStyle = p.bg;
        ctx.fill();
        ctx.fillStyle = p.fg;
        ctx.fillText(p.label, INNER_X + p.rx + 11, py + 12);
      });
      y += PILLS_H;
    }

    // Topic & Subtopic wrapped lines
    if (metaLines.length) {
      ctx.font = '600 14px Inter, "Segoe UI", Arial, sans-serif';
      ctx.textBaseline = "top";
      metaLines.forEach((ml, mi) => {
        ctx.fillStyle = ml.isSub ? "#475569" : "#c2410c";
        ctx.fillText(ml.text, INNER_X, y + mi * META_LINE_H);
      });
      y += META_BLOCK_H;
    }

    // Question title
    ctx.font = '700 25px Georgia, "Times New Roman", serif';
    ctx.fillStyle = "#0f172a";
    ctx.textBaseline = "top";
    qLines.forEach((line, li) => {
      ctx.fillText(line, INNER_X, y + li * qLineH);
    });
    y += Q_BLOCK_H;

    // Options list
    optionLayouts.forEach((layout, i) => {
      const isCorrect = i === Number(q.correctIndex);
      roundedRectPath(ctx, INNER_X, y, INNER_W, layout.boxH, 12);
      ctx.fillStyle = isCorrect ? "#ecfdf5" : "#f8fafc";
      ctx.fill();
      ctx.strokeStyle = isCorrect ? "#10b981" : "#e2e8f0";
      ctx.lineWidth = isCorrect ? 2 : 1.25;
      ctx.stroke();

      // Letter pill (A-D)
      const badgeSize = 30;
      const badgeX = INNER_X + 14;
      const badgeY = y + (layout.boxH - badgeSize) / 2;
      roundedRectPath(ctx, badgeX, badgeY, badgeSize, badgeSize, 8);
      ctx.fillStyle = isCorrect ? "#10b981" : "#e2e8f0";
      ctx.fill();

      ctx.font = '700 14px Inter, "Segoe UI", Arial, sans-serif';
      ctx.fillStyle = isCorrect ? "#ffffff" : "#475569";
      ctx.textBaseline = "middle";
      const lbl = labels[i] || String(i + 1);
      const lblW = ctx.measureText(lbl).width;
      ctx.fillText(lbl, badgeX + (badgeSize - lblW) / 2, badgeY + badgeSize / 2 + 0.5);

      // Option text
      ctx.font = `${isCorrect ? "700" : "500"} 18px Inter, "Segoe UI", Arial, sans-serif`;
      ctx.fillStyle = isCorrect ? "#065f46" : "#1e293b";
      ctx.textBaseline = "top";
      const textStartY = y + (layout.boxH - layout.lines.length * OPT_LINE_H) / 2 + 2;
      layout.lines.forEach((line, li) => {
        ctx.fillText(line, INNER_X + 58, textStartY + li * OPT_LINE_H);
      });

      // Green checkmark on correct option
      if (isCorrect) {
        const cx = INNER_X + INNER_W - 26;
        const cy = y + layout.boxH / 2;
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy + 1);
        ctx.lineTo(cx - 2, cy + 7);
        ctx.lineTo(cx + 9, cy - 6);
        ctx.strokeStyle = "#059669";
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.stroke();
      }

      y += layout.boxH + 12;
    });

    // Explanation block
    if (cleanedExp) {
      y += 4;
      roundedRectPath(ctx, INNER_X, y, INNER_W, expBoxH, 10);
      ctx.fillStyle = "#f8fafc";
      ctx.fill();
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Orange left accent bar
      roundedRectPath(ctx, INNER_X, y, 4, expBoxH, 2);
      ctx.fillStyle = "#ea580c";
      ctx.fill();

      ctx.font = '500 16px Inter, "Segoe UI", Arial, sans-serif';
      ctx.fillStyle = "#334155";
      ctx.textBaseline = "top";
      expLines.forEach((line, li) => {
        ctx.fillText(line, INNER_X + 18, y + 14 + li * EXP_LINE_H);
      });
      y += expBoxH + 14;
    }

    // Footer divider & URL watermark
    y += 6;
    ctx.beginPath();
    ctx.moveTo(INNER_X, y);
    ctx.lineTo(INNER_X + INNER_W, y);
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = '600 14px Inter, "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = "#ea580c";
    ctx.textBaseline = "middle";
    ctx.fillText("Practice more: bholaprasadshah.com.np/mcq.html", INNER_X, y + 24);

    ctx.font = '500 13px Inter, "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = "#64748b";
    const rightTag = "Class 8, 9 & 10";
    const rW = ctx.measureText(rightTag).width;
    ctx.fillText(rightTag, INNER_X + INNER_W - rW, y + 24);

    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not encode PNG"));
    }, "image/png");
  });
}

// Format a full question block for sharing
function buildShareText(q) {
  const labels = ["A", "B", "C", "D"];
  const options = (q.options || []).map((opt, i) => {
    const marker = i === q.correctIndex ? "✅" : `${labels[i]})`;
    return `${marker} ${cleanText(opt)}`;
  }).join("\n");
  const headerParts = [];
  if (q.classLevel) headerParts.push(`Class ${q.classLevel}`);
  const subj = cleanText(q.subject || normalizeSubject(q));
  if (subj) headerParts.push(subj);
  const cat = cleanText(q.category);
  const sub = cleanText(q.subtopic);
  let text = "";
  if (headerParts.length) text += `📚 ${headerParts.join(" · ")}\n`;
  if (cat) text += `📌 Topic: ${cat}${sub ? ` › ${sub}` : ""}\n`;
  if (text) text += "\n";
  text += `📝 ${cleanText(q.question)}\n\n${options}`;
  const cleanedExp = cleanText(q.explanation);
  if (cleanedExp) text += `\n\n💡 ${cleanedExp}`;
  text += "\n\n🔗 Practice more at: https://bholaprasadshah.com.np/mcq.html";
  return text;
}

async function copyImageBlobToClipboard(blob) {
  if (!blob || !navigator.clipboard || typeof ClipboardItem === "undefined") {
    throw new Error("Clipboard image copy is not supported in this browser.");
  }
  await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
}

function triggerPngDownload(url) {
  if (!url) return;
  const a = document.createElement("a");
  a.href = url;
  a.download = "bholaprasadshah-mcq.png";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function openMcqShareModal(q) {
  if (!mcqShareModal) return;
  const text = buildShareText(q);
  const encoded = encodeURIComponent(text);
  const siteUrl = encodeURIComponent("https://bholaprasadshah.com.np/mcq.html");

  revokeShareImageUrl();
  setShareStatus("");

  if (mcqSharePreview) {
    mcqSharePreview.textContent = text.length > 220 ? text.slice(0, 220) + "…" : text;
    mcqSharePreview.hidden = true;
  }
  if (mcqShareImagePreview) {
    mcqShareImagePreview.hidden = true;
    mcqShareImagePreview.removeAttribute("src");
  }

  // Build share URLs
  const wa = document.getElementById("mcqShareWhatsApp");
  const fb = document.getElementById("mcqShareFacebook");
  const tg = document.getElementById("mcqShareTelegram");
  const tw = document.getElementById("mcqShareTwitter");
  const cp = document.getElementById("mcqShareCopy");
  const shareImgBtn = document.getElementById("mcqShareNativeImage");
  const copyImgBtn  = document.getElementById("mcqShareCopyImage");
  const dlImgLink   = document.getElementById("mcqShareDownloadImage");

  if (wa) wa.href = `https://wa.me/?text=${encoded}`;
  if (fb) fb.href = `https://www.facebook.com/sharer/sharer.php?u=${siteUrl}&quote=${encoded}`;
  if (tg) tg.href = `https://t.me/share/url?url=${siteUrl}&text=${encoded}`;
  if (tw) tw.href = `https://twitter.com/intent/tweet?text=${encoded}`;

  if (dlImgLink) {
    dlImgLink.href = "#";
    dlImgLink.onclick = (e) => {
      if (!activeShareImageUrl) {
        e.preventDefault();
        setShareStatus("Still rendering image, please wait a moment…");
      }
    };
  }

  if (copyImgBtn) {
    copyImgBtn.onclick = async () => {
      if (!activeShareBlob) {
        setShareStatus("Image is still rendering…");
        return;
      }
      try {
        await copyImageBlobToClipboard(activeShareBlob);
        setShareStatus("Image copied! Paste (Ctrl+V) into WhatsApp, Facebook, or anywhere.");
      } catch (err) {
        triggerPngDownload(activeShareImageUrl);
        setShareStatus("Browser blocked clipboard images — downloaded PNG instead.");
      }
    };
  }

  if (shareImgBtn) {
    shareImgBtn.onclick = async () => {
      if (!activeShareBlob) {
        setShareStatus("Image is still rendering…");
        return;
      }
      const file = new File([activeShareBlob], "bholaprasadshah-mcq.png", { type: "image/png" });
      if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
        try {
          await navigator.share({
            files: [file],
            title: "MCQ Practice Question — B. Prasad Shah",
            text: "Practice more at https://bholaprasadshah.com.np/mcq.html",
          });
          setShareStatus("Image shared!");
          return;
        } catch (err) {
          if (err && err.name === "AbortError") return;
          // Fall through to copy/download fallback when OS/browser rejects file share
        }
      }
      try {
        await copyImageBlobToClipboard(activeShareBlob);
        setShareStatus("Direct app share unavailable on this browser — copied PNG image! Paste (Ctrl+V) to share.");
      } catch (_) {
        triggerPngDownload(activeShareImageUrl);
        setShareStatus("Downloaded PNG image so you can attach and share it anywhere!");
      }
    };
  }

  if (cp) {
    cp.onclick = () => {
      navigator.clipboard.writeText(text).then(() => {
        setShareStatus("Question text copied to clipboard!");
        cp.textContent = "Copied!";
        setTimeout(() => { cp.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg> Copy text`; }, 1800);
      }).catch(() => {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        setShareStatus("Question text copied to clipboard!");
        cp.textContent = "Copied!";
        setTimeout(() => { cp.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg> Copy text`; }, 1800);
      });
    };
  }

  mcqShareModal.hidden = false;
  document.body.classList.add("mcq-share-modal-open");
  if (mcqShareClose) mcqShareClose.focus();

  // Render crisp PNG question card asynchronously
  renderMcqShareCardBlob(q)
    .then((blob) => {
      if (mcqShareModal.hidden) return;
      activeShareBlob = blob;
      activeShareImageUrl = URL.createObjectURL(blob);
      if (mcqShareImagePreview) {
        mcqShareImagePreview.src = activeShareImageUrl;
        mcqShareImagePreview.hidden = false;
      }
      if (dlImgLink) {
        dlImgLink.href = activeShareImageUrl;
      }
    })
    .catch((err) => {
      console.warn("Could not generate share card image:", err);
      if (mcqSharePreview) mcqSharePreview.hidden = false;
      setShareStatus("Image preview unavailable — text sharing ready.", true);
    });
}

function closeMcqShareModal() {
  if (!mcqShareModal) return;
  mcqShareModal.hidden = true;
  document.body.classList.remove("mcq-share-modal-open");
  revokeShareImageUrl();
  setShareStatus("");
}

// Close handlers
if (mcqShareClose) mcqShareClose.addEventListener("click", closeMcqShareModal);
if (mcqShareModal) {
  mcqShareModal.addEventListener("click", (e) => {
    if (e.target === mcqShareModal) closeMcqShareModal();
  });
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && mcqShareModal && !mcqShareModal.hidden) closeMcqShareModal();
});

// Wire up the in-quiz share button
const mcqShareBtn = document.getElementById("mcqShareBtn");
if (mcqShareBtn) {
  mcqShareBtn.addEventListener("click", () => {
    const q = quizQuestions[currentIndex];
    if (q) openMcqShareModal(q);
  });
}

// Wire up review-list share buttons (event delegation)
if (reviewList) {
  reviewList.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-review-idx]");
    if (!btn) return;
    const idx = Number(btn.dataset.reviewIdx);
    const a = userAnswers[idx];
    if (!a) return;
    // Build a q-shaped object for the share formatter
    openMcqShareModal({
      question:     a.question,
      options:      a.options,
      correctIndex: a.correctIndex,
      explanation:  a.explanation,
      classLevel:   a.classLevel,
      subject:      a.subject,
      category:     a.category,
      subtopic:     a.subtopic,
    });
  });
}
