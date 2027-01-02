// Practice history is kept in this browser's localStorage.
//
// Session shape:
// { id, examCode, startedAt (ISO), mode: "drill" | "mock" | "domain",
//   domainId?, durationSec, results: { [domainId]: { correct, total } } }

const KEY = "drillbook.sessions.v1";

const readAll = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? [];
  } catch {
    return [];
  }
};
const writeAll = (list) => localStorage.setItem(KEY, JSON.stringify(list));

export const getSessions = (code) =>
  readAll()
    .filter((s) => s.examCode === code)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));

export const addSession = (session) => writeAll([...readAll(), session]);

export const clearSessions = (code) => writeAll(readAll().filter((s) => s.examCode !== code));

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

// Stats reset: the top-of-dashboard mock stats only count sessions after this moment.
// Sessions themselves are kept, so the domain donuts, trend and recent sessions are unaffected.
const RESET_KEY = "drillbook.statsReset.v1";

const readResets = () => {
  try {
    return JSON.parse(localStorage.getItem(RESET_KEY)) ?? {};
  } catch {
    return {};
  }
};

/** ISO time of the last stats reset for this exam, or null if never reset. */
export const getStatsReset = (code) => readResets()[code] ?? null;

export const resetStats = (code) =>
  localStorage.setItem(RESET_KEY, JSON.stringify({ ...readResets(), [code]: new Date().toISOString() }));

// "Clear" on the Recent sessions box: it only lists sessions after this moment.
// Nothing is deleted, so every other part of the dashboard keeps the full history.
const RECENT_KEY = "drillbook.recentCleared.v1";

const readRecentCleared = () => {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY)) ?? {};
  } catch {
    return {};
  }
};

/** ISO time the Recent sessions box was last cleared for this exam, or null. */
export const getRecentCleared = (code) => readRecentCleared()[code] ?? null;

export const clearRecent = (code) =>
  localStorage.setItem(RECENT_KEY, JSON.stringify({ ...readRecentCleared(), [code]: new Date().toISOString() }));
