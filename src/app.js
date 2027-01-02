import { EXAM } from "./data/exams.js";
import * as store from "./lib/store.js";
import { getQuestions } from "./lib/questions.js";
import { startPractice, stopPractice, DRILL_SIZE } from "./practice.js";

const app = document.getElementById("app");
const pct = (x) => `${Math.round(x * 100)}%`;

window.addEventListener("hashchange", render);

function render() {
  const [path, query] = location.hash.slice(1).split("?");
  stopPractice();
  if (path === "/practice") {
    startPractice(app, EXAM, new URLSearchParams(query));
  } else {
    app.innerHTML = dashboard(EXAM);
    bindDashboard(EXAM);
  }
  window.scrollTo(0, 0);
}

function dashboard(exam) {
  const sessions = store.getSessions(exam.code);
  const mastery = store.masteryByDomain(exam, sessions);

  return `
  <div class="dash">
  <header class="topbar">
    <a class="wordmark" href="#/">Drillbook</a>
  </header>

  <main class="page">
    <section class="hero" aria-labelledby="exam-title">
      <p class="eyebrow mono">${exam.code}</p>
      <h1 id="exam-title">${exam.name}</h1>
      <p class="spec mono">${exam.questions} questions · ${exam.minutes} min · pass ${exam.passScore}/1000</p>

      ${blueprint(mastery)}

      <div class="actions">
        <a class="btn btn-primary" href="#/practice?mode=drill">Start a ${DRILL_SIZE}-question drill</a>
        <a class="btn btn-secondary" href="#/practice?mode=mock">Take a mock exam</a>
      </div>
      <p class="bank" id="bank" aria-live="polite">Checking the question bank…</p>
    </section>

    ${
      sessions.length
        ? `<section class="recent">
            <h2>Recent sessions</h2>
            ${sessionList(exam, sessions)}
            <button class="link" id="clear-data">Clear history</button>
          </section>`
        : ""
    }
  </main>
  </div>`;
}

function blueprint(mastery) {
  const cols = mastery.map((d) => `${d.weight}fr`).join(" ");
  return `
  <ol class="blueprint" style="--cols:${cols}" aria-label="Exam domains">
    ${mastery
      .map((d) => {
        const measured = d.accuracy !== null;
        const detail = measured ? `${pct(d.accuracy)} correct, ${d.correct} of ${d.total}` : "not practiced yet";
        return `
        <li class="block">
          <a href="#/practice?mode=domain&domain=${d.id}" style="--level:${measured ? d.accuracy : 0}"
             aria-label="${d.name}, ${d.weight}% of the exam, ${detail}. Drill this domain.">
            <span class="fill"></span>
          </a>
          <div class="block-label">
            <span class="name">${d.short}</span>
            <span class="weight mono">${d.weight}% · ${measured ? pct(d.accuracy) : "—"}</span>
          </div>
        </li>`;
      })
      .join("")}
  </ol>`;
}

function sessionList(exam, sessions) {
  const fmt = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
  const modeName = (s) =>
    s.mode === "mock"
      ? "Mock exam"
      : s.mode === "domain"
        ? exam.domains.find((d) => d.id === s.domainId)?.short ?? "Domain drill"
        : "Mixed drill";
  return `
  <ul class="sessions">
    ${sessions
      .slice(0, 5)
      .map((s) => {
        const t = store.sessionTotals(s);
        return `
        <li>
          <span class="mono muted">${fmt.format(new Date(s.startedAt))}</span>
          <span>${modeName(s)}</span>
          <span class="mono">${t.correct}/${t.total}</span>
        </li>`;
      })
      .join("")}
  </ul>`;
}

function bindDashboard(exam) {
  document.getElementById("clear-data")?.addEventListener("click", () => {
    if (confirm("Delete your practice history from this browser?")) {
      store.clearSessions(exam.code);
      render();
    }
  });

  const bank = document.getElementById("bank");
  getQuestions(exam).then(
    (list) => {
      if (!bank.isConnected) return;
      bank.textContent = list.length
        ? `${list.length} question${list.length === 1 ? "" : "s"} in the bank`
        : "The bank is empty. Add questions to src/data/questions.json.";
    },
    (err) => {
      if (!bank.isConnected) return;
      bank.textContent = err.message;
      bank.classList.add("is-error");
    },
  );
}

render();
