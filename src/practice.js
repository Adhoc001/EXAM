import * as store from "./lib/store.js";
import { getQuestions, pickQuestions, shuffle } from "./lib/questions.js";

export const DRILL_SIZE = 20;
const LETTERS = "ABCDEF";
const pct = (x) => `${Math.round(x * 100)}%`;

let timer = null;

/** Called on every route change so a running timer or key handler never leaks. */
export function stopPractice() {
  clearInterval(timer);
  timer = null;
  document.onkeydown = null;
}

export async function startPractice(root, exam, params) {
  const mode = ["drill", "mock", "domain"].includes(params.get("mode")) ? params.get("mode") : "drill";
  const domain = exam.domains.find((d) => d.id === params.get("domain"));
  if (mode === "domain" && !domain) return void (location.hash = "#/");

  root.innerHTML = shell(exam, titleFor(mode, domain), `<p class="empty">Loading questions…</p>`);
  let pool;
  try {
    pool = await getQuestions(exam);
  } catch (err) {
    root.innerHTML = shell(
      exam,
      titleFor(mode, domain),
      `<p class="empty">${escape(err.message)}</p>
       <a class="btn btn-secondary" href="#/">Back to dashboard</a>`,
    );
    return;
  }
  if (location.hash.split("?")[0] !== "#/practice") return; // user left while loading
  const mastery = store.masteryByDomain(exam, store.getSessions(exam.code));
  const wanted = mode === "mock" ? exam.questions : DRILL_SIZE;
  const picked = pickQuestions(pool, { mode, domainId: domain?.id, count: wanted, mastery });

  if (!picked.length) {
    root.innerHTML = shell(
      exam,
      titleFor(mode, domain),
      `<p class="empty">There are no ${domain ? `“${domain.short}”` : exam.code} questions in the bank yet. Add some to src/data/questions.json, then start again.</p>
       <a class="btn btn-secondary" href="#/">Back to dashboard</a>`,
    );
    return;
  }

  const s = {
    root,
    exam,
    mode,
    domain,
    title: titleFor(mode, domain),
    questions: picked.map((q) => ({ ...q, shown: shuffle(q.choices) })),
    picks: picked.map(() => []),
    checked: picked.map(() => false),
    index: 0,
    wanted,
    startedAt: Date.now(),
    deadline: null,
    done: false,
  };

  if (mode === "mock") {
    // Keep the real exam's pace if the bank has fewer questions than the real exam.
    const minutes = Math.ceil((exam.minutes * s.questions.length) / exam.questions);
    s.deadline = Date.now() + minutes * 60000;
    timer = setInterval(() => tick(s), 1000);
  }

  document.onkeydown = (e) => onKey(s, e);
  renderQuestion(s);
}

const titleFor = (mode, domain) =>
  mode === "mock" ? "Mock exam" : domain ? domain.short : "Mixed drill";

function shell(exam, title, body, extra = "") {
  return `
  <header class="topbar">
    <a class="wordmark" href="#/">Drillbook</a>
    <p class="session-title"><span class="mono">${exam.code}</span> · ${title}</p>
    <div class="session-tools">${extra}</div>
  </header>
  <main class="page practice">${body}</main>`;
}

/* ---------------- question screen ---------------- */

function renderQuestion(s) {
  const q = s.questions[s.index];
  const picks = s.picks[s.index];
  const checked = s.checked[s.index];
  const multi = q.answer.length > 1;
  const isMock = s.mode === "mock";
  const last = s.index === s.questions.length - 1;
  const domainName = s.exam.domains.find((d) => d.id === q.domainId)?.short;

  const tools = `
    ${isMock ? `<span class="timer mono" id="timer" role="timer" aria-live="off">${clock(s)}</span>` : ""}
    <button class="link" id="end">${isMock ? "Finish exam" : "End session"}</button>`;

  const short =
    s.index === 0 && s.questions.length < s.wanted
      ? `<p class="notice">The bank has ${s.questions.length} matching question${s.questions.length === 1 ? "" : "s"}, so this session is shorter than ${s.wanted}.</p>`
      : "";

  s.root.innerHTML = shell(
    s.exam,
    s.title,
    `
    ${progress(s)}
    ${short}
    <form class="question" id="q-form" novalidate>
      <p class="q-meta mono">Question ${s.index + 1} of ${s.questions.length}${isMock ? "" : ` · ${domainName}`}</p>
      <fieldset>
        <legend class="q-text">${escape(q.question)}</legend>
        ${multi ? `<p class="q-instruction">Choose ${q.answer.length}.</p>` : ""}
        <div class="choices">
          ${q.shown
            .map((c, i) => {
              const on = picks.includes(c.id);
              const state = checked
                ? q.answer.includes(c.id)
                  ? "is-correct"
                  : on
                    ? "is-wrong"
                    : ""
                : "";
              return `
            <label class="choice ${state}">
              <input type="${multi ? "checkbox" : "radio"}" name="choice" value="${c.id}" ${on ? "checked" : ""} ${checked ? "disabled" : ""} />
              <span class="key mono" aria-hidden="true">${LETTERS[i]}</span>
              <span class="choice-text">${escape(c.text)}</span>
              ${state === "is-correct" ? `<span class="verdict">Correct answer</span>` : state === "is-wrong" ? `<span class="verdict">Your answer</span>` : ""}
            </label>`;
            })
            .join("")}
        </div>
      </fieldset>

      ${checked ? feedback(q, picks) : ""}

      <div class="q-actions">
        ${isMock && s.index > 0 ? `<button type="button" class="btn btn-secondary" id="prev">Previous</button>` : ""}
        ${primaryButton(s, multi, picks, checked, last)}
      </div>
    </form>`,
    tools,
  );

  bindQuestion(s);
  if (checked) s.root.querySelector(".feedback")?.focus();
}

