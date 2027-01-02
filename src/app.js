import { EXAMS } from "./data/exams.js";
import * as store from "./lib/store.js";
import { getQuestions } from "./lib/questions.js";
import { startPractice, stopPractice, DRILL_SIZE } from "./practice.js";

const app = document.getElementById("app");
const pct = (x) => `${Math.round(x * 100)}%`;

window.addEventListener("hashchange", render);

// The exam comes from ?exam= in the link, else the last one you picked, else the first.
const EXAM_KEY = "drillbook.exam";

function currentExam(params) {
  const find = (code) => EXAMS.find((e) => e.code === code);
  let saved = null;
  try {
    saved = localStorage.getItem(EXAM_KEY);
  } catch {}
  const exam = find(params.get("exam")) ?? find(saved) ?? EXAMS[0];
  try {
    localStorage.setItem(EXAM_KEY, exam.code);
  } catch {}
  return exam;
}

function render() {
  const [path, query] = location.hash.slice(1).split("?");
  const params = new URLSearchParams(query);
  const exam = currentExam(params);
  stopPractice();
  if (path === "/practice") {
    startPractice(app, exam, params);
  } else {
    app.innerHTML = dashboard(exam);
    bindDashboard(exam);
  }
  window.scrollTo(0, 0);
}

function dashboard(exam) {
  const sessions = store.getSessions(exam.code);
  const mastery = store.masteryByDomain(exam, sessions);
  // Top section: mock exams only, for this exam (sessions are already filtered by exam code).
  // Same estimate the mock exam report uses: scaled = 100 + 900 × accuracy.
  const scaled = (x) => Math.round(100 + 900 * x);
  const passRatio = (exam.passScore - 100) / 900;
  // After a stats reset, the top section only counts sessions from that moment on.
  const resetAt = store.getStatsReset(exam.code);
  const recent = resetAt ? sessions.filter((s) => s.startedAt >= resetAt) : sessions;
  const mocks = recent.filter((s) => s.mode === "mock").map(store.sessionTotals).filter((t) => t.total);
  const mockAll = mocks.reduce((a, t) => ({ correct: a.correct + t.correct, total: a.total + t.total }), {
    correct: 0,
    total: 0,
  });
  const mockAcc = mockAll.total ? mockAll.correct / mockAll.total : null;
  // Highest single mock, as a percent. It only changes when a later mock beats it.
  const best = mocks.length ? Math.max(...mocks.map((t) => t.correct / t.total)) : null;
  const bestPassed = best !== null && scaled(best) >= exam.passScore;
  const skipped = missedDays(recent, resetAt);
  const since = resetAt
    ? new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(resetAt))
    : null;

  return `
  <div class="dash">
  <header class="topbar">
    <a class="wordmark" href="#/">Rori</a>
    <nav class="tabs" aria-label="Exam">
      ${EXAMS.map(
        (e) => `<a class="tab mono" href="#/?exam=${e.code}"${e.code === exam.code ? ' aria-current="page"' : ""}>${e.code}</a>`,
      ).join("")}
    </nav>
  </header>

  <main class="page">
    <section class="dash-head" aria-labelledby="exam-title">
      <h1 id="exam-title">${exam.name}</h1>
      <p class="spec mono">${exam.questions} questions · ${exam.minutes} min · pass ${exam.passScore}/1000</p>
      <div class="actions">
        <a class="btn btn-primary" href="#/practice?mode=drill&exam=${exam.code}">Random ${DRILL_SIZE}</a>
        <a class="btn btn-secondary" href="#/practice?mode=mock&exam=${exam.code}">Take a mock exam</a>
      </div>
    </section>

    <div class="stats-bar">
      <p class="muted small">Mock exam stats${since ? ` · since ${since}` : " · all time"}</p>
      <button class="link" id="reset-stats">Reset stats</button>
    </div>
    <section class="overview" aria-label="Mock exam stats">
      <div class="card hero-card">
        ${ring(mockAcc, { size: "lg", target: passRatio, label: "Mock exam accuracy" })}
        <div class="hero-copy">
          <p class="card-label">Mock exam accuracy</p>
          <p class="hero-detail">${
            mockAcc === null
              ? "Take a mock exam to see your numbers."
              : `${mockAll.correct} of ${mockAll.total} correct`
          }</p>
          ${mocks.length ? `<p class="muted small">across ${plural(mocks.length, "mock exam")}</p>` : ""}
          <p class="legend mono"><span class="tick-key" aria-hidden="true"></span>Pass mark ≈ ${pct(passRatio)}</p>
        </div>
      </div>
      <dl class="stats">
        ${stat("Mock exams taken", mocks.length, mocks.length ? `${mockAll.total} questions answered` : "none yet")}
        ${stat(
          "Highest score",
          best === null ? "—" : `${Math.round(best * 100)}<small>%</small>`,
          best === null
            ? `pass ≈ ${pct(passRatio)}`
            : `${bestPassed ? "Passed" : "Not passed yet"} · pass ≈ ${pct(passRatio)}`,
          best === null ? "" : bestPassed ? "is-pass" : "is-fail",
        )}
        ${stat("Days skipped", skipped?.missed ?? "—", !skipped ? "no practice yet" : skipped.days ? `of the last ${plural(skipped.days, "day")}` : resetAt ? "reset today" : "started today")}
        ${stat("Question bank", `<span id="bank">…</span>`, `<span id="bank-note">checking</span>`)}
      </dl>
    </section>

    <section class="card" aria-labelledby="domains-title">
      <div class="card-head">
        <h2 id="domains-title">By domain</h2>
        <p class="muted small">Accuracy per domain · tap one to drill it</p>
      </div>
      <ol class="domains">
        ${mastery
          .map((d) => {
            const measured = d.accuracy !== null;
            const detail = measured ? `${pct(d.accuracy)} correct, ${d.correct} of ${d.total}` : "not practiced yet";
            return `
            <li>
              <a class="domain" href="#/practice?mode=domain&domain=${d.id}&exam=${exam.code}"
                 aria-label="${d.name}, ${d.weight}% of the exam, ${detail}. Drill this domain.">
                ${ring(d.accuracy, { target: passRatio })}
                <span class="name">${d.short}</span>
                <span class="meta mono">${d.weight}% of exam · ${measured ? `${d.correct}/${d.total}` : "—"}</span>
              </a>
            </li>`;
          })
          .join("")}
      </ol>
    </section>

    ${
      sessions.length
        ? `<div class="lower">
            <section class="card" aria-labelledby="trend-title">
              <div class="card-head">
                <h2 id="trend-title">Accuracy by session</h2>
                <p class="muted small">Last ${Math.min(sessions.length, 12)}, oldest first</p>
              </div>
              ${trend(sessions.slice(0, 12).reverse(), passRatio)}
            </section>
            <section class="card" aria-labelledby="recent-title">
              <div class="card-head">
                <h2 id="recent-title">Recent sessions</h2>
              </div>
              ${(() => {
                const clearedAt = store.getRecentCleared(exam.code);
                const shown = clearedAt ? sessions.filter((s) => s.startedAt >= clearedAt) : sessions;
                return shown.length
                  ? `${sessionList(exam, shown)}
                     <button class="link" id="clear-recent">Clear list</button>`
                  : `<p class="muted small trend-empty">No sessions since you cleared this list.</p>`;
              })()}
            </section>
          </div>`
        : ""
    }
  </main>
  </div>`;
}

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

