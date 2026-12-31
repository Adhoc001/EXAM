// Mock exam in the style of the exam-day testing screen: title bar with a countdown,
// "Question X of N", Flag for Review, Previous / Next, and a Review Screen at the end.
// No feedback until the exam ends, like the real thing.

const LETTERS = "ABCDEFGH";
const NUMBER_WORDS = ["ZERO", "ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX"];

let timer = null;
let unloadGuard = null;

/** Stops the countdown and the leave-page warning. Safe to call any time. */
export function stopExam() {
  clearInterval(timer);
  timer = null;
  if (unloadGuard) window.removeEventListener("beforeunload", unloadGuard);
  unloadGuard = null;
}

/**
 * Takes over the screen for a mock exam. `s` is the session from practice.js;
 * `onFinish(s, { timedOut })` scores and saves it.
 */
export function runExam(s, onFinish) {
  s.flags = s.questions.map(() => false);
  s.view = "question";
  s.reviewSet = null; // when set, Previous/Next step through only these question indexes
  s.seenReview = false;

  // Keep the real exam's pace if the bank has fewer questions than the real exam.
  const minutes = Math.ceil((s.exam.minutes * s.questions.length) / s.exam.questions);
  s.deadline = Date.now() + minutes * 60000;
  s.endExam = (opts = {}) => {
    stopExam();
    onFinish(s, opts);
  };

  timer = setInterval(() => tick(s), 1000);
  unloadGuard = (e) => {
    e.preventDefault();
    e.returnValue = "";
  };
  window.addEventListener("beforeunload", unloadGuard);
  document.onkeydown = (e) => onKey(s, e);
  draw(s);
}

/* ---------------- screens ---------------- */

function draw(s) {
  if (s.view === "review") drawReview(s);
  else drawQuestion(s);
  s.root.querySelector(".xm-body").scrollTop = 0;
}

function frame(s, sub, body, left, right) {
  return `
  <div class="xm">
    <header class="xm-top">
      <p class="xm-title">AWS Certified ${escape(s.exam.name)} (${s.exam.code}) <span class="xm-practice">Practice</span></p>
      <p class="xm-time">Time Remaining <span class="xm-clock" id="xm-timer" role="timer" aria-live="off">${clock(s)}</span></p>
    </header>
    <div class="xm-sub">${sub}</div>
    <main class="xm-body">${body}</main>
    <footer class="xm-foot">
      <div class="xm-foot-group">${left}</div>
      <div class="xm-foot-group">${right}</div>
    </footer>
  </div>`;
}

function drawQuestion(s) {
  const q = s.questions[s.index];
  const picks = s.picks[s.index];
  const need = q.answer.length;
  const multi = need > 1;
  const order = navOrder(s);
  const atStart = order.indexOf(s.index) <= 0;

  const sub = `
    <p class="xm-count">Question ${s.index + 1} of ${s.questions.length}</p>
    <label class="xm-flag">
      <input type="checkbox" id="xm-flag" ${s.flags[s.index] ? "checked" : ""} />
      <span class="xm-flag-icon" aria-hidden="true"></span>
      Flag for Review
    </label>`;

  const body = `
    <form class="xm-q" id="xm-form" novalidate>
      <fieldset>
        <legend class="xm-stem">
          ${escape(q.question)}
          ${multi ? `<span class="xm-select">(Select ${NUMBER_WORDS[need] ?? need}.)</span>` : ""}
        </legend>
        <div class="xm-choices">
          ${q.shown
            .map(
              (c, i) => `
            <label class="xm-choice">
              <input type="${multi ? "checkbox" : "radio"}" name="choice" value="${c.id}" ${picks.includes(c.id) ? "checked" : ""} />
              <span class="xm-letter">${LETTERS[i]}.</span>
              <span class="xm-choice-text">${escape(c.text)}</span>
            </label>`,
            )
            .join("")}
        </div>
      </fieldset>
    </form>`;

  const left = `<button type="button" class="xm-btn" id="xm-end">End Exam</button>`;
  const right = `
    ${s.seenReview ? `<button type="button" class="xm-btn" id="xm-review">Review Screen</button>` : ""}
    <button type="button" class="xm-btn" id="xm-prev" ${atStart ? "disabled" : ""}>Previous</button>
    <button type="button" class="xm-btn xm-btn-main" id="xm-next">Next</button>`;

  s.root.innerHTML = frame(s, sub, body, left, right);

  const form = s.root.querySelector("#xm-form");
  form.addEventListener("change", () => {
    s.picks[s.index] = [...form.querySelectorAll("input:checked")].map((i) => i.value);
  });
  form.addEventListener("submit", (e) => e.preventDefault());
  s.root.querySelector("#xm-flag").addEventListener("change", (e) => (s.flags[s.index] = e.target.checked));
  s.root.querySelector("#xm-prev").addEventListener("click", () => step(s, -1));
  s.root.querySelector("#xm-next").addEventListener("click", () => step(s, 1));
  s.root.querySelector("#xm-review")?.addEventListener("click", () => showReview(s));
  s.root.querySelector("#xm-end").addEventListener("click", () => confirmEnd(s));
}