function primaryButton(s, multi, picks, checked, last) {
  if (s.mode === "mock") {
    return `<button type="submit" class="btn btn-primary" id="primary">${last ? "Finish exam" : "Next question"}</button>`;
  }
  if (!checked) {
    const need = s.questions[s.index].answer.length;
    const ready = multi ? picks.length === need : picks.length === 1;
    return `<button type="submit" class="btn btn-primary" id="primary" ${ready ? "" : "disabled"}>Check answer</button>`;
  }
  return `<button type="submit" class="btn btn-primary" id="primary">${last ? "See results" : "Next question"}</button>`;
}

function feedback(q, picks) {
  const right = isCorrect(q, picks);
  const letters = q.shown
    .map((c, i) => (q.answer.includes(c.id) ? LETTERS[i] : null))
    .filter(Boolean)
    .join(" and ");
  return `
  <div class="feedback ${right ? "is-right" : "is-wrong"}" tabindex="-1" role="status">
    <p class="feedback-title">${right ? "Correct" : `Incorrect. The answer is ${letters}.`}</p>
    <p>${escape(q.explanation ?? "")}</p>
  </div>`;
}

function progress(s) {
  return `
  <ol class="progress" aria-label="Progress">
    ${s.questions
      .map((q, i) => {
        let state = "";
        if (s.mode === "mock") state = s.picks[i].length ? "is-answered" : "";
        else if (s.checked[i]) state = isCorrect(q, s.picks[i]) ? "is-right" : "is-wrong";
        return `<li class="${state} ${i === s.index ? "is-current" : ""}"></li>`;
      })
      .join("")}
  </ol>`;
}

function bindQuestion(s) {
  const form = s.root.querySelector("#q-form");
  form.addEventListener("change", () => {
    s.picks[s.index] = [...form.querySelectorAll("input:checked")].map((i) => i.value);
    updatePrimary(s);
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    advance(s);
  });
  s.root.querySelector("#prev")?.addEventListener("click", () => {
    s.index--;
    renderQuestion(s);
  });
  s.root.querySelector("#end").addEventListener("click", () => endEarly(s));
}

function updatePrimary(s) {
  const btn = s.root.querySelector("#primary");
  if (s.mode === "mock" || s.checked[s.index]) return;
  const q = s.questions[s.index];
  btn.disabled = s.picks[s.index].length !== q.answer.length;
}

function advance(s) {
  const last = s.index === s.questions.length - 1;
  if (s.mode !== "mock" && !s.checked[s.index]) {
    if (s.picks[s.index].length !== s.questions[s.index].answer.length) return;
    s.checked[s.index] = true;
    return renderQuestion(s);
  }
  if (last) return finish(s);
  s.index++;
  renderQuestion(s);
  s.root.querySelector(".q-text")?.scrollIntoView({ block: "nearest" });
}

function onKey(s, e) {
  if (s.done || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.target.matches?.("button, a") && e.key === "Enter") return; // let focused buttons act normally
  const i = LETTERS.indexOf(e.key.toUpperCase());
  const inputs = s.root.querySelectorAll('input[name="choice"]');
  if (i >= 0 && i < inputs.length && e.key.length === 1) {
    const input = inputs[i];
    if (input.disabled) return;
    input.checked = input.type === "checkbox" ? !input.checked : true;
    input.dispatchEvent(new Event("change", { bubbles: true }));
    input.focus();
    e.preventDefault();
  } else if (e.key === "Enter") {
    e.preventDefault();
    const btn = s.root.querySelector("#primary");
    if (btn && !btn.disabled) advance(s);
  }
}

