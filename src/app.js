import { EXAMS, examByCode } from "./data/exams.js";
import * as store from "./lib/store.js";
import { startPractice, stopPractice, DRILL_SIZE } from "./practice.js";

const app = document.getElementById("app");
const pct = (x) => `${Math.round(x * 100)}%`;

/* ---------- routing (hash based, so it works from a static server) ---------- */

window.addEventListener("hashchange", render);

function render() {
  const [path, query] = location.hash.slice(1).split("?");
  const exam = examByCode(store.getSelectedExam());
  stopPractice();
  if (path === "/practice") {
    startPractice(app, exam, new URLSearchParams(query));
  } else {
    app.innerHTML = dashboard(exam);
    bindDashboard(exam);
  }
  window.scrollTo(0, 0);
}

/* ---------- dashboard ---------- */

function dashboard(exam) {
  const sessions = store.getSessions(exam.code);
  const mastery = store.masteryByDomain(exam, sessions);
  const answered = mastery.reduce((n, d) => n + d.total, 0);
  const measured = mastery.filter((d) => d.accuracy !== null);
  const weighted =
    measured.length === mastery.length
      ? mastery.reduce((s, d) => s + d.accuracy * d.weight, 0) / 100
      : null;

  return `
  <header class="topbar">
    <a class="wordmark" href="#/">Drillbook</a>
    <label class="exam-picker">
      <span class="visually-hidden">Exam</span>
      <select id="exam-select">
        ${EXAMS.map(
          (e) =>
            `<option value="${e.code}" ${e.code === exam.code ? "selected" : ""}>${e.code} · ${e.name}</option>`,
        ).join("")}
      </select>
    </label>
  </header>

  <main class="page">
    <section class="hero" aria-labelledby="exam-title">
      <div class="hero-head">
        <div>
          <p class="eyebrow"><span class="mono">${exam.code}</span> · ${exam.level}</p>
          <h1 id="exam-title">${exam.name}</h1>
          <p class="spec mono">${exam.questions} questions · ${exam.minutes} min · pass ${exam.passScore}/1000</p>
        </div>
        ${countdown(exam)}
      </div>

      <div class="blueprint-head">
        <h2>Exam blueprint</h2>
        <p class="hint">Each block is sized by how much of the real exam it covers. The fill is your accuracy.</p>
      </div>
      ${blueprint(mastery)}

      <div class="actions">
        <a class="btn btn-primary" href="#/practice?mode=drill">
          Start a ${DRILL_SIZE}-question drill
          <small>Weighted toward your weakest domains</small>
        </a>
        <a class="btn btn-secondary" href="#/practice?mode=mock">
          Take a full mock exam
          <small>${exam.questions} questions, ${exam.minutes}-minute timer</small>
        </a>
      </div>
    </section>

    <section class="lower">
      <div class="panel">
        <div class="panel-head">
          <h2>Weakest first</h2>
          ${weighted !== null ? `<p class="mono stat">Weighted accuracy ${pct(weighted)}</p>` : ""}
        </div>
        ${answered ? weakList(mastery) : emptyWeak()}
      </div>

      <div class="panel">
        <div class="panel-head">
          <h2>Recent sessions</h2>
          ${sessions.length ? `<p class="mono stat">${answered} answered</p>` : ""}
        </div>
        ${sessions.length ? sessionList(exam, sessions) : emptySessions()}
      </div>
    </section>

    <footer class="foot">
      ${
        sessions.length
          ? `<button class="link" id="clear-data">Clear ${exam.code} history</button>`
          : `<button class="link" id="sample-data">Preview with sample progress</button>`
      }
    </footer>
  </main>`;
}

function countdown(exam) {
  const date = store.getExamDate(exam.code);
  let label = "No date set";
  if (date) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = Math.round((new Date(`${date}T00:00:00`) - today) / 86400000);
    label =
      days > 1 ? `${days} days to go` : days === 1 ? "Tomorrow" : days === 0 ? "Today" : "Date has passed";
  }
  return `
  <div class="countdown">
    <label for="exam-date">Exam date</label>
    <input type="date" id="exam-date" value="${date}" />
    <p class="countdown-label">${label}</p>
  </div>`;
}

