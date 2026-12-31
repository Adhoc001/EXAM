// Questions live in src/data/questions.json. Edit that file to add or change questions.
const QUESTIONS_URL = new URL("../data/questions.json", import.meta.url);

let pending = null;

/**
 * Loads every question for the exam from questions.json, once per page load.
 * Throws an Error whose message is ready to show to the user.
 */
export function getQuestions(exam) {
  pending ??= load(exam).catch((err) => {
    pending = null; // allow a retry after a failure
    throw err;
  });
  return pending;
}

async function load(exam) {
  let res;
  try {
    res = await fetch(QUESTIONS_URL, { cache: "no-cache" });
  } catch {
    throw new Error("Couldn't load questions. If you opened index.html directly, run it from a local server instead (see README).");
  }
  if (!res.ok) throw new Error(`Couldn't load questions.json (HTTP ${res.status}).`);

  let data;
  try {
    data = await res.json();
  } catch (err) {
    throw new Error(`questions.json isn't valid JSON: ${err.message}`);
  }
  if (!Array.isArray(data)) throw new Error("questions.json must be a list: [ {...}, {...} ].");

  return data.filter((q) => q.examCode === exam.code).filter(isValid(exam));
}

/** Skips (and logs) questions that would break a session, e.g. typos in questions.json. */
const isValid = (exam) => (q) => {
  const problems = [];
  if (!exam.domains.some((d) => d.id === q.domainId)) problems.push(`unknown domainId "${q.domainId}"`);
  if (!q.question) problems.push("missing question text");
  if (!Array.isArray(q.choices) || q.choices.length < 2) problems.push("needs at least 2 choices");
  const ids = new Set((q.choices ?? []).map((c) => c.id));
  if (!Array.isArray(q.answer) || !q.answer.length) problems.push("missing answer");
  else if (!q.answer.every((a) => ids.has(a))) problems.push("answer doesn't match a choice id");
  if (problems.length) console.warn(`Skipped question ${q.id}: ${problems.join(", ")}`);
  return problems.length === 0;
};

export const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/**
 * mode "domain": only that domain.
 * mode "mock":   random, up to the real exam length.
 * mode "drill":  domains picked by exam weight × weakness, so weak, heavily-weighted domains come up most.
 */
export function pickQuestions(pool, { mode, domainId, count, mastery }) {
  if (mode === "domain") return shuffle(pool.filter((q) => q.domainId === domainId)).slice(0, count);
  if (mode === "mock") return shuffle(pool).slice(0, count);

  const buckets = Object.fromEntries(mastery.map((d) => [d.id, shuffle(pool.filter((q) => q.domainId === d.id))]));
  const weightOf = (d) => d.weight * (d.accuracy === null ? 0.8 : 1.2 - d.accuracy);
  const picked = [];
  while (picked.length < count) {
    const open = mastery.filter((d) => buckets[d.id].length);
    if (!open.length) break;
    let r = Math.random() * open.reduce((s, d) => s + weightOf(d), 0);
    const d = open.find((x) => (r -= weightOf(x)) <= 0) ?? open[open.length - 1];
    picked.push(buckets[d.id].pop());
  }
  return picked;
}