function drawReview(s) {
  const incomplete = s.questions.map((_, i) => i).filter((i) => !s.picks[i].length);
  const flagged = s.questions.map((_, i) => i).filter((i) => s.flags[i]);

  const sub = `<p class="xm-count">Review Screen</p>`;
  const body = `
    <section class="xm-review">
      <h1 class="xm-review-title">Instructions</h1>
      <p>Below is a summary of your answers. You can review your questions in three different ways.</p>
      <p>Use the buttons at the bottom of the screen to review all questions, only incomplete questions, or only
        flagged questions. Or select a question number below to go straight to it.</p>
      <p class="xm-review-counts">
        <span><strong>${incomplete.length}</strong> Incomplete</span>
        <span><strong>${flagged.length}</strong> Flagged</span>
      </p>
      <ol class="xm-grid">
        ${s.questions
          .map((_, i) => {
            const isFlagged = s.flags[i];
            const isIncomplete = !s.picks[i].length;
            return `
          <li>
            <button type="button" class="xm-cell ${isFlagged ? "is-flagged" : ""} ${isIncomplete ? "is-incomplete" : ""}" data-i="${i}">
              <span class="xm-cell-flag" aria-hidden="true"></span>
              <span class="xm-cell-num">Question ${i + 1}</span>
              <span class="xm-cell-status">${[isIncomplete && "Incomplete", isFlagged && "Flagged"].filter(Boolean).join(", ")}</span>
            </button>
          </li>`;
          })
          .join("")}
      </ol>
    </section>`;

  const left = `<button type="button" class="xm-btn" id="xm-end">End Review</button>`;
  const right = `
    <button type="button" class="xm-btn" data-set="all">Review All</button>
    <button type="button" class="xm-btn" data-set="incomplete" ${incomplete.length ? "" : "disabled"}>Review Incomplete</button>
    <button type="button" class="xm-btn" data-set="flagged" ${flagged.length ? "" : "disabled"}>Review Flagged</button>`;

  s.root.innerHTML = frame(s, sub, body, left, right);

  s.root.querySelectorAll(".xm-cell").forEach((b) =>
    b.addEventListener("click", () => {
      s.reviewSet = null;
      goTo(s, Number(b.dataset.i));
    }),
  );
  const sets = { all: null, incomplete, flagged };
  s.root.querySelectorAll("[data-set]").forEach((b) =>
    b.addEventListener("click", () => {
      s.reviewSet = sets[b.dataset.set];
      goTo(s, (s.reviewSet ?? [0])[0]);
    }),
  );
  s.root.querySelector("#xm-end").addEventListener("click", () => confirmEnd(s));
}

/* ---------------- navigation ---------------- */

const navOrder = (s) => s.reviewSet ?? s.questions.map((_, i) => i);

function step(s, dir) {
  const order = navOrder(s);
  const next = order[order.indexOf(s.index) + dir];
  if (next === undefined) {
    if (dir > 0) showReview(s); // Next on the last question opens the Review Screen, as on exam day
    return;
  }
  goTo(s, next);
}

function goTo(s, i) {
  s.index = i;
  s.view = "question";
  draw(s);
}

function showReview(s) {
  s.view = "review";
  s.seenReview = true;
  s.reviewSet = null;
  draw(s);
}

function confirmEnd(s) {
  const open = s.picks.filter((p) => !p.length).length;
  const msg = open
    ? `You have ${open} incomplete question${open === 1 ? "" : "s"}. They will be scored as incorrect.\n\nEnd the exam now? You won't be able to change your answers.`
    : "End the exam now? You won't be able to change your answers.";
  if (confirm(msg)) s.endExam();
}

function onKey(s, e) {
  if (s.view !== "question" || e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return;
  const i = LETTERS.indexOf(e.key.toUpperCase());
  const inputs = s.root.querySelectorAll('input[name="choice"]');
  if (i < 0 || i >= inputs.length) return;
  const input = inputs[i];
  input.checked = input.type === "checkbox" ? !input.checked : true;
  input.dispatchEvent(new Event("change", { bubbles: true }));
  input.focus();
  e.preventDefault();
}

/* ---------------- timer ---------------- */

function clock(s) {
  const left = Math.max(0, Math.round((s.deadline - Date.now()) / 1000));
  const h = Math.floor(left / 3600);
  const m = String(Math.floor((left % 3600) / 60)).padStart(2, "0");
  const sec = String(left % 60).padStart(2, "0");
  return `${h}:${m}:${sec}`;
}

function tick(s) {
  const el = document.getElementById("xm-timer");
  if (el) {
    el.textContent = clock(s);
    el.classList.toggle("is-low", s.deadline - Date.now() < 5 * 60000);
  }
  if (Date.now() >= s.deadline) s.endExam({ timedOut: true });
}

function escape(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