function endEarly(s) {
  if (s.mode === "mock") {
    const open = s.picks.filter((p) => !p.length).length;
    const msg = open
      ? `${open} question${open === 1 ? " is" : "s are"} unanswered and will count as wrong. Finish the exam?`
      : "Finish the exam and see your score?";
    if (confirm(msg)) finish(s);
    return;
  }
  if (!s.checked.some(Boolean)) {
    if (confirm("You haven't answered any questions. Leave without saving?")) location.hash = "#/";
    return;
  }
  if (confirm("End this session? Only the questions you've checked will be saved.")) finish(s);
}

/* ---------------- timer ---------------- */

function clock(s) {
  const left = Math.max(0, Math.round((s.deadline - Date.now()) / 1000));
  const m = Math.floor(left / 60);
  const sec = String(left % 60).padStart(2, "0");
  return `${m}:${sec}`;
}

function tick(s) {
  const el = document.getElementById("timer");
  if (el) {
    el.textContent = clock(s);
    el.classList.toggle("is-low", s.deadline - Date.now() < 5 * 60000);
  }
  if (Date.now() >= s.deadline) finish(s, { timedOut: true });
}

/* ---------------- results ---------------- */

function finish(s, { timedOut = false } = {}) {
  if (s.done) return;
  s.done = true;
  stopPractice();

  // Mock: every question counts. Drill: only the ones that were checked.
  const counted = s.questions
    .map((q, i) => ({ q, picks: s.picks[i], counted: s.mode === "mock" || s.checked[i] }))
    .filter((x) => x.counted);

  const results = {};
  for (const { q, picks } of counted) {
    results[q.domainId] ??= { correct: 0, total: 0 };
    results[q.domainId].total++;
    if (isCorrect(q, picks)) results[q.domainId].correct++;
  }

  store.addSession(
    {
      id: crypto.randomUUID(),
      examCode: s.exam.code,
      startedAt: new Date(s.startedAt).toISOString(),
      mode: s.mode,
      domainId: s.domain?.id,
      durationSec: Math.round((Date.now() - s.startedAt) / 1000),
      results,
    },
  );

  const correct = counted.filter((x) => isCorrect(x.q, x.picks)).length;
  const total = counted.length;
  const again = location.hash;

  s.root.innerHTML = shell(
    s.exam,
    s.title,
    `
    <section class="results">
      ${timedOut ? `<p class="notice">Time ran out. Unanswered questions count as wrong.</p>` : ""}
      <p class="eyebrow">Session saved</p>
      <h1>${correct} of ${total} correct</h1>
      <p class="spec mono">${pct(correct / total)} · ${Math.max(1, Math.round((Date.now() - s.startedAt) / 60000))} min</p>

      <h2 class="section-title">By domain</h2>
      <ul class="domain-results">
        ${s.exam.domains
          .filter((d) => results[d.id])
          .map((d) => {
            const r = results[d.id];
            return `
          <li>
            <span class="name">${d.short}</span>
            <span class="bar" aria-hidden="true"><span style="width:${(r.correct / r.total) * 100}%"></span></span>
            <span class="mono">${r.correct}/${r.total}</span>
          </li>`;
          })
          .join("")}
      </ul>

      <div class="actions">
        <a class="btn btn-primary" href="${again}" id="again">Practice again</a>
        <a class="btn btn-secondary" href="#/">Back to dashboard</a>
      </div>

      <h2 class="section-title">Review</h2>
      <ol class="review">
        ${counted.map(({ q, picks }) => reviewItem(q, picks)).join("")}
      </ol>
    </section>`,
  );

  // Same hash won't fire hashchange, so restart directly.
  s.root.querySelector("#again").addEventListener("click", (e) => {
    e.preventDefault();
    startPractice(s.root, s.exam, new URLSearchParams(again.split("?")[1]));
    window.scrollTo(0, 0);
  });
  window.scrollTo(0, 0);
}

function reviewItem(q, picks) {
  const right = isCorrect(q, picks);
  const label = (ids) =>
    ids.length
      ? ids.map((id) => escape(q.choices.find((c) => c.id === id)?.text ?? id)).join("<br>")
      : "<em>No answer</em>";
  return `
  <li class="${right ? "is-right" : "is-wrong"}">
    <details ${right ? "" : "open"}>
      <summary>
        <span class="mark mono">${right ? "Correct" : "Missed"}</span>
        <span>${escape(q.question)}</span>
      </summary>
      <dl>
        ${right ? "" : `<dt>Your answer</dt><dd>${label(picks)}</dd>`}
        <dt>Correct answer</dt><dd>${label(q.answer)}</dd>
        <dt>Why</dt><dd>${escape(q.explanation ?? "")}</dd>
      </dl>
    </details>
  </li>`;
}

/* ---------------- helpers ---------------- */

function isCorrect(q, picks) {
  return picks.length === q.answer.length && q.answer.every((a) => picks.includes(a));
}

// Question text will come from a manually edited bank, so never inject it as raw HTML.
function escape(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