/**
 * Days with no practice at all (any mode) for this exam, counted from the start day
 * (the reset day if stats were reset, otherwise the day of your first session) through
 * yesterday. Today isn't counted, since it isn't over yet.
 */
function missedDays(sessions, startAt = null) {
  if (!startAt && !sessions.length) return null;
  const dayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  const practised = new Set(sessions.map((s) => dayKey(new Date(s.startedAt))));
  const first = startAt ? new Date(startAt) : new Date(Math.min(...sessions.map((s) => Date.parse(s.startedAt))));
  const day = new Date(first.getFullYear(), first.getMonth(), first.getDate());
  const today = new Date();
  const todayKey = dayKey(today);
  let days = 0;
  let missed = 0;
  while (dayKey(day) !== todayKey && day < today) {
    days++;
    if (!practised.has(dayKey(day))) missed++;
    day.setDate(day.getDate() + 1);
  }
  return { missed, days };
}

/** Donut meter: one ratio against 100%, with an optional pass-mark tick. */
function ring(ratio, { size = "md", target = null, label = "" } = {}) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const v = ratio ?? 0;
  const tick =
    target === null
      ? ""
      : (() => {
          const a = target * 2 * Math.PI - Math.PI / 2;
          const p = (d) => `${(50 + d * Math.cos(a)).toFixed(2)} ${(50 + d * Math.sin(a)).toFixed(2)}`;
          return `<path class="ring-tick" d="M${p(34)} L${p(50)}" />`;
        })();
  return `
  <div class="ring ring-${size}" ${label ? `role="img" aria-label="${label}: ${ratio === null ? "no data" : pct(v)}"` : 'aria-hidden="true"'}>
    <svg viewBox="0 0 100 100">
      <circle class="ring-track" cx="50" cy="50" r="${r}" />
      ${
        ratio === null || v === 0
          ? ""
          : `<circle class="ring-value" cx="50" cy="50" r="${r}"
               style="--c:${c.toFixed(2)};--off:${(c * (1 - v)).toFixed(2)}" />`
      }
      ${tick}
    </svg>
    <span class="ring-num mono">${ratio === null ? "—" : `${Math.round(v * 100)}<small>%</small>`}</span>
  </div>`;
}