function blueprint(mastery) {
  const cols = mastery.map((d) => `${d.weight}fr`).join(" ");
  return `
  <ol class="blueprint" style="--cols:${cols}">
    ${mastery
      .map((d) => {
        const measured = d.accuracy !== null;
        const state = !measured ? "is-empty" : d.accuracy >= 0.8 ? "is-high" : "";
        const detail = measured
          ? `${pct(d.accuracy)} correct, ${d.correct} of ${d.total}`
          : "Not practiced yet";
        return `
        <li class="block ${state}">
          <a href="#/practice?mode=domain&domain=${d.id}" style="--level:${measured ? d.accuracy : 0}" aria-label="${d.name}: ${d.weight}% of exam, ${detail}. Drill this domain.">
            <span class="fill"></span>
            <span class="score mono">${measured ? pct(d.accuracy) : "—"}</span>
          </a>
          <div class="block-label">
            <span class="weight mono">${d.weight}%</span>
            <span class="name">${d.name}</span>
          </div>
        </li>`;
      })
      .join("")}
  </ol>`;
}

function weakList(mastery) {
  const sorted = [...mastery].sort((a, b) => (a.accuracy ?? -1) - (b.accuracy ?? -1));
  return `
  <ul class="weak">
    ${sorted
      .map(
        (d) => `
      <li>
        <div>
          <p class="name">${d.name}</p>
          <p class="meta mono">${d.total ? `${d.correct}/${d.total} correct` : "Not practiced yet"} · ${d.weight}% of exam</p>
        </div>
        <span class="mono acc ${d.accuracy !== null && d.accuracy < 0.6 ? "is-low" : ""}">${d.accuracy !== null ? pct(d.accuracy) : "—"}</span>
        <a class="btn btn-small" href="#/practice?mode=domain&domain=${d.id}">Drill</a>
      </li>`,
      )
      .join("")}
  </ul>`;
}

function sessionList(exam, sessions) {
  const fmt = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
  const modeName = (s) =>
    s.mode === "mock"
      ? "Mock exam"
      : s.mode === "domain"
        ? exam.domains.find((d) => d.id === s.domainId)?.name ?? "Domain drill"
        : "Mixed drill";
  return `
  <ul class="sessions">
    ${sessions
      .slice(0, 6)
      .map((s) => {
        const t = store.sessionTotals(s);
        return `
        <li>
          <span class="mono date">${fmt.format(new Date(s.startedAt))}</span>
          <span class="name">${modeName(s)}</span>
          <span class="mono">${t.correct}/${t.total}</span>
          <span class="mono muted">${Math.round(s.durationSec / 60)} min</span>
        </li>`;
      })
      .join("")}
  </ul>`;
}

const emptyWeak = () => `
  <p class="empty">Answer a few questions and your domains will be ranked here from weakest to strongest.</p>`;

const emptySessions = () => `
  <p class="empty">No sessions yet. A ${DRILL_SIZE}-question drill takes about 20 minutes.</p>
  <a class="btn btn-small" href="#/practice?mode=drill">Start a drill</a>`;

function bindDashboard(exam) {
  document.getElementById("exam-select").addEventListener("change", (e) => {
    store.setSelectedExam(e.target.value);
    render();
  });
  document.getElementById("exam-date").addEventListener("change", (e) => {
    store.setExamDate(exam.code, e.target.value);
    render();
  });
  document.getElementById("sample-data")?.addEventListener("click", () => {
    store.addSessions(store.makeSampleSessions(exam));
    render();
  });
  document.getElementById("clear-data")?.addEventListener("click", () => {
    if (confirm(`Delete all ${exam.code} practice history from this browser?`)) {
      store.clearSessions(exam.code);
      render();
    }
  });
}

render();
