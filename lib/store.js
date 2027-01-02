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