function stat(label, value, note, tone = "") {
  return `
  <div class="card stat ${tone}">
    <dt class="card-label">${label}</dt>
    <dd class="stat-value mono">${value}</dd>
    <dd class="stat-note muted">${note}</dd>
  </div>`;
}

/** Line of per-session accuracy (0–100%) with the pass mark as a dashed reference. */
function trend(list, passRatio) {
  const pts = list.map((s) => {
    const t = store.sessionTotals(s);
    return { s, t, v: t.total ? t.correct / t.total : 0 };
  });
  if (pts.length < 2) return `<p class="muted small trend-empty">Finish one more session to see a trend.</p>`;

  const W = 320, H = 140, px = 12, top = 10, bottom = 22;
  const x = (i) => px + (i * (W - 2 * px)) / (pts.length - 1);
  const y = (v) => top + (1 - v) * (H - top - bottom);
  const fmt = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
  const line = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(pts.length - 1).toFixed(1)} ${y(0)} L${x(0).toFixed(1)} ${y(0)} Z`;
  const last = pts[pts.length - 1];

  return `
  <div class="trend-well">
    <svg class="trend" viewBox="0 0 ${W} ${H}" role="img"
         aria-label="Accuracy for the last ${pts.length} sessions, from ${pct(pts[0].v)} to ${pct(last.v)}">
      <line class="grid" x1="${px}" x2="${W - px}" y1="${y(0)}" y2="${y(0)}" />
      <line class="pass" x1="${px}" x2="${W - px}" y1="${y(passRatio).toFixed(1)}" y2="${y(passRatio).toFixed(1)}" />
      <text class="axis" x="${W - px}" y="${(y(passRatio) - 5).toFixed(1)}" text-anchor="end">pass ${pct(passRatio)}</text>
      <path class="area" d="${area}" />
      <path class="line" d="${line}" />
      ${pts
        .map(
          (p, i) => `
        <g class="pt">
          <circle class="hit" cx="${x(i).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="12" />
          <circle class="dot" cx="${x(i).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="4" />
          <title>${fmt.format(new Date(p.s.startedAt))}: ${pct(p.v)} (${p.t.correct}/${p.t.total})</title>
        </g>`,
        )
        .join("")}
      <text class="axis" x="${px}" y="${H - 6}">${fmt.format(new Date(pts[0].s.startedAt))}</text>
      <text class="axis" x="${W - px}" y="${H - 6}" text-anchor="end">${fmt.format(new Date(last.s.startedAt))}</text>
    </svg>
  </div>`;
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
          ${ring(t.total ? t.correct / t.total : null, { size: "xs" })}
          <span class="s-main">
            <span>${modeName(s)}</span>
            <span class="mono muted">${fmt.format(new Date(s.startedAt))}</span>
          </span>
          <span class="mono">${t.correct}/${t.total}</span>
        </li>`;
      })
      .join("")}
  </ul>`;
}

function bindDashboard(exam) {
  document.getElementById("reset-stats")?.addEventListener("click", () => {
    if (
      confirm(
        `Reset the ${exam.code} mock stats? Mock accuracy, mock exams taken, highest score and days skipped start from zero today. Domain accuracy, the trend chart and recent sessions are not affected.`,
      )
    ) {
      store.resetStats(exam.code);
      render();
    }
  });

  document.getElementById("clear-recent")?.addEventListener("click", () => {
    if (confirm(`Clear the ${exam.code} Recent sessions list? Only this list is cleared. Your stats, domain accuracy and trend chart keep your full history.`)) {
      store.clearRecent(exam.code);
      render();
    }
  });

  const bank = document.getElementById("bank");
  const note = document.getElementById("bank-note");
  getQuestions(exam).then(
    (list) => {
      if (!bank.isConnected) return;
      bank.textContent = list.length;
      note.textContent = list.length ? "questions in the bank" : `empty — add to ${exam.questionsFile}`;
    },
    (err) => {
      if (!bank.isConnected) return;
      bank.textContent = "!";
      note.textContent = err.message;
      note.classList.add("is-error");
    },
  );
}

render();
