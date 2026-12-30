// Everything is kept in localStorage for now — no account, no server.
//
// Session shape:
// { id, examCode, startedAt (ISO), mode: "drill" | "mock" | "domain",
//   domainId?, durationSec, results: { [domainId]: { correct, total } } }

const KEYS = {
  sessions: "drillbook.sessions.v1",
  exam: "drillbook.exam.v1",
  dates: "drillbook.examDates.v1",
};

const read = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));

export const getSelectedExam = () => read(KEYS.exam, "SAA-C03");
export const setSelectedExam = (code) => write(KEYS.exam, code);

export const getExamDate = (code) => read(KEYS.dates, {})[code] ?? "";
export const setExamDate = (code, iso) => {
  const dates = read(KEYS.dates, {});
  if (iso) dates[code] = iso;
  else delete dates[code];
  write(KEYS.dates, dates);
};

export const getSessions = (code) =>
  read(KEYS.sessions, [])
    .filter((s) => s.examCode === code)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));

export const addSessions = (list) => write(KEYS.sessions, [...read(KEYS.sessions, []), ...list]);

export const clearSessions = (code) =>
  write(KEYS.sessions, read(KEYS.sessions, []).filter((s) => s.examCode !== code));

/** Accuracy per domain across all sessions. `accuracy` is null until something is answered. */
export function masteryByDomain(exam, sessions) {
  return exam.domains.map((d) => {
    let correct = 0;
    let total = 0;
    for (const s of sessions) {
      const r = s.results[d.id];
      if (r) {
        correct += r.correct;
        total += r.total;
      }
    }
    return { ...d, correct, total, accuracy: total ? correct / total : null };
  });
}

export const sessionTotals = (s) =>
  Object.values(s.results).reduce(
    (acc, r) => ({ correct: acc.correct + r.correct, total: acc.total + r.total }),
    { correct: 0, total: 0 },
  );

/** Fake history so the dashboard can be previewed before the quiz exists. */
export function makeSampleSessions(exam) {
  const skill = Object.fromEntries(exam.domains.map((d) => [d.id, 0.45 + Math.random() * 0.45]));
  const now = Date.now();
  const sessions = [];
  for (let i = 0; i < 7; i++) {
    const mode = i === 2 ? "mock" : i === 4 ? "domain" : "drill";
    const count = mode === "mock" ? exam.questions : 20;
    const focus = mode === "domain" ? exam.domains[i % exam.domains.length].id : null;
    const results = {};
    for (let q = 0; q < count; q++) {
      const d = focus ?? pickWeighted(exam.domains).id;
      results[d] ??= { correct: 0, total: 0 };
      results[d].total++;
      if (Math.random() < skill[d]) results[d].correct++;
    }
    sessions.push({
      id: crypto.randomUUID(),
      examCode: exam.code,
      startedAt: new Date(now - (i * 1.7 + 0.3) * 86400000).toISOString(),
      mode,
      domainId: focus ?? undefined,
      durationSec: count * (55 + Math.round(Math.random() * 40)),
      results,
    });
  }
  return sessions;
}

function pickWeighted(domains) {
  let r = Math.random() * 100;
  for (const d of domains) {
    r -= d.weight;
    if (r <= 0) return d;
  }
  return domains[domains.length - 1];
}
